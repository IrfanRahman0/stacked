import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

test("a food added before can be added again without searching", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "Add food to lunch" }).click();
  await expect(
    page.getByRole("heading", { name: "Add to lunch" }),
  ).toBeVisible();
  const recent = page.getByRole("heading", { name: "Recent" });
  await expect(recent).toHaveCount(0);
  await page.getByRole("link", { name: "Back to the day" }).click();

  await addBanana(page, "Breakfast", "2");
  await page.getByRole("link", { name: "Add food to lunch" }).click();
  await expect(recent).toBeVisible();
  const amount = page.getByRole("spinbutton", {
    name: "Amount of Banana, raw",
  });
  await expect(amount).toHaveValue("1");
  await page.getByRole("button", { name: "Add Banana, raw" }).click();
  await expect(page.locator("#day")).toHaveText("1,633 calories left");

  // A search shows only what was searched for
  await page.getByRole("link", { name: "Add food to dinner" }).click();
  await expect(recent).toBeVisible();
  await page.getByLabel("Search for a food").fill("zzz");
  await page.keyboard.press("Enter");
  await expect(page.getByText("No foods found for “zzz”.")).toBeVisible();
  await expect(recent).toHaveCount(0);
});
