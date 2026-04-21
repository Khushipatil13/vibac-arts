"use client";

import { StyleRecovery } from "@/components/StyleRecovery";
import { SessionProvider } from "next-auth/react";

export function AuthProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <StyleRecovery />
    </SessionProvider>
  );
}
