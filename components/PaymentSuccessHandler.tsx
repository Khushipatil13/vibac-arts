"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

function Inner() {
  const sp = useSearchParams();
  const stripeRan = useRef(false);
  const [demoBanner, setDemoBanner] = useState(false);
  const [demoOrderNo, setDemoOrderNo] = useState<string | null>(null);

  useEffect(() => {
    if (sp.get("orderPlaced") !== "1") return;
    setDemoBanner(true);
    setDemoOrderNo(sp.get("orderNumber"));
    const id = window.setTimeout(() => {
      window.history.replaceState({}, "", "/shop");
      setDemoBanner(false);
      setDemoOrderNo(null);
    }, 5000);
    return () => window.clearTimeout(id);
  }, [sp]);

  useEffect(() => {
    if (stripeRan.current) return;
    if (sp.get("payment") !== "success") return;
    const sessionId = sp.get("session_id");
    if (!sessionId) return;
    stripeRan.current = true;

    void fetch("/api/checkout/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId })
    }).finally(() => {
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/shop");
      }
    });
  }, [sp]);

  if (!demoBanner) return null;

  return (
    <div
      className="pointer-events-none fixed left-0 right-0 top-[max(5rem,env(safe-area-inset-top)+4rem)] z-[60] flex justify-center px-4 sm:top-24"
      role="status"
    >
      <div className="pointer-events-auto max-w-lg rounded-2xl border border-emerald-200/80 bg-emerald-50/95 px-5 py-4 text-center shadow-lg backdrop-blur-sm">
        <p className="text-sm font-bold text-emerald-900">Order placed successfully</p>
        <p className="mt-1 text-xs text-emerald-800/90">
          Thank you — your order is recorded. The shop owner can see it in the admin dashboard under recent orders.
        </p>
        {demoOrderNo ? (
          <p className="mt-2 font-mono text-[11px] text-emerald-900/80">Order #{demoOrderNo}</p>
        ) : null}
      </div>
    </div>
  );
}

export function PaymentSuccessHandler() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
