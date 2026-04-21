/**
 * Normalize to E.164-style: leading + and digits. Default country code for 10-digit local numbers.
 */
export function normalizeSignupPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;

  const cc = (process.env.DEFAULT_PHONE_COUNTRY_CODE ?? "91").replace(/\D/g, "") || "91";

  if (digits.length === 10) {
    return `+${cc}${digits}`;
  }

  if (!trimmed.startsWith("+")) {
    return `+${digits}`;
  }

  return `+${digits}`;
}

export function isLikelyEmail(s: string): boolean {
  return s.includes("@");
}
