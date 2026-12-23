import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

for (const [size, width] of [
  ["computer", 1280],
  ["phone", 375],
] as const)
  test(`yesterday's food can be logged again today (${size})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const day = page.locator("#day");
    const again = page.getByRole("button", { name: /today$/ });
    await addBanana(page, "Dinner", "3");
    await expect(day).toHaveText("1,633 calories left");
    await expect(again).toHaveCount(0); // today has nothing to repeat

    await page.getByRole("link", { name: "Previous day" }).click();
    await expect(day).toHaveText("2,000 calories left");
    await expect(again).toHaveCount(0); // an empty day has nothing either
    await addBanana(page, "Breakfast");
    await expect(day).toHaveText("1,878 calories left");
    await addBanana(page, "Lunch");
    await expect(day).toHaveText("1,756 calories left");

    // Pressed twice, as an impatient person would
    await page
      .getByRole("button", { name: "Log breakfast again today" })
      .dblclick();
    await expect(day).toHaveText("1,511 calories left");
    await expect(day).toBeFocused();
    await expect(again).toHaveCount(0);

    await page.getByRole("link", { name: "Previous day" }).click();
    await expect(day).toHaveText("1,756 calories left");
    const all = page.getByRole("button", { name: "Copy this day to today" });
    await expect(all).toBeEnabled();
    const right = await all.evaluate((e) => e.getBoundingClientRect().right);
    expect(right).toBeLessThanOrEqual(width);
    await all.click();
    await expect(day).toHaveText("1,267 calories left");
    await page.reload();
    await expect(day).toHaveText("1,267 calories left");
  });
