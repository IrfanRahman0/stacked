import type { Metadata } from "next";
import {
  Schibsted_Grotesk,
  Sofia_Sans_Extra_Condensed,
} from "next/font/google";
import Link from "next/link";
import { StyleSwitch } from "@/look/style-switch";
import { applySavedStyle } from "@/look/styles";
import "./globals.css";

const text = Schibsted_Grotesk({ subsets: ["latin"], variable: "--text" });
const headings = Sofia_Sans_Extra_Condensed({
  subsets: ["latin"],
  variable: "--headings",
});

export const metadata: Metadata = {
  title: "Calorie Tracker",
  description: "Track calories, macros and weekly goals",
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
          <Link href="/">Calorie tracker</Link>
          <StyleSwitch />
        </header>
        {children}
      </body>
    </html>
  );
}
