"use client";

import { type FormEvent, useState } from "react";
import { authClient, reloadHome } from "./client";
import { errorMessage } from "./error-message";

/** `failed` is the reason Google sent someone back without logging in. */
export function AuthForm({
  mode,
  google,
  failed,
}: {
  mode: "login" | "signup";
  google: boolean;
  failed?: string;
}) {
  const signingUp = mode === "signup";
  const [error, setError] = useState(
    failed ? errorMessage({ code: failed }) : "",
  );
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending(true);
    setError("");
    try {
      const result = signingUp
        ? await authClient.signUp.email({
            name: String(form.get("name")),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (!result.error) {
        reloadHome();
        return;
      }
      setError(errorMessage(result.error));
    } catch {
      setError("Can't reach the site. Check your connection, then try again.");
    }
    setPending(false);
  }

  async function continueWithGoogle() {
    setPending(true);
    setError("");
    const { error } = await authClient.signIn
      .social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login",
      })
      .catch(() => ({ error: {} }));
    if (!error) return; // the browser is on its way to Google
    setError(errorMessage(error));
    setPending(false);
  }

  return (
    // method="post" keeps the password out of the address bar if the page's
    // script hasn't loaded yet.
    <form method="post" onSubmit={submit}>
      {signingUp && (
        <p>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" autoComplete="name" required />
        </p>
      )}
      <p>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
        />
      </p>
      <p>
        <label htmlFor="password">
          Password{signingUp && " (at least 8 characters)"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={signingUp ? "new-password" : "current-password"}
          minLength={signingUp ? 8 : undefined}
          maxLength={128}
          required
        />
      </p>
      {signingUp && (
        <p>
          There&apos;s no password reset yet, so keep your password somewhere
          safe{google && ", or continue with Google"}.
        </p>
      )}
      <button className="bubble" disabled={pending}>
        {pending ? "Please wait…" : signingUp ? "Sign up" : "Log in"}
      </button>
      {google && (
        <button
          type="button"
          className="button"
          disabled={pending}
          onClick={continueWithGoogle}
        >
          Continue with Google
        </button>
      )}
      <p role="alert">{error}</p>
    </form>
  );
}
