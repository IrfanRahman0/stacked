import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/auth/auth-form";
import { SkipIfLoggedIn } from "@/auth/skip-if-logged-in";

export const metadata: Metadata = { title: "Log in | Stacked" };

export default function LoginPage() {
  return (
    <main className="plain">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <h1>Log in</h1>
      <AuthForm mode="login" />
      <p>
        No account?{" "}
        <Link href="/signup" className="button">
          Sign up
        </Link>
      </p>
      <Link href="/" className="button">
        Back to the tracker
      </Link>
    </main>
  );
}
