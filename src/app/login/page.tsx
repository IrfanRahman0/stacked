import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/auth/auth-form";
import { canEmail } from "@/auth/email";
import { googleLogin } from "@/auth/google";
import { SkipIfLoggedIn } from "@/auth/skip-if-logged-in";

export const metadata: Metadata = { title: "Log in | Stacked" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="plain">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <h1>Log in</h1>
      <Suspense>
        <LoginForm searchParams={searchParams} />
      </Suspense>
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

async function LoginForm({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  return (
    <AuthForm
      mode="login"
      google={!!googleLogin()}
      reset={canEmail()}
      failed={typeof error === "string" ? error : undefined}
    />
  );
}
