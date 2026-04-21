"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { CartIcon, LogOutIcon, UserIcon } from "@/components/NavIcons";
import { SERVER_CART_CHANGED_EVENT } from "@/lib/cart-local";

const softBtn =
  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/[0.08] bg-white/50 text-neutral-700 shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-black/[0.12] hover:bg-white/85 hover:shadow-[0_8px_24px_rgba(26,22,37,0.1)] active:translate-y-0 sm:min-h-0 sm:min-w-0 sm:gap-2 sm:px-4 sm:py-2.5";

const shopBtn =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_4px_16px_rgba(0,0,0,0.22)] transition duration-300 hover:-translate-y-0.5 hover:bg-neutral-800 hover:shadow-[0_10px_28px_rgba(0,0,0,0.28)] active:translate-y-0 sm:px-6 sm:text-xs sm:tracking-[0.18em]";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [cartCount, setCartCount] = useState(0);

  const authed = status === "authenticated" && session?.user;
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isCustomer = Boolean(authed && role !== "admin");

  useEffect(() => {
    if (!isCustomer) {
      setCartCount(0);
      return;
    }

    const sync = async () => {
      try {
        const r = await fetch("/api/cart", { credentials: "include" });
        const text = await r.text();
        let d: { totalQuantity?: number } = {};
        if (text) {
          try {
            d = JSON.parse(text) as { totalQuantity?: number };
          } catch {
            /* ignore */
          }
        }
        setCartCount(typeof d.totalQuantity === "number" ? d.totalQuantity : 0);
      } catch {
        setCartCount(0);
      }
    };

    void sync();
    window.addEventListener(SERVER_CART_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener(SERVER_CART_CHANGED_EVENT, sync);
    };
  }, [isCustomer, session?.user?.id]);

  const displayName =
    session?.user?.name ?? session?.user?.email ?? session?.user?.phone ?? "Account";

  return (
    <header
      className="pointer-events-none fixed left-0 right-0 top-0 z-40 w-full"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
    >
      <div className="pointer-events-auto mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        <nav
          className="flex items-center justify-between gap-2 rounded-2xl border border-white/70 bg-white/45 px-3 py-2 shadow-[0_8px_40px_rgba(26,22,37,0.07),0_1px_0_rgba(255,255,255,0.8)_inset] backdrop-blur-xl backdrop-saturate-150 sm:gap-3 sm:rounded-full sm:px-4 sm:py-2"
          aria-label="Main"
        >
          <Link
            href="/"
            className="min-w-0 shrink pl-1 text-[10px] font-black uppercase tracking-[0.26em] text-neutral-900 sm:pl-2 sm:text-xs sm:tracking-[0.3em] lg:text-sm"
          >
            Vibac Arts
          </Link>

          <div className="flex min-h-[40px] shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {isCustomer ? (
              <Link
                href="/cart"
                className={`${softBtn} relative sm:px-3.5`}
                aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              >
                <CartIcon className="h-[1.15rem] w-[1.15rem] sm:h-5 sm:w-5" />
                <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-[0.14em]">Cart</span>
                {cartCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[9px] font-bold leading-none text-white shadow-md sm:right-0 sm:top-0">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                ) : null}
              </Link>
            ) : null}

            <Link href="/shop" className={shopBtn}>
              Shop
            </Link>

            {authed ? (
              <>
                <div
                  className="flex max-w-[min(10.5rem,38vw)] items-center gap-2 rounded-full border border-white/80 bg-white/55 py-1.5 pl-2.5 pr-3 shadow-[0_2px_12px_rgba(26,22,37,0.06)] backdrop-blur-md sm:max-w-[12rem] sm:gap-2.5 sm:py-2 sm:pl-3 sm:pr-3.5"
                  title={session.user.email ?? session.user.phone ?? ""}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.65)]"
                    aria-hidden
                  />
                  <span className="truncate text-xs font-medium tracking-tight text-neutral-900 sm:text-[13px]">
                    {displayName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: "/shop" })}
                  className={`${softBtn} text-neutral-600 sm:px-3.5`}
                  aria-label="Sign out"
                >
                  <LogOutIcon className="h-[1.15rem] w-[1.15rem] sm:h-5 sm:w-5" />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={`${softBtn} sm:px-3.5`} aria-label="Sign in">
                  <UserIcon className="h-[1.15rem] w-[1.15rem] sm:h-5 sm:w-5" />
                  <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:inline">Login</span>
                </Link>
                <Link href="/register" className={`${softBtn} sm:px-3.5`} aria-label="Create account">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em]">
                    <span className="sm:hidden">Join</span>
                    <span className="hidden sm:inline">Register</span>
                  </span>
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
