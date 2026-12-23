"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { authClient } from "./client";
import { errorMessage } from "./error-message";

type Answer = { error: { status?: number; code?: string } | null };

/** Sends a form once and shows either what went wrong or that it worked. */
function useSend(send: (value: string) => Promise<Answer>) {
  // Next keeps the last page in the document, so a fixed id could exist twice.
  const id = useId();
  const [state, setState] = useState({ error: "", done: false });
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    const { error } = await send(String(form.get("value"))).catch(() => ({
      error: {},
    }));
    setState({ error: error ? errorMessage(error) : "", done: !error });
    setPending(false);
  }
  return { ...state, id, pending, submit };
}

export function ForgotPasswordForm() {
  const { error, done, id, pending, submit } = useSend((email) =>
    authClient.requestPasswordReset({ email, redirectTo: "/reset-password" }),
  );
  if (done)
    return (
      <p role="status">
        If that email has an account, a link is on its way. It works for one
        hour. Look in your spam folder too.
      </p>
    );
  return (
    <form method="post" onSubmit={submit}>
      <p>
        <label htmlFor={id + "email"}>Email</label>
        <input
          id={id + "email"}
          name="value"
          type="email"
          autoComplete="username"
          required
        />
      </p>
      <button className="bubble" disabled={pending}>
        {pending ? "Please wait…" : "Email me a link"}
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const { error, done, id, pending, submit } = useSend((newPassword) =>
    authClient.resetPassword({ newPassword, token }),
  );
  if (done)
    return (
      <>
        <p role="status">Your new password is saved.</p>
        <p>
          <Link href="/login" className="bubble">
            Log in
          </Link>
        </p>
      </>
    );
  return (
    <form method="post" onSubmit={submit}>
      <p>
        <label htmlFor={id + "password"}>
          New password (at least 8 characters)
        </label>
        <input
          id={id + "password"}
          name="value"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </p>
      <button className="bubble" disabled={pending}>
        {pending ? "Please wait…" : "Save password"}
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}
