import { expect, type Page } from "@playwright/test";

export async function addBanana(page: Page, meal: string, amount = "1") {
  await page.getByRole("button", { name: "Add food" }).click();
  await page.getByRole("dialog").getByRole("link", { name: meal }).click();
  await page.getByLabel("Search for a food").fill("banana");
  await page.keyboard.press("Enter");
  // By role, because Next keeps the last page in the document, hidden.
  await page
    .getByRole("spinbutton", { name: "Amount of Banana, raw" })
    .fill(amount);
  await page.getByRole("button", { name: "Add Banana, raw" }).click();
  await expect(page.locator("#day")).toBeFocused();
}
