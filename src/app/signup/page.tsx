import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/auth/auth-form";
import { SkipIfLoggedIn } from "@/auth/skip-if-logged-in";

export const metadata: Metadata = { title: "Sign up | Calorie Tracker" };

export default function SignupPage() {
  return (
    <main className="plain">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <h1>Sign up</h1>
      <p>Anything you saved as a guest moves into your account.</p>
      <AuthForm mode="signup" />
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
      <Link href="/">Back to the tracker</Link>
    </main>
  );
}
