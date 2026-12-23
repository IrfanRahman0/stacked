import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/auth/reset-forms";

export const metadata: Metadata = { title: "Forgot password | Stacked" };

export default function ForgotPasswordPage() {
  return (
    <main className="plain">
      <h1>Forgot password</h1>
      <p>Enter your email, and we&apos;ll send a link to set a new one.</p>
      <ForgotPasswordForm />
      <p>
        <Link href="/login" className="button">
          Back to log in
        </Link>
      </p>
    </main>
  );
}
