"use client";

import { authClient, reloadHome } from "./client";

export function LogOutButton() {
  async function logOut() {
    await authClient.signOut();
    reloadHome();
  }
  return <button onClick={logOut}>Log out</button>;
}
