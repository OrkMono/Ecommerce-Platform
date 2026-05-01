// app/layout.tsx
// Root layout — wraps every page. Sets the HTML structure, fonts, and global providers.

import type { Metadata } from "next";
import { Sora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const headingFont = Sora({
  subsets: ["latin"],
  variable: "--font-heading",
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "KHshop — Discover Amazing Products",
  description: "Your one-stop shop for everything you need",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className={`${headingFont.variable} ${bodyFont.variable} flex min-h-screen flex-col font-[var(--font-body)]`}>
        {/* Persistent top navigation bar */}
        <Navbar />

        {/* Page content — grows to fill remaining vertical space */}
        <main className="flex-1">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  );
}
