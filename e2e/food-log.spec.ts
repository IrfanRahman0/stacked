import { expect, test } from "@playwright/test";

test("a new visitor logs a food, signs up, and keeps it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();

  await page.getByRole("link", { name: "Add food to breakfast" }).click();
  await page.getByLabel("Search for a food").fill("banana");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Add Banana, raw" }).click();

  const total = page.getByRole("paragraph").filter({ hasText: "g protein" });
  await expect(total).toContainText("122 calories");
  await page.reload();
  await expect(total).toContainText("122 calories");

  await page.getByRole("link", { name: "Save your data with an account" }).click();
  await page.getByLabel("Name").fill("Ada");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password").fill("only-for-this-test");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await expect(total).toContainText("122 calories");

  await page.getByLabel("Amount of Banana, raw").fill("2");
  await page.getByRole("button", { name: "Update Banana, raw" }).click();
  await expect(total).toContainText("244 calories");

  await page.getByRole("button", { name: "Delete Banana, raw" }).click();
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();
  await expect(total).toContainText("0 calories");
});
