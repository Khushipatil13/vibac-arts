import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/password";
import { generateOtpDigits, hashOtp } from "@/lib/otp";
import { normalizeSignupPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { deliverOtp } from "@/lib/send-otp";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  let body: { email?: string; phone?: string; password?: string; name?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name =
    typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 120) : null;

  const useEmail = Boolean(rawEmail);
  const usePhone = Boolean(rawPhone);

  if (useEmail === usePhone) {
    return NextResponse.json(
      { error: "Provide either email or phone number (not both, not neither)." },
      { status: 400 }
    );
  }

  if (useEmail && !EMAIL_RE.test(rawEmail)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const phoneNorm = usePhone ? normalizeSignupPhone(rawPhone) : null;
  if (usePhone && !phoneNorm) {
    return NextResponse.json(
      { error: "Enter a valid phone number (10+ digits; 10-digit numbers use DEFAULT_PHONE_COUNTRY_CODE, default 91)." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  if (useEmail) {
    const taken = await prisma.user.findFirst({ where: { email: rawEmail } });
    if (taken) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
  } else if (phoneNorm) {
    const taken = await prisma.user.findFirst({ where: { phone: phoneNorm } });
    if (taken) {
      return NextResponse.json({ error: "An account with this phone number already exists." }, { status: 409 });
    }
  }

  await prisma.pendingSignup.deleteMany({
    where: {
      OR: [
        ...(useEmail ? [{ email: rawEmail }] : []),
        ...(phoneNorm ? [{ phone: phoneNorm }] : [])
      ]
    }
  });

  const code = generateOtpDigits();
  const otpHash = hashOtp(code);
  const passwordHash = await hashPassword(password);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await prisma.pendingSignup.create({
    data: {
      email: useEmail ? rawEmail : null,
      phone: phoneNorm,
      passwordHash,
      name,
      otpHash,
      expiresAt
    }
  });

  const channel = useEmail ? "email" : "sms";
  const to = useEmail ? rawEmail : phoneNorm!;
  await deliverOtp(channel, to, code);

  const payload: {
    ok: true;
    channel: "email" | "sms";
    maskedTo: string;
    devOtp?: string;
  } = {
    ok: true,
    channel,
    maskedTo: useEmail ? maskEmail(rawEmail) : maskPhone(phoneNorm!)
  };

  if (process.env.NODE_ENV === "development") {
    payload.devOtp = code;
  }

  return NextResponse.json(payload);
}

function maskEmail(e: string) {
  const [a, b] = e.split("@");
  if (!b) return e;
  const show = a.slice(0, 2);
  return `${show}•••@${b}`;
}

function maskPhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length < 4) return "••••";
  return `••••${d.slice(-4)}`;
}
