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
    // Ember's lunch green is also a page color, so the shape needs its edge.
    await page.getByRole("button", { name: "Ember" }).click();
    for (const block of ["start", "center", "end"] as const) {
      await days.evaluate(
        (e, block) => e.scrollIntoView({ block, behavior: "instant" }),
        block,
      );
      await expect
        .poll(() =>
          days.locator("path").evaluate((path) => {
            const { stroke } = getComputedStyle(path);
            const { color, backgroundColor } = getComputedStyle(document.body);
            return stroke === color && stroke !== backgroundColor;
          }),
        )
        .toBe(true);
    }
    await days.scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
