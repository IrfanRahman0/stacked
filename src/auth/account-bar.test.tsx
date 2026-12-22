import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { AccountBar } from "./account-bar";
import { getCurrentUser } from "./current-user";

vi.mock("./current-user", () => ({ getCurrentUser: vi.fn() }));

async function show(user: Awaited<ReturnType<typeof getCurrentUser>>) {
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  return renderToStaticMarkup(await AccountBar());
}

test("a new visitor can sign up or log in", async () => {
  const html = await show(null);
  expect(html).toContain('href="/signup"');
  expect(html).toContain('href="/login"');
  expect(html).not.toContain("Clearing cookies");
});

test("a guest is warned, and gets no log out button that would lose their data", async () => {
  const html = await show({ id: "g", name: "Anonymous", isGuest: true });
  expect(html).toContain("Clearing cookies will lose it.");
  expect(html).toContain('href="/signup"');
  expect(html).not.toContain("Log out");
});

test("an account holder sees their name and can log out", async () => {
  const html = await show({ id: "a", name: "Ada", isGuest: false });
  expect(html).toContain("Ada");
  expect(html).toContain("Log out");
  expect(html).not.toContain('href="/signup"');
});
