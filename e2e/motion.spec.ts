import { expect, type Page, test } from "@playwright/test";
import { addBanana } from "./helpers";

type Started = { name: string; text: string };
declare global {
  interface Window {
    started: Started[];
  }
}

test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    window.started = [];
    addEventListener("animationstart", ({ animationName, target }) =>
      window.started.push({
        name: animationName,
        text: (target as Element).textContent ?? "",
      }),
    );
  }),
);

const plays = (page: Page, text: string) =>
  page.evaluate(
    (text) =>
      window.started.filter((s) => s.name === "lift" && s.text === text).length,
    text,
  );

/** Scrolls like a person does, so nothing is jumped over. */
async function scrollTo(page: Page, where: "top" | "bottom") {
  await page.evaluate(async (where) => {
    const end = where === "top" ? 0 : document.body.scrollHeight - innerHeight;
    const step = where === "top" ? -200 : 200;
    for (let y = scrollY; (end - y) * step > 0; y += step) {
      window.scrollTo({ top: y + step, behavior: "instant" });
      await new Promise((done) => setTimeout(done, 40));
    }
  }, where);
}

async function open(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Weight" })).toBeAttached();
}

test("headings play again on every visit, from above and from below", async ({
  page,
}) => {
  await open(page);
  for (const [times, where] of [
    [1, "bottom"],
    [2, "top"],
    [3, "bottom"],
  ] as const) {
    await scrollTo(page, where);
    await expect.poll(() => plays(page, "Goals")).toBe(times);
  }
});

test("nothing restarts while the page is still, and nothing stays hidden", async ({
  page,
}) => {
  await open(page);
  for (const part of [0, 0.25, 0.5, 0.75, 1]) {
    await page.evaluate(
      (part) =>
        window.scrollTo({
          top: part * (document.body.scrollHeight - innerHeight),
          behavior: "instant",
        }),
      part,
    );
    await page.waitForTimeout(1700);
    const before = await page.evaluate(() => window.started.length);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.started.length)).toBe(before);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('[data-motion="wait"]')]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.top < innerHeight * 0.8 && box.bottom > 0),
    );
    expect(hidden).toEqual([]);
  }
});

const moving = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) =>
          (a.effect as KeyframeEffect).target?.matches(".layer, .stack"),
        ).length,
  );

test("a new food drops in, and the picture builds again on return", async ({
  page,
}) => {
  await open(page);
  await addBanana(page, "Breakfast");
  await expect.poll(() => moving(page)).toBeGreaterThan(0);
  await expect.poll(() => moving(page)).toBe(0);
  await scrollTo(page, "bottom");
  await scrollTo(page, "top");
  await expect.poll(() => moving(page)).toBeGreaterThan(0);
  await expect.poll(() => moving(page)).toBe(0);
});

test("with reduced motion nothing moves and everything shows", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await addBanana(page, "Breakfast");
  await scrollTo(page, "bottom");
  expect(await page.evaluate(() => window.started)).toEqual([]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator('[data-motion="wait"]')).toHaveCount(0);
});

for (const width of [390, 1280])
  test(`at ${width} wide each color gets a long stretch of its own`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 780 });
    await open(page);
    await addBanana(page, "Breakfast");
    await expect(page.getByText("Month by month")).toBeAttached();
    const stretches = await page.evaluate(() => {
      const found: { colors: string; tall: number }[] = [];
      for (const section of document.querySelectorAll<HTMLElement>(
        "main [data-colors]",
      )) {
        const colors = section.dataset.colors!;
        if (found.at(-1)?.colors !== colors) found.push({ colors, tall: 0 });
        found.at(-1)!.tall += section.offsetHeight;
      }
      return found;
    });
    expect(stretches.map(({ colors }) => colors)).toEqual([
      "front",
      "share",
      "week",
      "weight",
    ]);
    for (const { colors, tall } of stretches)
      expect(tall, colors).toBeGreaterThan(1000);
  });

test("every color fades into the next, lines and buttons too", async ({
  page,
}) => {
  await open(page);
  const steps = await page.evaluate(async () => {
    const seen = {
      "--page": new Set(),
      "--ink": new Set(),
      "--fill": new Set(),
    };
    document
      .querySelector('[data-colors="week"]')!
      .scrollIntoView({ behavior: "instant" });
    for (const end = performance.now() + 1500; performance.now() < end;) {
      await new Promise(requestAnimationFrame);
      const now = getComputedStyle(document.querySelector("main")!);
      for (const [name, values] of Object.entries(seen))
        values.add(now.getPropertyValue(name));
    }
    return Object.values(seen).map(({ size }) => size);
  });
  for (const size of steps) expect(size).toBeGreaterThan(8);
});
