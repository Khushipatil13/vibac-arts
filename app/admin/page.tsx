import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { AdminAppShell } from "@/components/admin/AdminAppShell";
import { AdminDashboardHome } from "@/components/admin/AdminDashboardHome";
import { authOptions } from "@/lib/auth";
import {
  emptyAdminDashboardData,
  getAdminDashboardData
} from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session?.user) {
    return (
      <main
        className="flex min-h-[100dvh] items-center justify-center bg-adm-canvas px-4 py-8 sm:px-6"
        style={{
          paddingTop: "max(2rem, env(safe-area-inset-top))",
          paddingBottom: "max(2rem, env(safe-area-inset-bottom))"
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-white/60 bg-white/95 p-6 text-center shadow-adm-card backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-bold text-adm-ink">Admin login required</h1>
          <p className="mt-3 text-sm text-adm-muted">
            Sign in with admin credentials to open the Art Shop dashboard.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-adm-blue to-sky-500 px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-adm-float"
          >
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  if (role !== "admin") {
    return (
      <main
        className="flex min-h-[100dvh] items-center justify-center bg-adm-canvas px-4 py-8 sm:px-6"
        style={{
          paddingTop: "max(2rem, env(safe-area-inset-top))",
          paddingBottom: "max(2rem, env(safe-area-inset-bottom))"
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-white/60 bg-white/95 p-6 text-center shadow-adm-card backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-bold text-adm-ink">Access denied</h1>
          <p className="mt-3 text-sm text-adm-muted">
            This dashboard is only for store administrators. Sign in with an admin account or continue shopping.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className="inline-flex justify-center rounded-xl border border-adm-line bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-adm-ink"
            >
              Sign in
            </Link>
            <Link
              href="/shop"
              className="inline-flex justify-center rounded-xl bg-gradient-to-r from-adm-blue to-sky-500 px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-adm-float"
            >
              Go to shop
            </Link>
          </div>
        </div>
      </main>
    );
  }

  let data = emptyAdminDashboardData();
  let dataError: string | null = null;
  try {
    data = await getAdminDashboardData();
  } catch (e) {
    console.error("[admin] getAdminDashboardData failed", e);
    dataError =
      "Dashboard data could not load. Check that MySQL is running and DATABASE_URL is correct, then refresh.";
  }

  const user = session.user;
  const name = user.name ?? user.email?.split("@")[0] ?? "Admin";
  const email = user.email ?? "";
  const image = (user as { image?: string | null }).image ?? null;

  return (
    <AdminAppShell userName={name} userEmail={email} userImage={image}>
      {dataError ? (
        <div
          className="mb-6 rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          role="alert"
        >
          {dataError}
        </div>
      ) : null}
      <AdminDashboardHome data={data} />
    </AdminAppShell>
  );
}
