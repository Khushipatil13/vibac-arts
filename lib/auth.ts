import type { NextAuthOptions } from "next-auth";
import type { User as NextAuthUser } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { verifyPassword } from "@/lib/password";
import { isLikelyEmail, normalizeSignupPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

/** Placeholder strings in .env.local are truthy and would hide the demo Credentials provider. */
export function isGoogleOAuthConfigured(): boolean {
  const id = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
  const secret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();
  if (!id || !secret) return false;
  const lower = id.toLowerCase();
  if (lower.includes("replace") || lower.includes("your_") || lower.includes("xxx")) {
    return false;
  }
  if (secret.toLowerCase().includes("replace") || secret.toLowerCase().includes("your_")) {
    return false;
  }
  return true;
}

type CredentialsUser = NextAuthUser & {
  phone?: string;
  appRole?: "admin" | "customer";
};

function sessionUserFromDb(user: {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  image: string | null;
}): NextAuthUser {
  const label = user.email ?? user.phone ?? "";
  return {
    id: user.id,
    email: label,
    name: user.name ?? label,
    image: user.image ?? undefined
  };
}

const credentialsProvider = CredentialsProvider({
  name: "Email & password",
  credentials: {
    email: { label: "Email or phone", type: "text" },
    password: { label: "Password", type: "password" }
  },
  async authorize(credentials) {
    const raw = credentials?.email?.trim() ?? "";
    const password = credentials?.password ?? "";
    if (!raw || !password.trim()) return null;

    if (raw.toLowerCase() === "admin@vibac.art" && password.trim() === "admin123") {
      return {
        id: "admin-1",
        name: "Vibac Admin",
        email: "admin@vibac.art",
        appRole: "admin"
      } satisfies CredentialsUser;
    }

    try {
      let user = null as Awaited<ReturnType<typeof prisma.user.findFirst>>;

      if (isLikelyEmail(raw)) {
        user = await prisma.user.findFirst({
          where: { email: raw.toLowerCase() }
        });
      } else {
        let phone = normalizeSignupPhone(raw);
        if (!phone) {
          const digits = raw.replace(/\D/g, "");
          if (digits.length >= 11 && digits.length <= 15) {
            phone = `+${digits}`;
          }
        }
        if (!phone) return null;
        user = await prisma.user.findFirst({ where: { phone } });
      }

      if (!user) return null;
      if (!user.passwordHash) {
        console.warn(
          "[auth] Credentials sign-in rejected: account has no password (likely Google sign-up). User id:",
          user.id
        );
        return null;
      }
      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok) return null;

      return {
        ...sessionUserFromDb(user),
        phone: user.phone ?? undefined,
        appRole: user.role === "ADMIN" ? "admin" : "customer"
      } satisfies CredentialsUser;
    } catch (e) {
      console.error("[auth] authorize failed (database or crypto)", e);
      return null;
    }
  }
});

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    credentialsProvider,
    ...(isGoogleOAuthConfigured()
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!
          })
        ]
      : [])
  ],
  pages: {
    signIn: "/login"
  },
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user && account?.provider === "google" && user.email) {
        const email = user.email.toLowerCase();
        const dbUser = await prisma.user.upsert({
          where: { email },
          create: {
            email,
            name: user.name ?? email,
            image: user.image ?? null,
            role: "CUSTOMER"
          },
          update: {
            name: user.name ?? undefined,
            image: user.image ?? undefined
          }
        });
        token.sub = dbUser.id;
        token.email = dbUser.email ?? dbUser.phone ?? "";
        token.name = dbUser.name;
        token.picture = dbUser.image;
        token.phone = dbUser.phone;
        token.role = dbUser.role === "ADMIN" ? "admin" : "customer";
      } else if (user) {
        token.sub = user.id;
        if (user.email) token.email = user.email;
        if (user.name) token.name = user.name;
        if (user.image) token.picture = user.image;
        const u = user as CredentialsUser;
        if (u.phone) token.phone = u.phone;
        if (u.appRole) token.role = u.appRole;
      }

      const email = typeof token.email === "string" ? token.email.toLowerCase() : "";
      if (!token.role) {
        token.role = email === "admin@vibac.art" ? "admin" : "customer";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? undefined;
        const email = typeof token.email === "string" ? token.email.toLowerCase() : "";
        session.user.role =
          (token.role as string | undefined) ??
          (email === "admin@vibac.art" ? "admin" : "customer");
        session.user.phone = (token.phone as string | undefined) ?? null;
        if (token.email && !session.user.email) {
          session.user.email = token.email as string;
        }
      }
      return session;
    }
  }
};
