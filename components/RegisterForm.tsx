"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";

type Props = {
  showGoogle?: boolean;
};

type Channel = "email" | "phone";

export function RegisterForm({ showGoogle = false }: Props) {
  const [channel, setChannel] = useState<Channel>("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"form" | "otp" | "done">("form");
  const [maskedTo, setMaskedTo] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const contactForVerify = channel === "email" ? email.trim().toLowerCase() : phone.trim();

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDevOtp(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/auth/register/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(channel === "email" ? { email: email.trim() } : { phone: phone.trim() }),
          password,
          name: name.trim() || undefined
        })
      });
      const data = (await res.json()) as {
        error?: string;
        ok?: boolean;
        maskedTo?: string;
        devOtp?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not send code.");
        return;
      }
      setMaskedTo(data.maskedTo ?? "");
      if (data.devOtp) setDevOtp(data.devOtp);
      setStep("otp");
      setOtp("");
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function verifyAndFinish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/auth/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(channel === "email" ? { email: contactForVerify } : { phone: contactForVerify }),
          code: otp.replace(/\D/g, "")
        })
      });
      const data = (await res.json()) as {
        error?: string;
        ok?: boolean;
        message?: string;
        loginHint?: { email?: string; phone?: string };
      };
      if (!res.ok) {
        setError(data.error ?? "Verification failed.");
        return;
      }
      const loginId = data.loginHint?.email ?? data.loginHint?.phone ?? contactForVerify;
      const sign = await signIn("credentials", {
        email: loginId,
        password,
        redirect: false
      });
      if (sign?.ok && !sign?.error) {
        window.location.assign("/shop");
        return;
      }
      window.location.assign(`/login?registered=1&login=${encodeURIComponent(loginId)}`);
      return;
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-black uppercase">Create account</h1>
      <p className="mt-2 text-sm text-black/60">
        {showGoogle
          ? "Sign up with Google, or use email / phone with a one-time code."
          : "Use email or phone. We’ll send a 6-digit code to verify you. Add Google OAuth in .env for “Continue with Google”."}
      </p>

      {showGoogle ? (
        <>
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/shop" })}
            className="mt-6 min-h-[48px] w-full touch-manipulation rounded-full bg-black px-4 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-white active:bg-black/90"
          >
            Continue with Google
          </button>
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-black/10" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-black/45">or</span>
            <div className="h-px flex-1 bg-black/10" />
          </div>
        </>
      ) : null}

      {step === "done" ? (
        <div className="mt-6 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 text-center">
          <p className="text-lg font-bold text-emerald-900">Signup successful</p>
          <p className="text-sm text-emerald-800">
            Your account is verified. {pending ? "Signing you in…" : "Redirecting to the shop…"}
          </p>
          <Link
            href="/shop"
            className="inline-block rounded-full bg-black px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
          >
            Continue to shop
          </Link>
          <p className="text-xs text-emerald-800/80">
            If you weren’t signed in automatically, use{" "}
            <Link href="/login" className="font-semibold underline">
              Sign in
            </Link>{" "}
            with the same {channel === "email" ? "email" : "phone"} and password.
          </p>
        </div>
      ) : step === "otp" ? (
        <form className="mt-6 space-y-4" onSubmit={(ev) => void verifyAndFinish(ev)}>
          <p className="text-sm text-black/70">
            Enter the 6-digit code sent to <span className="font-medium text-black">{maskedTo}</span>.
          </p>
          {devOtp ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Development only: your code is <span className="font-mono font-bold">{devOtp}</span> (also printed in
              the server terminal).
            </p>
          ) : null}
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="min-h-[52px] w-full rounded-lg border border-black/15 px-3 py-2 text-center font-mono text-2xl tracking-[0.4em] text-black"
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setStep("form");
                setOtp("");
                setError(null);
                setDevOtp(null);
              }}
              className="min-h-[48px] flex-1 rounded-full border border-black/20 px-4 py-3 text-xs font-semibold uppercase"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={pending || otp.length !== 6}
              className="min-h-[48px] flex-1 rounded-full bg-black px-4 py-3 text-xs font-semibold uppercase text-white disabled:opacity-50"
            >
              {pending ? "Verifying…" : "Verify & create account"}
            </button>
          </div>
        </form>
      ) : (
        <form className="mt-6 space-y-3" onSubmit={(ev) => void requestCode(ev)}>
          <div className="flex rounded-lg border border-black/15 p-1">
            <button
              type="button"
              onClick={() => setChannel("email")}
              className={`flex-1 rounded-md py-2 text-xs font-semibold uppercase ${
                channel === "email" ? "bg-black text-white" : "text-black/60"
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => setChannel("phone")}
              className={`flex-1 rounded-md py-2 text-xs font-semibold uppercase ${
                channel === "phone" ? "bg-black text-white" : "text-black/60"
              }`}
            >
              Phone
            </button>
          </div>

          <input
            className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional)"
            autoComplete="name"
          />

          {channel === "email" ? (
            <input
              className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
              required
              autoComplete="email"
            />
          ) : (
            <input
              className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:text-sm"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile (e.g. 9876543210 or +919876543210)"
              type="tel"
              required
              autoComplete="tel"
            />
          )}

          <input
            className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:text-sm"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min. 8 characters)"
            required
            minLength={8}
            autoComplete="new-password"
          />
          <input
            className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:text-sm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm password"
            required
            minLength={8}
            autoComplete="new-password"
          />

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={pending}
            className="min-h-[48px] w-full touch-manipulation rounded-full bg-black px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white disabled:opacity-50 sm:min-h-0 sm:py-2"
          >
            {pending ? "Sending code…" : "Send verification code"}
          </button>
          <p className="text-[11px] text-black/45">
            SMS needs Twilio env vars; email needs Resend. Otherwise the code is logged in the server console (and
            shown here in development).
          </p>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-black/55">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-black underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
