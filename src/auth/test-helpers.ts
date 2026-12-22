import { createAuth } from "./auth";

export type Auth = ReturnType<typeof createAuth>;

export const ada = {
  name: "Ada",
  email: "ada@example.com",
  password: "password123",
};

export function post(
  auth: Auth,
  path: string,
  { body = {}, cookie = "", origin = "http://localhost:3000" } = {},
) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie },
      body: JSON.stringify(body),
    }),
  );
}

/** The cookie a browser would send back after this response. */
export const cookieFrom = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

export const sessionFor = (auth: Auth, cookie: string) =>
  auth.api.getSession({ headers: new Headers({ cookie }) });
