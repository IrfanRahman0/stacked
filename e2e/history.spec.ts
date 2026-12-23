import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

for (const width of [1280, 375])
  test(`the history follows what is logged (${width} wide)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const start = page.getByText("Add a food to start your history.");
    await expect(start).toHaveCount(1);
    await addBanana(page, "Lunch");
    await expect(start).toHaveCount(0);
    const days = page.getByRole("img", { name: "Logged 1 of the 84 days" });
    await expect(days.locator("svg")).toHaveCount(1);
    await expect(days.locator("> *")).toHaveCount(84);
    await expect(
      page.getByText("Streak 1 day", { exact: true }),
    ).toBeAttached();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await days.scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
