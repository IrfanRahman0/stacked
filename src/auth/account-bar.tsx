import Link from "next/link";
import { getCurrentUser } from "./current-user";
import { LogOutButton } from "./log-out-button";

export async function AccountBar() {
  const user = await getCurrentUser();
  if (user && !user.isGuest) {
    return (
      <p className="account">
        {user.name} <LogOutButton />
      </p>
    );
  }
  return (
    <div className="account">
      {user && (
        <p>Your data is only in this browser. Clearing cookies will lose it.</p>
      )}
      <p>
        <Link href="/signup">Save your data with an account</Link>{" "}
        <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}
