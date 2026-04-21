"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { readCartIds, writeCartIds } from "@/lib/cart-local";

type Props = {
  showGoogle?: boolean;
  registeredHint?: boolean;
  /** Prefill email or phone after register redirect (query `login`). */
  initialLoginId?: string;
};

export function LoginForm({
  showGoogle = false,
  registeredHint = false,
  initialLoginId = ""
}: Props) {
  const [email, setEmail] = useState(initialLoginId);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (initialLoginId.trim()) setEmail(initialLoginId.trim());
  }, [initialLoginId]);

  return (
    <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-black uppercase">Sign In</h1>
      <p className="mt-2 text-sm text-black/60">
        {showGoogle
          ? "Use Google or your email and password. For the demo store admin, use the email + password fields and Sign in — not Continue with Google."
          : "Sign in with email and password, or configure Google OAuth in .env.local."}
      </p>

      {registeredHint ? (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Account created. Sign in with your new password.
        </p>
      ) : null}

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

      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setError(null);
          setPending(true);
          try {
            const res = await signIn("credentials", {
              email: email.trim(),
              password,
              redirect: false
            });
            if (res?.error) {
              const idLower = email.trim().toLowerCase();
              if (idLower === "admin@vibac.art") {
                setError(
                  "Demo admin: use the password field exactly as shown (admin123), then click Sign in — not Continue with Google. Check for extra spaces after copy-paste."
                );
              } else {
                setError(
                  showGoogle
                    ? "Invalid email, phone, or password—or this account was created with Google (use Continue with Google instead)."
                    : "Invalid email, phone, or password. Use the same email or phone you verified at sign-up; for phone, include country code if you used one (e.g. +91…)."
                );
              }
              return;
            }
            if (res?.ok) {
              const emailLower = email.trim().toLowerCase();
              if (emailLower !== "admin@vibac.art") {
                try {
                  const ids = readCartIds();
                  if (ids.length > 0) {
                    const m = await fetch("/api/cart/merge", {
                      method: "POST",
                      credentials: "include",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ productIds: ids })
                    });
                    if (m.ok) writeCartIds([]);
                  }
                } catch {
                  /* ignore merge errors */
                }
              }
              const dest =
                emailLower === "admin@vibac.art" ? "/admin" : "/shop";
              window.location.assign(dest);
              return;
            }
            setError("Sign-in failed. Try again.");
          } catch {
            setError("Sign-in failed. Try again.");
          } finally {
            setPending(false);
          }
        }}
      >
        <input
          className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:min-h-0 sm:text-sm"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email or phone number"
          type="text"
          autoComplete="username"
        />
        <input
          className="min-h-[48px] w-full rounded-lg border border-black/15 px-3 py-2 text-base text-black sm:min-h-0 sm:text-sm"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
          autoComplete="current-password"
        />
        <p className="text-[11px] leading-relaxed text-black/45">
          Password login only works for accounts that completed email/phone registration with a password.{" "}
          {showGoogle ? (
            <>
              The demo admin account always uses email + password here, not Google. For personal accounts created with
              Google, use <span className="font-medium text-black/60">Continue with Google</span>.
            </>
          ) : null}
        </p>
        <p className="rounded-md border border-amber-200/80 bg-amber-50/90 px-2.5 py-2 text-[11px] leading-relaxed text-amber-950">
          <span className="font-semibold">Demo admin:</span>{" "}
          <span className="font-mono">admin@vibac.art</span> / <span className="font-mono">admin123</span>
          {showGoogle ? " — type these in the fields below and press Sign in." : null}
        </p>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="min-h-[48px] w-full touch-manipulation rounded-full border border-black px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] disabled:opacity-50 sm:min-h-0 sm:py-2"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-black/55">
        New here?{" "}
        <Link href="/register" className="font-semibold text-black underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
