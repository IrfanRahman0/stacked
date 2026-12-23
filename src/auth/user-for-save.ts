import { headers } from "next/headers";
import { getAuth } from "./auth";

/** The current user's id. A visitor's first save is what makes them a guest. */
export async function userIdForSave() {
  const auth = await getAuth();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (session) return session.user.id;

  // With an expired login's cookie, Better Auth would clear the new guest's too.
  const withoutCookie = new Headers(requestHeaders);
  withoutCookie.delete("cookie");
  const { user } = await auth.api.signInAnonymous({ headers: withoutCookie });
  return user.id;
}
