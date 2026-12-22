import { cookies } from "next/headers";
import { cache } from "react";
import { getAuth } from "./auth";

/** Who is looking at this page. Null means a visitor who hasn't saved anything. */
export const getCurrentUser = cache(async () => {
  // Not headers(): right after a guest's first save, only cookies() is up to date.
  const cookie = (await cookies()).toString();
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: new Headers({ cookie }),
    // Pages can't update cookies, so only saving extends the 90 days.
    query: { disableRefresh: true },
  });
  if (!session) return null;
  const { id, name, isAnonymous } = session.user;
  return { id, name, isGuest: Boolean(isAnonymous) };
});
