import { redirect } from "next/navigation";
import { getCurrentUser } from "./current-user";

/** Sends account holders home. Guests stay, since they may want an account. */
export async function SkipIfLoggedIn() {
  const user = await getCurrentUser();
  if (user && !user.isGuest) redirect("/");
  return null;
}
