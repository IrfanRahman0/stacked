import { headers } from "next/headers";
import { getAuth } from "./auth";

/** The current user's id. A visitor's first save is what makes them a guest. */
export async function userIdForSave() {
  const auth = await getAuth();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const { user } =
    session ?? (await auth.api.signInAnonymous({ headers: requestHeaders }));
  return user.id;
}
