import { createHmac, randomInt, timingSafeEqual } from "crypto";

function otpSecret(): string {
  return (
    process.env.OTP_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "dev-only-otp-secret-change-me"
  );
}

export function generateOtpDigits(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(code: string): string {
  return createHmac("sha256", otpSecret()).update(code.trim()).digest("hex");
}

export function verifyOtpAgainstHash(code: string, storedHash: string): boolean {
  const a = Buffer.from(hashOtp(code), "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
