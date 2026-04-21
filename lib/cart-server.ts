import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type CartSessionResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "no_session" | "admin" | "no_db_user" };

/** Real DB user only; demo admin (`admin-1`) and Google-only JWT without User row → no cart. */
export async function resolveCustomerCartSession(): Promise<CartSessionResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { ok: false, reason: "no_session" };
  const role = (session.user as { role?: string }).role;
  if (role === "admin") return { ok: false, reason: "admin" };
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { ok: false, reason: "no_db_user" };
  return { ok: true, userId: user.id };
}
