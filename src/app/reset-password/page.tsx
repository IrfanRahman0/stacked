import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewPasswordForm } from "@/auth/reset-forms";

export const metadata: Metadata = { title: "New password | Stacked" };

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <main className="plain">
      <h1>New password</h1>
      <Suspense>
        <NewPassword searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewPassword({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token === "string") return <NewPasswordForm token={token} />;
  return (
    <>
      <p role="alert">This link has expired or was already used.</p>
      <p>
        <Link href="/forgot-password" className="button">
          Get a new link
        </Link>
      </p>
    </>
  );
}
