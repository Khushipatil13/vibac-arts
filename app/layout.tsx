import type { Metadata, Viewport } from "next";
import { AuthProviders } from "@/components/AuthProviders";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter"
});

export const metadata: Metadata = {
  title: "Vibac Arts",
  description: "Premium scrollytelling commerce experience for Vibac Arts."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#eef2f9"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        {/* Served from /public — still loads if /_next/static/css/* is missing (stale .next / wrong port). */}
        <link rel="stylesheet" href="/tailwind.app.css" />
      </head>
      <body className={`${inter.className} min-h-screen antialiased`}>
        <AuthProviders>{children}</AuthProviders>
      </body>
    </html>
  );
}
