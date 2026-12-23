import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

test.use({ viewport: { width: 375, height: 800 } });

for (const name of ["Add food", "Change food"])
  test(`going back with "${name}" open closes it`, async ({ page }) => {
    await page.goto("/");
    await addBanana(page, "Breakfast");
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/add/);
    // Only checks that it can be clicked.
    await page
      .getByRole("button", { name: "Search" })
      .click({ trial: true, timeout: 3000 });
    await page.goForward();
    await expect(page.locator("#day")).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

test("the top bar does not cover the day when a link jumps to it", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#day")).toBeVisible();
  // What Next does after a food is added, from the top of the page.
  const [bar, day] = await page.evaluate(() => {
    const day = document.querySelector("#day")!;
    document.documentElement.style.scrollBehavior = "auto";
    day.scrollIntoView();
    return [
      document.querySelector(".top")!.getBoundingClientRect().bottom,
      day.getBoundingClientRect().top,
    ];
  });
  expect(day).toBeGreaterThanOrEqual(bar);
});

test("whatever has keyboard focus can be seen", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-motion="wait"]').first()).toBeAttached();
  await page.evaluate(() => {
    const piece = document.querySelector('[data-motion="wait"] a')!;
    (piece as HTMLElement).focus({ preventScroll: true });
  });
  const seen = await page.evaluate(
    () =>
      getComputedStyle(document.activeElement!.closest("[data-motion]")!)
        .opacity,
  );
  expect(seen).toBe("1");
});

test("picking a food keeps your place on the keyboard", async ({ page }) => {
  await page.goto("/");
  const change = page.getByRole("button", { name: "Change food" });
  await change.click();
  await page.getByRole("button", { name: "Pizza" }).click();
  await expect(page.getByRole("img", { name: /^A pizza/ })).toBeVisible();
  await expect(change).toBeFocused();
});

test("'Saved' goes away once a goal changes again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("slider", { name: "Calories a day" }).fill("2200");
  await page.getByRole("button", { name: "Save goals" }).click();
  const saved = page.getByText("Saved, from this week on.");
  await expect(saved).toBeVisible();
  await page.getByRole("slider", { name: "Calories a day" }).fill("2400");
  await expect(saved).toBeHidden();
});

test("a corrected weight shows at once, even while looking at an older day", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const save = async (pounds: string) => {
    await page.getByLabel("Today's weight (pounds)").fill(pounds);
    await page.getByRole("button", { name: "Save", exact: true }).click();
  };
  const shown = (pounds: string) =>
    expect(page.locator("b", { hasText: `${pounds} lb` })).toBeVisible();

  const now = Date.now();
  await page.clock.setFixedTime(now - 86_400_000);
  await page.goto("/");
  await save("180");
  await shown("180");
  await page.clock.setFixedTime(now);
  await page.goto("/");
  await save("178");
  await shown("178");
  await page.getByLabel("Choose a day").fill("0");
  await shown("180");
  await save("179");
  await shown("179");
});

test("on a phone the whole top bar scrolls away, and meal icons stay small", async ({
  page,
}) => {
  await page.goto("/");
  const icons = page.locator(".meal > svg");
  await expect(icons).toHaveCount(4);
  for (const icon of await icons.all()) {
    // A size of its own, because Safari stretches a drawing without one.
    const size = await icon.evaluate((svg) => {
      svg.parentElement!.style.display = "block";
      const { width, height } = svg.getBoundingClientRect();
      svg.parentElement!.style.display = "";
      return [width, height];
    });
    expect(size).toEqual([64, 64]);
  }
  await expect(page.locator(".styles")).toBeInViewport();
  await page.evaluate(() => scrollTo({ top: 900, behavior: "instant" }));
  await expect(page.locator(".styles")).not.toBeInViewport();
});

test("the 84 days are small squares that fit the page", async ({ page }) => {
  await page.goto("/");
  await addBanana(page, "Lunch");
  const days = page.locator(".days > *");
  await expect(days).toHaveCount(84);
  // A shape far too big, which is what Safari makes of one without a size.
  await page.addStyleTag({
    content: '.days i::before { content: ""; display: block; width: 300px }',
  });
  const sizes = await days.evaluateAll((all) =>
    all.map((day) => {
      const { width, height, right } = day.getBoundingClientRect();
      return {
        square: Math.abs(width - height) < 1,
        fits: right <= innerWidth,
      };
    }),
  );
  expect(sizes.filter(({ square, fits }) => !square || !fits)).toEqual([]);
});

test("a phone's front page says each thing once", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#day")).toHaveText("2,000 calories left");
  await expect(page.getByText("left of 2,000")).toBeHidden();
  await expect(page.locator(".front-head > p")).toBeHidden();
  await page.getByRole("button", { name: "Change food" }).click();
  await expect(
    page.getByRole("dialog").getByText(/^Protein stacks up as patties/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByText("left of 2,000")).toBeVisible();
});

for (const width of [320, 390])
  test(`everything on a ${width} wide phone fits and is easy to tap`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/");
    await addBanana(page, "Lunch");
    // Add food and Change food line up under each other, on one line each.
    const [add, change] = await Promise.all(
      ["Add food", "Change food"].map((name) =>
        page.getByRole("button", { name, exact: true }).boundingBox(),
      ),
    );
    expect(change!.x).toBeCloseTo(add!.x, 0);
    expect(change!.width).toBeCloseTo(add!.width, 0);
    expect(change!.height).toBeLessThan(50);
    for (const url of [
      page.url(),
      "/add?meal=lunch&q=banana&date=2026-12-01",
      "/signup",
      "/login",
      "/privacy",
      "/forgot-password",
      "/reset-password?token=x",
    ]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const problems = await page.evaluate(() =>
        [...document.querySelectorAll("a, button, input, select, summary")]
          .filter((e) => e.checkVisibility() && e.clientWidth > 1)
          .filter((e) => {
            const { width, height, left, right } = e.getBoundingClientRect();
            const tiny = Math.min(width, height) < 43.5;
            // Phones zoom in on fields with smaller text
            const zooms =
              e.matches("input, select") &&
              parseFloat(getComputedStyle(e).fontSize) < 16;
            return tiny || zooms || left < 0 || right > innerWidth;
          })
          .map((e) => e.outerHTML.slice(0, 120)),
      );
      expect(problems).toEqual([]);
    }
  });
