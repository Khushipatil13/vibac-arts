"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";

export default function CheckoutPage() {
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const [payStatus, setPayStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  const beginPayment = async () => {
    try {
      setPayStatus("loading");
      const response = await fetch("/api/checkout", { method: "POST" });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error ?? "Checkout failed");
      window.location.href = payload.url;
    } catch {
      setPayStatus("error");
    }
  };

  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6">
        <p className="text-sm text-black/60">Loading…</p>
      </main>
    );
  }

  if (session?.user && role === "admin") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6">
        <div className="w-full max-w-lg rounded-2xl border border-black/10 bg-white p-8 text-center">
          <h1 className="text-3xl font-black uppercase">Checkout</h1>
          <p className="mt-4 text-sm text-black/70">
            The store checkout is for customer accounts. Open the shop in another browser or sign out and sign in as a shopper.
          </p>
          <Link href="/shop" className="mt-8 inline-block text-sm font-semibold text-black underline-offset-2 hover:underline">
            Back to shop
          </Link>
        </div>
      </main>
    );
  }

  if (!session?.user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6">
        <div className="w-full max-w-lg rounded-2xl border border-black/10 bg-white p-8 text-center">
          <h1 className="text-3xl font-black uppercase">Checkout</h1>
          <p className="mt-4 text-sm text-black/70">
            Sign in or create an account to continue to payment. That way your order can be tied to your profile.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className="rounded-full border border-black px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-black px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white"
            >
              Create account
            </Link>
          </div>
          <Link href="/cart" className="mt-6 inline-block text-sm text-black/55 underline-offset-2 hover:underline">
            Back to cart
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-6">
      <div className="w-full max-w-lg rounded-2xl border border-black/10 bg-white p-8">
        <h1 className="text-3xl font-black uppercase">Checkout</h1>
        <p className="mt-3 text-sm text-black/70">
          Signed in as{" "}
          <span className="font-medium text-black">
            {session.user.email || session.user.phone || "your account"}
          </span>
          . Completing checkout creates your order, clears your cart, and shows it in the admin dashboard (with your name).{" "}
          <span className="text-black/55">
            With a real <span className="font-mono text-[12px]">STRIPE_SECRET_KEY</span>, you&apos;ll be sent to Stripe to pay first; without it, the order is marked paid immediately for demos.
          </span>
        </p>
        <button
          type="button"
          onClick={beginPayment}
          disabled={payStatus === "loading"}
          className="mt-6 w-full rounded-full bg-black px-4 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-white"
        >
          {payStatus === "loading" ? "Working…" : "Complete order"}
        </button>
        {payStatus === "error" && (
          <p className="mt-4 text-sm text-red-600">
            Could not place the order. Make sure your cart has items and try again.
          </p>
        )}
        {payStatus === "done" && <p className="mt-4 text-sm text-green-600">Redirecting.</p>}
      </div>
    </main>
  );
}
