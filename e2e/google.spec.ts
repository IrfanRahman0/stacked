import { expect, test } from "@playwright/test";

test("Continue with Google goes to Google, and a refusal is explained", async ({
  page,
}) => {
  await page.route("https://accounts.google.com/**", (route) =>
    route.fulfill({ body: "Pretend Google" }),
  );
  for (const path of ["/signup", "/login"]) {
    await page.goto(path);
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page.getByText("Pretend Google")).toBeVisible();
  }
  await page.goto("/login?error=account_not_linked");
  await expect(
    page.getByText("You already have an account with this email."),
  ).toBeVisible();
});
