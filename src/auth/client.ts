import { createAuthClient } from "better-auth/client";

export const authClient = createAuthClient();

/** Goes home with a full page load, so nothing from the previous user stays on screen. */
export function reloadHome() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}
