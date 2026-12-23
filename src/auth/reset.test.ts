import { beforeEach, expect, test, vi } from "vitest";
import { testDb } from "@/db/test-db";
import { createAuth } from "./auth";
import { sendEmail } from "./email";
import { ada, type Auth, cookieFrom, post, sessionFor } from "./test-helpers";

vi.mock("./email", () => ({ canEmail: () => true, sendEmail: vi.fn() }));

const getTestDb = testDb();
let auth: Auth;
let cookie: string;

beforeEach(async () => {
  vi.mocked(sendEmail).mockReset().mockResolvedValue();
  auth = createAuth(getTestDb());
  cookie = cookieFrom(await post(auth, "/sign-up/email", { body: ada }));
});

const ask = (email: string) =>
  post(auth, "/request-password-reset", {
    body: { email, redirectTo: "/reset-password" },
  });
const emails = () => vi.mocked(sendEmail).mock.calls;
const token = () => /reset-password\/([^?]+)/.exec(emails()[0][2])![1];
const change = (token: string, newPassword = "brand-new-password") =>
  post(auth, "/reset-password", { body: { token, newPassword } });
const logIn = async (password: string) =>
  (await post(auth, "/sign-in/email", { body: { ...ada, password } })).status;

test("the emailed link sets a new password, once", async () => {
  expect((await ask(ada.email)).status).toBe(200);
  const [to, , text] = emails()[0];
  expect(to).toBe(ada.email);
  expect(text).toContain("http://localhost:3000/api/auth/reset-password/");

  expect((await change(token())).status).toBe(200);
  expect(await logIn("brand-new-password")).toBe(200);
  expect(await logIn(ada.password)).toBe(401);
  // Whoever was logged in with the old password is out.
  expect(await sessionFor(auth, cookie)).toBeNull();
  expect((await change(token(), "another-password")).status).toBe(400);
});

test("the link stops working after an hour", async () => {
  await ask(ada.email);
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60_000 });
  const { status } = await change(token());
  vi.useRealTimers();
  expect(status).toBe(400);
});

test("an unknown email gets the same answer, and no email is sent", async () => {
  const known = await (await ask(ada.email)).json();
  const unknown = await ask("nobody@example.com");
  expect(unknown.status).toBe(200);
  expect(await unknown.json()).toEqual(known);
  expect(emails()).toHaveLength(1);
});

test("nobody's inbox can be flooded, even from many addresses", async () => {
  for (let i = 0; i < 6; i++)
    await auth.handler(
      new Request("http://localhost:3000/api/auth/request-password-reset", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": `10.1.1.${i}`,
        },
        body: JSON.stringify({ email: ada.email }),
      }),
    );
  expect(emails()).toHaveLength(3);
});
