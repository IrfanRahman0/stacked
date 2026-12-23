import Link from "next/link";
import { getCurrentUser } from "./current-user";
import { LogOutButton } from "./log-out-button";

export async function AccountBar() {
  const user = await getCurrentUser();
  if (user && !user.isGuest) {
    return (
      <div className="account">
        <span>{user.name}</span> <LogOutButton />
      </div>
    );
  }
  return (
    <div className="account">
      <Link href="/signup" className="bubble">
        Sign up
      </Link>
      <Link href="/login" className="bubble">
        Log in
      </Link>
    </div>
  );
}
