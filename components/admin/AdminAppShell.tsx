"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const nav = [
  { href: "/admin", label: "Dashboard", icon: "grid", sectionId: "dashboard" as const },
  { href: "/admin#products", label: "Products", icon: "box", sectionId: "products" as const },
  { href: "/admin#inventory", label: "Inventory", icon: "inventory", sectionId: "inventory" as const },
  { href: "/admin#categories", label: "Categories", icon: "layers", sectionId: "categories" as const },
  { href: "/admin#orders", label: "Orders", icon: "cart", sectionId: "orders" as const },
  { href: "/admin#customers", label: "Customers", icon: "users", sectionId: "customers" as const },
  { href: "/admin#reports", label: "Reports", icon: "chart", sectionId: "reports" as const },
  { href: "/admin#settings", label: "Settings", icon: "gear", sectionId: "settings" as const }
] as const;

function scrollToSection(sectionId: string) {
  const id = sectionId || "dashboard";
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function Icon({ name }: { name: (typeof nav)[number]["icon"] }) {
  const common = "h-5 w-5 shrink-0 stroke-[1.75]";
  switch (name) {
    case "grid":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
          />
        </svg>
      );
    case "box":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      );
    case "inventory":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
          />
        </svg>
      );
    case "layers":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7l8-4 8 4M4 12l8 4 8-4M4 17l8 4 8-4" />
        </svg>
      );
    case "cart":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      );
    case "users":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      );
    case "chart":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
        </svg>
      );
    case "gear":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return null;
  }
}

type Props = {
  userName: string;
  userEmail: string;
  userImage: string | null;
  children: React.ReactNode;
};

export function AdminAppShell({ userName, userEmail, userImage, children }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("dashboard");
  const [avatarBroken, setAvatarBroken] = useState(false);
  const initial = userName.slice(0, 1).toUpperCase() || userEmail.slice(0, 1).toUpperCase() || "A";

  useEffect(() => {
    setAvatarBroken(false);
  }, [userImage]);

  const readHashSection = useCallback(() => {
    if (typeof window === "undefined") return "dashboard";
    const h = window.location.hash.replace(/^#/, "");
    return h || "dashboard";
  }, []);

  useEffect(() => {
    const onHash = () => {
      const id = readHashSection();
      setActiveSection(id);
      if (pathname === "/admin") {
        scrollToSection(id);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [pathname, readHashSection]);

  useEffect(() => {
    if (pathname !== "/admin") return;
    const id = readHashSection();
    setActiveSection(id);
    const run = () => scrollToSection(id);
    run();
    const t2 = window.setTimeout(run, 200);
    return () => window.clearTimeout(t2);
  }, [pathname, readHashSection]);

  return (
    <div
      className="flex min-h-[100dvh] bg-adm-canvas text-adm-ink"
      style={{
        paddingLeft: "max(0px, env(safe-area-inset-left))",
        paddingRight: "max(0px, env(safe-area-inset-right))"
      }}
    >
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-adm-ink/30 backdrop-blur-[2px] lg:hidden"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-[100dvh] w-[min(88vw,288px)] flex-col border-r border-adm-line bg-white/95 shadow-xl backdrop-blur-xl transition-transform duration-300 ease-out lg:w-[260px] lg:translate-x-0 lg:bg-white/80 lg:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <div className="flex items-center gap-3 border-b border-adm-line px-4 py-4 sm:px-6 sm:py-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-200 via-rose-200 to-sky-200 text-lg shadow-adm-card sm:h-10 sm:w-10">
            🎨
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-adm-ink">Art Shop</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-adm-muted">Admin</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-2 py-3 sm:px-3 sm:py-4">
          {nav.map((item) => {
            const onAdmin = pathname === "/admin";
            const active = onAdmin && activeSection === item.sectionId;
            return (
              <Link
                key={item.label}
                href={item.href}
                scroll={false}
                onClick={(e) => {
                  if (onAdmin && item.href !== "/admin") {
                    e.preventDefault();
                    const id = item.sectionId;
                    window.history.pushState(null, "", `${pathname}#${id}`);
                    setActiveSection(id);
                    scrollToSection(id);
                    setMobileOpen(false);
                    return;
                  }
                  if (onAdmin && item.href === "/admin") {
                    e.preventDefault();
                    window.history.pushState(null, "", pathname);
                    setActiveSection("dashboard");
                    scrollToSection("dashboard");
                    setMobileOpen(false);
                    return;
                  }
                  setMobileOpen(false);
                }}
                className={`flex min-h-[48px] touch-manipulation items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition active:scale-[0.99] sm:min-h-0 sm:py-2.5 sm:text-sm ${
                  active
                    ? "bg-gradient-to-r from-adm-peach to-orange-100/80 text-adm-coral shadow-sm"
                    : "text-adm-muted active:bg-adm-fog sm:hover:bg-adm-fog sm:hover:text-adm-ink"
                }`}
              >
                <span className={active ? "text-adm-coral" : "text-adm-muted"}>
                  <Icon name={item.icon} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div
          className="border-t border-adm-line p-3 sm:p-4"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex min-h-[48px] touch-manipulation items-center justify-center rounded-xl px-3 py-3 text-center text-sm font-semibold text-adm-blue active:bg-adm-blue-soft sm:min-h-0 sm:py-2 sm:text-xs"
          >
            ← Back to site
          </Link>
        </div>
      </aside>

      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col lg:pl-[260px]">
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-adm-line bg-white/85 px-3 py-2.5 backdrop-blur-xl sm:gap-4 sm:px-5 sm:py-3 lg:px-8"
          style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-adm-line bg-white text-adm-ink active:bg-adm-fog lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-adm-ink sm:text-lg lg:text-xl">
                Admin Dashboard
              </h1>
              <p className="hidden text-xs text-adm-muted sm:block">Overview &amp; store management</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-adm-line bg-white text-adm-muted active:bg-adm-fog sm:h-10 sm:w-10"
              aria-label="Notifications"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </button>
            <button
              type="button"
              className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-adm-line bg-white text-adm-muted active:bg-adm-fog sm:h-10 sm:w-10"
              aria-label="Settings"
              onClick={() => {
                if (pathname === "/admin") {
                  window.history.pushState(null, "", `${pathname}#settings`);
                  setActiveSection("settings");
                  scrollToSection("settings");
                }
              }}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <div className="ml-0.5 flex min-w-0 items-center gap-2 rounded-2xl border border-adm-line bg-white py-1 pl-1 pr-2 shadow-adm-card sm:py-1.5 sm:pl-1.5 sm:pr-3">
              {userImage && !avatarBroken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userImage}
                  alt=""
                  className="h-10 w-10 rounded-full object-cover sm:h-9 sm:w-9"
                  onError={() => setAvatarBroken(true)}
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-adm-blue to-sky-400 text-sm font-bold text-white sm:h-9 sm:w-9">
                  {initial}
                </span>
              )}
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-sm font-semibold text-adm-ink">{userName}</p>
                <p className="truncate text-[11px] text-adm-muted">{userEmail}</p>
              </div>
            </div>
          </div>
        </header>

        <main
          className="flex-1 px-3 py-4 sm:px-5 sm:py-6 lg:p-8"
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
