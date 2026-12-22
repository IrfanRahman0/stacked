import { headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "./auth";

/** Who is looking at this page. Null means a visitor who hasn't saved anything. */
export const getCurrentUser = cache(async () => {
  const requestHeaders = await headers();
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: requestHeaders,
    // Pages can't update cookies, so only saving extends the 90 days.
    query: { disableRefresh: true },
  });
  if (!session) return null;
  const { id, name, isAnonymous } = session.user;
  return { id, name, isGuest: Boolean(isAnonymous) };
});
