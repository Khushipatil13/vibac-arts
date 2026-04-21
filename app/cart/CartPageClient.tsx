"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SERVER_CART_CHANGED_EVENT } from "@/lib/cart-local";

type CartRow = {
  id: string;
  productId: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    category: string;
    image: string;
  };
};

function isPublicRelativeImage(src: string) {
  return src.startsWith("/") && !src.startsWith("//");
}

export default function CartPageClient() {
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isCustomer = status === "authenticated" && role !== "admin";

  const [items, setItems] = useState<CartRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isCustomer) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const r = await fetch("/api/cart", { credentials: "include" });
      const text = await r.text();
      let d: { items?: CartRow[] } = {};
      if (text) {
        try {
          d = JSON.parse(text) as typeof d;
        } catch {
          /* ignore */
        }
      }
      setItems(Array.isArray(d.items) ? d.items : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useEffect(() => {
    void refresh();
  }, [refresh, session?.user?.id]);

  useEffect(() => {
    const onEvt = () => void refresh();
    window.addEventListener(SERVER_CART_CHANGED_EVENT, onEvt);
    return () => window.removeEventListener(SERVER_CART_CHANGED_EVENT, onEvt);
  }, [refresh]);

  const mutate = useCallback(async (productId: string, delta: 1 | -1) => {
    const r = await fetch("/api/cart", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, delta })
    });
    if (r.ok) {
      window.dispatchEvent(new Event(SERVER_CART_CHANGED_EVENT));
    }
  }, []);

  const total = useMemo(
    () => items.reduce((s, row) => s + row.product.price * row.quantity, 0),
    [items]
  );

  if (status === "loading") {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-page px-4">
        <p className="text-sm text-black/60">Loading…</p>
      </main>
    );
  }

  if (!isCustomer) {
    return (
      <main className="min-h-[100dvh] bg-page px-4 pb-[max(5rem,env(safe-area-inset-bottom)+3rem)] pt-[max(5.5rem,env(safe-area-inset-top)+4rem)] sm:px-10">
        <div className="mx-auto max-w-lg rounded-2xl border border-black/10 bg-white p-8 text-center">
          <h1 className="text-2xl font-black uppercase">Your cart</h1>
          <p className="mt-3 text-sm text-black/65">
            Sign in as a customer to see your saved cart. Each account has its own cart and checkout.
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
          <Link href="/shop" className="mt-6 inline-block text-sm text-black/55 underline-offset-2 hover:underline">
            Continue shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-[100dvh] bg-page px-4 pb-[max(5rem,env(safe-area-inset-bottom)+3rem)] pt-[max(5.5rem,env(safe-area-inset-top)+4rem)] sm:px-10"
    >
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-black uppercase">Your Cart</h1>
        <p className="mt-2 text-sm text-black/70">Signed in as {session?.user?.name ?? session?.user?.email ?? "you"}.</p>
        <div className="mt-6 space-y-3">
          {loading && (
            <p className="rounded-lg border border-black/10 bg-white p-6 text-sm text-black/60">Loading cart…</p>
          )}
          {!loading && items.length === 0 && (
            <p className="rounded-lg border border-dashed border-black/20 p-6 text-sm">
              Your cart is empty. Visit the shop and add items.
            </p>
          )}
          {!loading &&
            items.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-black/10 bg-white p-4 sm:flex-nowrap"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/[0.04]">
                  {isPublicRelativeImage(row.product.image) ? (
                    <Image
                      src={row.product.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={row.product.image}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{row.product.name}</p>
                  <p className="text-xs uppercase text-black/55">{row.product.category}</p>
                  <p className="mt-1 text-xs text-black/50">Rs {row.product.price.toFixed(2)} each</p>
                </div>
                <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
                  <div className="flex items-center gap-1 rounded-full border border-black/10 bg-black/[0.03] p-1">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => void mutate(row.productId, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-black/80 hover:bg-white"
                    >
                      −
                    </button>
                    <span className="min-w-[2rem] text-center text-sm font-bold tabular-nums">{row.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => void mutate(row.productId, 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-black/80 hover:bg-white"
                    >
                      +
                    </button>
                  </div>
                  <p className="w-24 text-right font-black tabular-nums sm:w-28">
                    Rs {(row.product.price * row.quantity).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
        </div>
        <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-4">
          <p className="text-sm uppercase tracking-[0.12em]">Total</p>
          <p className="text-2xl font-black">Rs {total.toFixed(2)}</p>
        </div>
        <div className="mt-4 flex gap-3">
          <Link
            href="/shop"
            className="rounded-full border border-black/20 px-5 py-2 text-xs font-semibold uppercase"
          >
            Continue Shopping
          </Link>
          <Link
            href="/checkout"
            className={`rounded-full px-5 py-2 text-xs font-semibold uppercase text-white ${
              items.length === 0 ? "pointer-events-none bg-black/30" : "bg-black"
            }`}
          >
            Checkout
          </Link>
        </div>
      </div>
    </main>
  );
}
