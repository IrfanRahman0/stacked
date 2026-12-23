import { expect, test } from "@playwright/test";

// Counts searches by asking the stand-in for USDA.
const searches = async () =>
  Number(await (await fetch("http://127.0.0.1:3101/count")).text());

test("a new visitor logs a food, signs up, and keeps it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();

  await page.getByRole("link", { name: "Add food to breakfast" }).click();
  await page.getByLabel("Search for a food").fill("banana");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Add Banana, raw" }).click();

  const total = page.getByRole("status").filter({ hasText: "g protein" });
  await expect(total).toContainText("122 calories");
  const day = page.getByRole("heading", { level: 2 });
  await expect(day).toBeFocused();
  await page.reload();
  await expect(total).toContainText("122 calories");

  await page.getByRole("link", { name: "Save your data with an account" }).click();
  await page.getByLabel("Name").fill("Ada");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password").fill("only-for-this-test");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await expect(total).toContainText("122 calories");

  await page.getByLabel("Amount of Banana, raw from breakfast").fill("2");
  await page.getByRole("button", { name: "Update Banana, raw from breakfast" }).click();
  await expect(total).toContainText("244 calories");

  await page.getByRole("link", { name: "Add food to lunch" }).click();
  await page.getByLabel("Search for a food").fill("banana");
  await page.keyboard.press("Enter");
  const add = page.getByRole("button", { name: "Add Banana, raw" });
  await expect(add).toBeVisible();
  const before = await searches();
  await add.click();
  await expect(total).toContainText("367 calories");
  expect(await searches()).toBe(before); // adding must not search again

  for (const meal of ["lunch", "breakfast"]) {
    const button = { name: `Delete Banana, raw from ${meal}` };
    await page.getByRole("button", button).click();
    await expect(page.getByRole("button", button)).toBeHidden();
    await expect(day).toBeFocused();
  }
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();
  await expect(total).toContainText("0 calories");
});
