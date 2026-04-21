"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SERVER_CART_CHANGED_EVENT } from "@/lib/cart-local";
import type { ShopCategory } from "@/lib/shop-data";

function isPublicRelativeImage(src: string) {
  return src.startsWith("/") && !src.startsWith("//");
}

function CoverMedia({
  src,
  alt,
  sizes,
  className
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}) {
  if (isPublicRelativeImage(src)) {
    return <Image src={src} alt={alt} fill className={className} sizes={sizes} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={`absolute inset-0 h-full w-full object-cover ${className ?? ""}`} />
  );
}

type Props = {
  categories: ShopCategory[];
  totalProducts: number;
  title: string;
  subtitle?: string;
  className?: string;
  /** Extra top padding when the block sits directly under the fixed navbar (e.g. /shop). */
  leadSpacing?: "default" | "belowNav";
};

const stripStickyTop =
  "top-[max(5.75rem,calc(env(safe-area-inset-top)+5rem))] sm:top-[max(6.25rem,calc(env(safe-area-inset-top)+5.25rem))]";

export function CatalogBrowse({
  categories,
  totalProducts,
  title,
  subtitle,
  className = "",
  leadSpacing = "default"
}: Props) {
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isCustomer = status === "authenticated" && role !== "admin";

  const [cartMap, setCartMap] = useState<Record<string, number>>({});

  const refreshServerCart = useCallback(async () => {
    if (!isCustomer) {
      setCartMap({});
      return;
    }
    try {
      const r = await fetch("/api/cart", { credentials: "include" });
      const text = await r.text();
      let d: { items?: { productId: string; quantity: number }[] } = {};
      if (text) {
        try {
          d = JSON.parse(text) as typeof d;
        } catch {
          /* ignore */
        }
      }
      const m: Record<string, number> = {};
      for (const row of d.items ?? []) {
        m[row.productId] = row.quantity;
      }
      setCartMap(m);
    } catch {
      setCartMap({});
    }
  }, [isCustomer]);

  useEffect(() => {
    void refreshServerCart();
  }, [refreshServerCart, session?.user?.id]);

  useEffect(() => {
    const onServerCart = () => void refreshServerCart();
    window.addEventListener(SERVER_CART_CHANGED_EVENT, onServerCart);
    return () => window.removeEventListener(SERVER_CART_CHANGED_EVENT, onServerCart);
  }, [refreshServerCart]);

  const mutateCart = useCallback(async (productId: string, delta: 1 | -1) => {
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

  const innerTop =
    leadSpacing === "belowNav"
      ? "pt-[max(5.75rem,env(safe-area-inset-top)+4.25rem)] sm:pt-[7.5rem]"
      : "pt-12 sm:pt-16";
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const active = useMemo(
    () => categories.find((c) => c.slug === selectedSlug) ?? null,
    [categories, selectedSlug]
  );

  const scrollToCategory = useCallback((slug: string) => {
    document.getElementById(`category-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  return (
    <section
      className={`relative z-20 overflow-x-clip border-t border-black/[0.03] bg-[#f7f4ef] text-[#1a1625] ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_100%_70%_at_20%_-10%,rgba(167,139,250,0.14),transparent_50%),radial-gradient(ellipse_80%_60%_at_100%_20%,rgba(251,191,36,0.08),transparent_45%),radial-gradient(ellipse_60%_50%_at_50%_100%,rgba(196,181,253,0.1),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-violet-200/25 blur-3xl sm:-left-32 sm:top-32 sm:h-96 sm:w-96"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 top-[28%] h-64 w-64 rounded-full bg-amber-100/35 blur-3xl sm:right-0 sm:h-80 sm:w-80"
        aria-hidden
      />
      <div
        className={`relative mx-auto max-w-7xl px-4 pb-[max(5rem,env(safe-area-inset-bottom)+3rem)] sm:px-8 lg:px-10 ${innerTop}`}
      >
        <header className="relative pb-10 sm:pb-14">
          <div className="grid gap-10 lg:grid-cols-[1fr_minmax(260px,360px)] lg:items-stretch lg:gap-12 xl:gap-16">
            <div className="relative min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-[#6b5a7a]/90 sm:text-[11px] sm:tracking-[0.34em]">
                Vibac Arts
              </p>
              <h2 className="mt-5 font-serif text-[clamp(1.85rem,5.2vw,3.35rem)] font-medium leading-[1.08] tracking-tight text-[#14111c] sm:mt-6">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-5 max-w-xl text-[15px] leading-[1.65] text-[#534a5c] sm:mt-6 sm:text-[17px]">
                  {subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col justify-between gap-5 rounded-[1.75rem] border border-white/90 bg-white/40 p-6 shadow-[0_24px_64px_rgba(26,22,37,0.06)] backdrop-blur-xl backdrop-saturate-150 sm:p-7 lg:min-h-[240px]">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#6b5a7a]">The collection</p>
                <p className="mt-3 font-serif text-[clamp(2.5rem,6vw,3.5rem)] font-medium tabular-nums leading-none tracking-tight text-[#1a1625]">
                  {totalProducts}
                </p>
                <p className="mt-2 text-sm font-medium text-[#5c5266]">pieces to explore</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
                <span className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full bg-gradient-to-r from-[#4c1d95] via-[#5b21b6] to-[#7c3aed] px-5 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_10px_32px_rgba(91,33,182,0.32)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(91,33,182,0.38)] sm:flex-initial sm:min-h-0 sm:py-2.5">
                  Curated for makers
                </span>
                <Link
                  href={isCustomer ? "/cart" : "/login"}
                  className="inline-flex min-h-[48px] flex-1 touch-manipulation items-center justify-center rounded-full border border-[#1a1625]/10 bg-white/70 px-5 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-[#3d3646] shadow-[0_4px_20px_rgba(26,22,37,0.05)] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-[#7c3aed]/25 hover:bg-white/95 hover:text-[#5b21b6] hover:shadow-[0_10px_28px_rgba(124,58,237,0.12)] active:translate-y-0 sm:flex-initial sm:min-h-0 sm:py-2.5"
                >
                  {isCustomer ? "View cart" : "Sign in for cart"}
                </Link>
              </div>
            </div>
          </div>
        </header>

        {categories.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-dashed border-[#1a1625]/12 bg-white/70 p-10 text-center text-sm text-[#5c5266]">
            No categories yet. Run{" "}
            <code className="rounded-lg bg-[#1a1625]/[0.06] px-2 py-0.5 text-[13px] text-[#1a1625]/80">
              npm run db:seed
            </code>{" "}
            to load the catalog.
          </p>
        ) : !active ? (
          <>
            {/* Sticky horizontal category strip */}
            <div
              className={`sticky ${stripStickyTop} z-30 -mx-4 mb-10 rounded-2xl border border-white/60 bg-[#f7f4ef]/75 py-4 shadow-[0_12px_40px_rgba(26,22,37,0.05)] backdrop-blur-xl backdrop-saturate-150 sm:-mx-8 sm:mb-12 sm:px-1 sm:py-5 lg:-mx-10`}
            >
              <p className="mb-3 px-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6b5a7a] sm:mb-4 sm:px-5">
                Explore
              </p>
              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-5 sm:px-5 [&::-webkit-scrollbar]:hidden">
                {categories.map((category) => {
                  return (
                    <button
                      key={category.slug}
                      type="button"
                      onClick={() => scrollToCategory(category.slug)}
                      className="group/strip snap-start shrink-0 touch-manipulation text-left transition duration-300 will-change-transform hover:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed] active:scale-[0.96]"
                    >
                      <div className="relative h-[5.25rem] w-[5.75rem] overflow-hidden rounded-[1.15rem] bg-gradient-to-br from-[#ede9fe] to-[#fce7f3] shadow-[0_8px_28px_rgba(26,22,37,0.1)] ring-1 ring-white/80 transition duration-500 ease-out group-hover/strip:-translate-y-1 group-hover/strip:scale-[1.04] group-hover/strip:shadow-[0_16px_44px_rgba(124,58,237,0.22)] group-hover/strip:ring-[#c4b5fd]/90 sm:h-[5.75rem] sm:w-[6.25rem] sm:rounded-3xl">
                        {category.coverImage ? (
                          <CoverMedia
                            src={category.coverImage}
                            alt={category.name}
                            sizes="100px"
                            className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/strip:scale-[1.12]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[9px] font-bold uppercase tracking-[0.2em] text-[#1a1625]/25">
                            Art
                          </div>
                        )}
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a1625]/65 via-[#1a1625]/15 to-transparent opacity-90 transition duration-500 group-hover/strip:from-[#1a1625]/75"
                          aria-hidden
                        />
                        <div
                          className="pointer-events-none absolute inset-0 opacity-0 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] transition duration-500 group-hover/strip:opacity-100"
                          aria-hidden
                        />
                        <span className="absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-center text-[9px] font-semibold leading-tight text-white drop-shadow-md sm:text-[10px]">
                          {category.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category grid — 2 cols mobile, scales up */}
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {categories.map((category) => {
                return (
                  <article
                    id={`category-${category.slug}`}
                    key={category.slug}
                    className="group scroll-mt-[max(6.5rem,calc(env(safe-area-inset-top)+5.5rem))] sm:scroll-mt-36"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSlug(category.slug)}
                      className="relative w-full touch-manipulation overflow-hidden rounded-3xl bg-[#ede9fe] text-left shadow-[0_12px_40px_rgba(26,22,37,0.08)] ring-1 ring-[#1a1625]/[0.05] transition duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed] active:scale-[0.99] sm:hover:-translate-y-1 sm:hover:shadow-[0_24px_56px_rgba(91,33,182,0.15)] sm:hover:ring-[#7c3aed]/15"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden sm:aspect-[4/5]">
                        {category.coverImage ? (
                          <CoverMedia
                            src={category.coverImage}
                            alt={category.name}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
                            className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:sm:group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#e9d5ff] via-[#fce7f3] to-[#fef3c7] text-[10px] font-bold uppercase tracking-[0.25em] text-[#1a1625]/30">
                            Vibac
                          </div>
                        )}
                        {/* Gradient overlay */}
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a0f2e]/92 via-[#3b1f5c]/35 to-[#7c3aed]/10 sm:via-[#2d1b4e]/25"
                          aria-hidden
                        />
                        {/* Hover: extra vignette */}
                        <div
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(26,15,46,0.5)_100%)] opacity-0 transition duration-500 motion-safe:sm:group-hover:opacity-100"
                          aria-hidden
                        />

                        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end p-4 sm:p-6">
                          <div className="transition duration-500 motion-safe:sm:translate-y-0 motion-safe:sm:opacity-100">
                            <p className="font-serif text-lg font-medium leading-tight tracking-tight text-white drop-shadow-md sm:text-xl lg:text-2xl">
                              {category.name}
                            </p>
                            <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white/75 transition duration-500 motion-safe:sm:opacity-90 motion-safe:sm:group-hover:opacity-100">
                              {category.productCount} pieces
                            </p>
                          </div>

                          {/* CTA: always on touch; slide-up on hover-capable desktop */}
                          <div className="mt-4 sm:mt-5 motion-safe:sm:translate-y-0 motion-safe:sm:opacity-100 motion-safe:sm:transition motion-safe:sm:duration-400 motion-safe:sm:group-hover:translate-y-0 motion-safe:sm:group-hover:opacity-100 max-sm:opacity-100 sm:translate-y-3 sm:opacity-0">
                            <span className="inline-flex w-full min-h-[44px] items-center justify-center rounded-full bg-white/95 px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[#5b21b6] shadow-[0_8px_24px_rgba(0,0,0,0.2)] backdrop-blur-sm transition duration-300 sm:group-hover:bg-white sm:group-hover:shadow-[0_12px_28px_rgba(91,33,182,0.35)]">
                              Shop category
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-8 sm:mt-12">
            <div className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10 -mx-1 mb-4 flex justify-start sm:static sm:mx-0 sm:mb-0">
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                className="group inline-flex min-h-[48px] touch-manipulation items-center gap-2 rounded-full border border-[#1a1625]/10 bg-white/95 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5c5266] shadow-sm backdrop-blur-sm transition active:bg-[#1a1625]/5 sm:min-h-0 sm:py-2 sm:hover:border-[#7c3aed]/25 sm:hover:text-[#5b21b6]"
              >
                <span className="transition-transform group-hover:-translate-x-0.5" aria-hidden>
                  ←
                </span>
                All categories
              </button>
            </div>
            <div className="mt-4 border-b border-[#1a1625]/10 pb-6 sm:mt-8">
              <h3 className="font-serif text-2xl font-medium tracking-tight text-[#1a1625] sm:text-4xl">
                {active.name}
              </h3>
              <p className="mt-2 text-sm text-[#5c5266]">{active.productCount} products in this category</p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {active.products.map((product) => {
                const qty = cartMap[product.id] ?? 0;
                const atMax = qty >= product.stock;
                return (
                  <article
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(26,22,37,0.06)] ring-1 ring-[#1a1625]/[0.05] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(91,33,182,0.1)]"
                  >
                    <div className="relative aspect-square overflow-hidden bg-[#f4f0ff]">
                      <CoverMedia
                        src={product.image}
                        alt={product.name}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="transition duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-5">
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-xs font-semibold leading-snug text-[#1a1625] sm:text-[15px]">
                          {product.name}
                        </p>
                        <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-[#6b5a7a]">
                          {product.stock} in stock
                        </p>
                      </div>
                      <div className="mt-auto flex flex-col gap-3 border-t border-[#1a1625]/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm font-semibold tabular-nums text-[#1a1625] sm:text-lg lg:text-xl">
                          Rs {product.price.toFixed(2)}
                        </p>
                        {!isCustomer ? (
                          <Link
                            href="/login"
                            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#1a1625]/15 bg-white px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-[#5b21b6] shadow-sm transition hover:border-[#7c3aed]/30 sm:min-h-0 sm:w-auto"
                          >
                            Sign in to add
                          </Link>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => void mutateCart(product.id, 1)}
                            className="min-h-[44px] w-full shrink-0 touch-manipulation rounded-full bg-gradient-to-r from-[#5b21b6] to-[#7c3aed] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_6px_20px_rgba(91,33,182,0.35)] transition active:scale-[0.98] sm:min-h-0 sm:w-auto sm:px-5 sm:hover:brightness-110"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="flex w-full items-center justify-between gap-1 rounded-full border border-[#1a1625]/10 bg-[#faf8ff] p-1 shadow-inner sm:w-auto sm:min-w-[9.5rem]">
                            <button
                              type="button"
                              aria-label={`Remove one ${product.name} from cart`}
                              onClick={() => void mutateCart(product.id, -1)}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-medium text-[#5b21b6] transition hover:bg-white hover:shadow-sm active:scale-95"
                            >
                              −
                            </button>
                            <span className="min-w-[2rem] text-center text-sm font-bold tabular-nums text-[#1a1625]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add one ${product.name} to cart`}
                              disabled={atMax}
                              onClick={() => void mutateCart(product.id, 1)}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-medium text-[#5b21b6] transition hover:bg-white hover:shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:shadow-none"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
