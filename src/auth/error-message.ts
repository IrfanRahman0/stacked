const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "That email already has an account. Log in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
  // Login and sign-up report a bad email differently. The form always sends
  // text for the other fields, so a bad email is all this can mean.
  INVALID_EMAIL: "Enter a valid email address.",
  account_not_linked:
    "You already have an account with this email. Log in with your password.",
  access_denied: "You stopped before Google was done. Nothing changed.",
  INVALID_TOKEN:
    "This link has expired or was already used. Ask for a new one.",
  VALIDATION_ERROR: "Enter a valid email address.",
};

export function errorMessage(error: { status?: number; code?: string }) {
  if (error.status === 429)
    return "Too many tries. Wait a minute, then try again.";
  return (
    messages[error.code ?? ""] ??
    "Something went wrong. Nothing you saved was lost. Try logging in."
  );
}
