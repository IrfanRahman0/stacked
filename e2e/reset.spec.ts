import { expect, test } from "@playwright/test";

test("a forgotten password can be replaced from an email", async ({
  page,
  request,
}) => {
  const email = `forgetful-${Date.now()}@example.com`;
  await page.goto("/signup");
  await expect(page.getByText("no password reset")).toBeHidden();
  await page.getByRole("textbox", { name: "Name" }).fill("Ada");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("the-old-password");
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Forgot password" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();

  const inbox = await (await request.get("http://127.0.0.1:3102")).text();
  // Emails wrap long lines with "=" and write "=" as "=3D".
  const mine = inbox
    .slice(inbox.indexOf(`To: ${email}`))
    .replace(/=\r\n/g, "")
    .replace(/=3D/g, "=");
  const link = /http:\S+reset-password\S+/.exec(mine)![0];
  const setPassword = async () => {
    await page.goto(link);
    await page.getByLabel("New password").fill("the-new-password");
    await page.getByRole("button", { name: "Save password" }).click();
  };
  await setPassword();
  await expect(page.getByText("Your new password is saved.")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("the-new-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();

  await page.goto(link);
  await expect(page.getByText("expired or was already used")).toBeVisible();
});
