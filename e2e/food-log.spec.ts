import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

// Asks the stand-in for USDA. Only counts these words, as other tests search too.
const searches = async (words: string): Promise<number> => {
  const all = await fetch("http://127.0.0.1:3101/searches");
  return (await all.json()).filter((query: string) => query === words).length;
};

for (const [size, width] of [
  ["computer", 1280],
  ["phone", 375],
] as const)
  test(`a new visitor makes it theirs, signs up, and keeps it (${size})`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on(
      "console",
      (m) =>
        m.type() === "error" && errors.push(`${m.text()} ${m.location().url}`),
    );
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.getByText("Nothing logged yet.")).toBeVisible();
    const day = page.locator("#day");
    await expect(day).toHaveText("2,000 calories left");

    // Goals, water, picture and style
    await page.getByRole("slider", { name: "Calories a day" }).fill("2200");
    await page.getByRole("button", { name: "Save goals" }).click();
    await expect(page.getByText("Saved, from this week on.")).toBeVisible();
    await expect(day).toHaveText("2,200 calories left");
    const glass = page.getByRole("button", { name: "Add a glass" });
    await glass.click();
    await glass.click();
    await expect(page.getByText("0.5 of 2 liters")).toBeVisible();
    await page.getByRole("button", { name: "Change food" }).click();
    await page.getByRole("button", { name: "Pizza" }).click();
    await page.getByRole("button", { name: "Ember" }).click();

    await addBanana(page, "Breakfast");
    await expect(day).toHaveText("2,078 calories left");

    async function nothingSticksOut() {
      const underlined = await page.evaluate(() =>
        [...document.querySelectorAll("body *")]
          .filter((e) =>
            getComputedStyle(e).textDecorationLine.includes("underline"),
          )
          .map((e) => e.textContent),
      );
      expect(underlined).toEqual([]);
      const sideways = await page.evaluate(() =>
        [...document.querySelectorAll("input, button, select, .top a")]
          .filter((e) => e.getBoundingClientRect().right > innerWidth)
          .map((e) => e.id || e.textContent),
      );
      expect(sideways).toEqual([]);
    }
    async function everythingIsThere() {
      await expect(day).toHaveText("2,078 calories left");
      await expect(page.getByText("0.5 of 2 liters")).toBeVisible();
      await expect(
        page.getByRole("img", { name: "A pizza with 1 food, 6%" }),
      ).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-style", "ember");
      await nothingSticksOut();
    }
    await everythingIsThere();
    await page.reload();
    await everythingIsThere();

    await page.getByRole("link", { name: "Sign up" }).click();
    await nothingSticksOut();
    await page.getByRole("textbox", { name: "Name" }).fill("Ada");
    await page
      .getByLabel("Email")
      .fill(`ada-${size}-${Date.now()}@example.com`);
    await page.getByLabel("Password").fill("only-for-this-test");
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await everythingIsThere();

    const openBanana = () =>
      page
        .locator("summary")
        .filter({ hasText: "Banana, raw" })
        .first()
        .click();
    await openBanana();
    await page.getByLabel("Amount of Banana, raw from breakfast").fill("2");
    await page
      .getByRole("button", { name: "Update Banana, raw from breakfast" })
      .click();
    await expect(day).toHaveText("1,956 calories left");

    await page.getByRole("link", { name: "Add food to lunch" }).click();
    const words = `banana ${size}`;
    await page.getByLabel("Search for a food").fill(words);
    await page.keyboard.press("Enter");
    const add = page.getByRole("button", { name: "Add Banana, raw" });
    await expect(add).toBeVisible();
    await nothingSticksOut();
    const before = await searches(words);
    expect(before).toBeGreaterThan(0);
    await add.click();
    await expect(day).toHaveText("1,833 calories left");
    expect(await searches(words)).toBe(before); // adding must not search again

    for (const meal of ["breakfast", "lunch"]) {
      const button = page.getByRole("button", {
        name: `Delete Banana, raw from ${meal}`,
      });
      if (!(await button.isVisible())) await openBanana();
      await button.click();
      await expect(button).toBeHidden();
      await expect(day).toBeFocused();
    }
    await expect(page.getByText("Nothing logged yet.")).toBeVisible();
    await expect(day).toHaveText("2,200 calories left");
    expect(errors).toEqual([]);
  });
