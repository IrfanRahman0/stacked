import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/auth/current-user";
import { DeleteAccountButton } from "@/auth/delete-account-button";

export const metadata: Metadata = { title: "Privacy | Stacked" };

export default function PrivacyPage() {
  return (
    <main className="plain">
      <h1>Privacy</h1>
      <h2>What Stacked saves</h2>
      <p>
        The food, meals, goals, water and weight you enter. With an account,
        also your name and email, and a scrambled form of your password that
        can&apos;t be read back.
      </p>
      <p>
        While you use the site, it also saves your network address and the kind
        of browser you have. That is how it keeps you logged in and slows down
        people who guess passwords.
      </p>
      <h2>Who sees it</h2>
      <p>
        Other people using Stacked never see what you save. There are no ads,
        and nothing is sold. Neon stores the data and Vercel runs the site.
      </p>
      <p>
        When you search for a food, the words you type go to the US Department
        of Agriculture&apos;s food database, without your name or email. If you
        ask for a new password, the email is sent through Gmail.
      </p>
      <h2>Deleting it</h2>
      <p>
        You can delete everything here at any time. Backups at Neon are
        overwritten later.
      </p>
      <Suspense>
        <DeleteMine />
      </Suspense>
      <p>
        <Link href="/" className="button">
          Back to the tracker
        </Link>
      </p>
    </main>
  );
}

async function DeleteMine() {
  const user = await getCurrentUser();
  return user && <DeleteAccountButton isGuest={user.isGuest} />;
}
