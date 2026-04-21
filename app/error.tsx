"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#faf7f2] px-6 py-16 text-center text-[#1a1625]">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#6b5a7a]">Vibac Arts</p>
      <h1 className="mt-4 max-w-md text-2xl font-semibold tracking-tight sm:text-3xl">Something went wrong</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5c5266]">
        The page hit an unexpected error. If you just deployed, check{" "}
        <span className="font-mono text-[13px] text-[#1a1625]/80">DATABASE_URL</span> and run migrations.
      </p>
      {error.digest ? (
        <p className="mt-4 text-[11px] text-[#9ca3af]">Ref: {error.digest}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-[#5b21b6] px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-lg shadow-violet-300/40"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-[#1a1625]/15 bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-[#1a1625]"
        >
          Home
        </Link>
      </div>
    </main>
  );
}
