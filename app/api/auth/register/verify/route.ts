import { NextResponse } from "next/server";
import { verifyOtpAgainstHash } from "@/lib/otp";
import { normalizeSignupPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  let body: { email?: string; phone?: string; code?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const code = typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";

  const useEmail = Boolean(rawEmail);
  const usePhone = Boolean(rawPhone);

  if (useEmail === usePhone) {
    return NextResponse.json(
      { error: "Provide either email or phone (same as when you requested the code)." },
      { status: 400 }
    );
  }

  if (useEmail && !EMAIL_RE.test(rawEmail)) {
    return NextResponse.json({ error: "Invalid email." }, { status: 400 });
  }

  const phoneNorm = usePhone ? normalizeSignupPhone(rawPhone) : null;
  if (usePhone && !phoneNorm) {
    return NextResponse.json({ error: "Invalid phone." }, { status: 400 });
  }

  if (code.length !== 6) {
    return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  }

  const pending = await prisma.pendingSignup.findFirst({
    where: useEmail ? { email: rawEmail } : { phone: phoneNorm! }
  });

  if (!pending) {
    return NextResponse.json(
      { error: "No pending signup found. Request a new code from the registration form." },
      { status: 404 }
    );
  }

  if (pending.expiresAt < new Date()) {
    await prisma.pendingSignup.delete({ where: { id: pending.id } });
    return NextResponse.json({ error: "Code expired. Start again and request a new code." }, { status: 410 });
  }

  if (pending.attemptCount >= MAX_ATTEMPTS) {
    await prisma.pendingSignup.delete({ where: { id: pending.id } });
    return NextResponse.json({ error: "Too many attempts. Request a new code." }, { status: 429 });
  }

  const ok = verifyOtpAgainstHash(code, pending.otpHash);
  if (!ok) {
    await prisma.pendingSignup.update({
      where: { id: pending.id },
      data: { attemptCount: { increment: 1 } }
    });
    return NextResponse.json({ error: "Invalid code. Try again." }, { status: 400 });
  }

  try {
    await prisma.user.create({
      data: {
        email: pending.email,
        phone: pending.phone,
        name: pending.name,
        passwordHash: pending.passwordHash,
        role: "CUSTOMER"
      }
    });
  } catch (e) {
    console.error("[register/verify] create user", e);
    return NextResponse.json({ error: "Could not create account. It may already exist." }, { status: 409 });
  }

  await prisma.pendingSignup.delete({ where: { id: pending.id } });

  return NextResponse.json({
    ok: true,
    message: "Signup successful",
    loginHint: {
      email: pending.email ?? undefined,
      phone: pending.phone ?? undefined
    }
  });
}
