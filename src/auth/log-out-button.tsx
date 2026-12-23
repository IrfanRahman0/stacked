"use client";

import { useState } from "react";
import { authClient, reloadHome } from "./client";

export function LogOutButton() {
  const [failed, setFailed] = useState(false);

  async function logOut() {
    setFailed(false);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) setFailed(true);
    else reloadHome();
  }

  return (
    <>
      <button className="bubble" onClick={logOut}>
        Log out
      </button>
      <span role="alert">
        {failed && "You are still logged in. Try logging out again."}
      </span>
    </>
  );
}
