import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { listWeights, saveWeight } from "@/weights/weights";
import { createAuth } from "./auth";
import { ada, type Auth, cookieFrom, post, sessionFor } from "./test-helpers";

const getTestDb = testDb();
const day = { date: "2026-12-01", pounds: 180 };
let auth: Auth;

beforeEach(() => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "pretend-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "pretend-secret");
  auth = createAuth(getTestDb());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** What Google sends back once a person agreed there. */
function googleSays(email: string) {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const person = {
    iss: "https://accounts.google.com",
    aud: "pretend-id",
    sub: `google-${email}`,
    exp: Math.floor(Date.now() / 1000) + 3600,
    email,
    email_verified: true,
    name: "Ada",
  };
  const id_token = `${part({ alg: "RS256" })}.${part(person)}.c2lnbmVk`;
  vi.stubGlobal("fetch", async (url: string | URL | Request) => {
    expect(String(url)).toBe("https://oauth2.googleapis.com/token");
    return Response.json({ access_token: "a", token_type: "Bearer", id_token });
  });
}

async function continueWithGoogle(email: string, cookie = "") {
  googleSays(email);
  const start = await post(auth, "/sign-in/social", {
    body: { provider: "google", callbackURL: "/", errorCallbackURL: "/login" },
    cookie,
  });
  expect(start.status).toBe(200);
  const google = new URL((await start.json()).url);
  expect(google.host).toBe("accounts.google.com");
  const back = new URL("http://localhost:3000/api/auth/callback/google");
  back.searchParams.set("code", "pretend-code");
  back.searchParams.set("state", google.searchParams.get("state")!);
  const cookies = [cookie, cookieFrom(start)].filter(Boolean).join("; ");
  const end = await auth.handler(
    new Request(back, { headers: { cookie: cookies } }),
  );
  return { to: end.headers.get("location"), cookie: cookieFrom(end) };
}

test("a new person gets an account, and the same one next time", async () => {
  const first = await continueWithGoogle("new@example.com");
  expect(first.to).toBe("/");
  const session = await sessionFor(auth, first.cookie);
  expect(session?.user).toMatchObject({ name: "Ada", isAnonymous: false });

  const second = await continueWithGoogle("new@example.com");
  const again = await sessionFor(auth, second.cookie);
  expect(again?.user.id).toBe(session?.user.id);
});

test("what a guest saved moves into the account", async () => {
  const guest = await post(auth, "/sign-in/anonymous");
  const guestCookie = cookieFrom(guest);
  const guestId = (await sessionFor(auth, guestCookie))!.user.id;
  await saveWeight(getTestDb(), guestId, day);

  const { cookie } = await continueWithGoogle("new@example.com", guestCookie);
  const { id } = (await sessionFor(auth, cookie))!.user;
  expect(await listWeights(getTestDb(), id, day.date)).toEqual([day]);
  expect(await getTestDb().select().from(user)).toHaveLength(1);
});

// Otherwise someone could sign up with another person's email and wait for them.
test("it never opens an account that was made with a password", async () => {
  await post(auth, "/sign-up/email", { body: ada });
  const { to, cookie } = await continueWithGoogle(ada.email);
  expect(to).toBe("/login?error=account_not_linked");
  expect(await sessionFor(auth, cookie)).toBeNull();
});

test("without the two Google values, the rest still works", async () => {
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  auth = createAuth(getTestDb());
  const body = { provider: "google", callbackURL: "/" };
  expect((await post(auth, "/sign-in/social", { body })).status).toBe(404);
  const res = await post(auth, "/sign-up/email", { body: ada });
  expect(res.status).toBe(200);
});
