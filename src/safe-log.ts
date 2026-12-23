// Drizzle and PostgreSQL put the values of a failed query in their errors, and
// those can be password hashes, login tokens or what someone ate.

type DatabaseError = Error & {
  query?: string;
  severity?: string;
  code?: string;
  constraint?: string;
};

const holdsValues = (error: DatabaseError): boolean =>
  error.query !== undefined ||
  error.severity !== undefined ||
  (error.cause instanceof Error && holdsValues(error.cause));

function describe(error: DatabaseError): string {
  let summary = `${error.name}: ${error.message || error.code}`;
  if (error.severity !== undefined)
    summary = `Database error ${error.code} ${error.constraint ?? ""}`;
  else if (error.query !== undefined) summary = `Failed query: ${error.query}`;
  // The stack repeats the message, so keep only what comes after it.
  const [, ...where] = (error.stack ?? "").split(error.message);
  const lines = error.message && where.length === 1 ? where[0] : "";
  const cause =
    error.cause instanceof Error ? `\nCause: ${describe(error.cause)}` : "";
  return summary + lines + cause;
}

/** The same thing to log, without the values of a failed query. */
export function withoutValues(logged: unknown) {
  if (logged instanceof Error && holdsValues(logged)) return describe(logged);
  if (typeof logged === "string" && logged.includes("Failed query:"))
    return logged.replace(/\nparams: [\s\S]*/, "\nparams: (hidden)");
  return logged;
}

export function hideValuesInLogs() {
  const log = console.error;
  console.error = (...args) => log(...args.map(withoutValues));
}
