import type { Metadata } from "next";
import { Inter_Tight, Sofia_Sans_Extra_Condensed } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AccountBar } from "@/auth/account-bar";
import { StyleSwitch } from "@/look/style-switch";
import { applySavedStyle } from "@/look/styles";
import "./globals.css";

const text = Inter_Tight({ subsets: ["latin"], variable: "--text" });
const headings = Sofia_Sans_Extra_Condensed({
  subsets: ["latin"],
  variable: "--headings",
});

export const metadata: Metadata = {
  title: "Stacked",
  description: "A calorie tracker that stacks your day into a burger",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { title: "Stacked", statusBarStyle: "black" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may change data-style before React starts.
    <html
      lang="en"
      data-style="black"
      className={`${text.variable} ${headings.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: applySavedStyle }} />
        <header className="top">
          <Link href="/">Stacked</Link>
          <StyleSwitch />
          <Suspense fallback={<div className="account" />}>
            <AccountBar />
          </Suspense>
        </header>
        {children}
        <footer className="end">
          <Link href="/privacy" className="bubble">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  );
}
