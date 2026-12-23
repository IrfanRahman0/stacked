import { expect, type Page, test } from "@playwright/test";
import { addBanana } from "./helpers";

const day = (page: Page) => page.locator("#day");
const addTo = async (page: Page, meal: string) => {
  await page.getByRole("link", { name: `Add food to ${meal}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `Add to ${meal}`,
  );
};

for (const [size, width] of [
  ["computer", 1280],
  ["phone", 375],
] as const)
  test(`a food of your own can be added, changed and kept (${size})`, async ({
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

    // Not in the database, so add it
    await addTo(page, "lunch");
    await page.getByLabel("Search for a food").fill("zzz");
    await page.keyboard.press("Enter");
    await expect(page.getByText("No foods found for “zzz”.")).toBeVisible();
    const own = page.locator("#own-foods");
    await own.getByText("Add your own food").click();
    await expect(own.getByLabel("Name")).toHaveValue("zzz");
    await own.getByLabel("Name").fill("Mom's rice");
    await own.getByLabel("Calories").fill("350");
    const sideways = await page.evaluate(() =>
      [...document.querySelectorAll("input, button, summary")]
        .filter((e) => e.getBoundingClientRect().right > innerWidth)
        .map((e) => e.outerHTML),
    );
    expect(sideways).toEqual([]);
    await own.getByRole("button", { name: "Save food" }).click();

    // Its name doesn't match the search, and it still shows
    const add = page.getByRole("button", { name: "Add Mom's rice" });
    await expect(add).toBeVisible();

    // A second one, this time without a search first
    await own.getByText("Add your own food").click();
    await own.locator("> details").getByLabel("Name").fill("Soup");
    await own.locator("> details").getByLabel("Calories").fill("90");
    await own.getByRole("button", { name: "Save food" }).click();
    await expect(page.getByRole("button", { name: "Add Soup" })).toBeVisible();

    await add.click();
    await expect(day(page)).toHaveText("1,650 calories left");

    // Changing it leaves the logged one alone
    await addTo(page, "lunch");
    await own.getByLabel("Edit Mom's rice").click();
    const edit = own.locator("li", { hasText: "Mom's rice" });
    await edit.getByLabel("Calories").fill("400");
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(edit.getByText("400 calories")).toBeVisible();
    await page.getByRole("link", { name: "Back to the day" }).click();
    await expect(day(page)).toHaveText("1,650 calories left");

    // A whole meal
    await addBanana(page, "Breakfast");
    await addBanana(page, "Breakfast");
    await page.getByLabel("Save as a meal: breakfast").click();
    await page.getByLabel("Name for this breakfast").fill("Usual");
    await page
      .getByRole("button", { name: "Save", exact: true })
      .first()
      .click();
    await expect(
      page.getByText("Saved. Find it under Add food."),
    ).toBeVisible();
    await page.getByRole("link", { name: "Next day" }).click();
    await expect(day(page)).toHaveText("2,000 calories left");
    await addTo(page, "breakfast");
    await page.getByRole("button", { name: "Add Usual" }).click();
    await expect(day(page)).toHaveText("1,756 calories left");

    // Signing up keeps them
    await page.locator(".top").getByRole("link", { name: "Sign up" }).click();
    await page.getByRole("textbox", { name: "Name" }).fill("Ada");
    await page
      .getByLabel("Email")
      .fill(`own-${size}-${Date.now()}@example.com`);
    await page.getByLabel("Password").fill("only-for-this-test");
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await addTo(page, "dinner");
    await expect(page.getByRole("button", { name: "Add Usual" })).toBeVisible();
    await own.getByLabel("Edit Mom's rice").click();
    await page.getByRole("button", { name: "Delete Mom's rice" }).click();
    await expect(
      own.getByRole("button", { name: "Add Mom's rice" }),
    ).toBeHidden();
    await expect(page.getByRole("button", { name: "Add Soup" })).toBeVisible();
    expect(errors).toEqual([]);
  });

test("the next meal starts fresh after adding a food or saving a meal", async ({
  page,
}) => {
  await page.goto("/");
  await addTo(page, "lunch");
  const own = page.locator("#own-foods");
  await own.getByText("Add your own food").click();
  await own.getByLabel("Name").fill("Soup");
  await own.getByLabel("Calories").fill("90");
  await own.getByRole("button", { name: "Save food" }).click();
  const amount = page.getByRole("spinbutton", { name: "Amount of Soup" });
  const add = page.getByRole("button", { name: "Add Soup" });
  await amount.fill("2");
  await add.click();
  await expect(day(page)).toHaveText("1,820 calories left");
  await addTo(page, "lunch");
  await expect(amount).toHaveValue("1");
  await add.click();
  await expect(day(page)).toHaveText("1,730 calories left");

  // "Saved" is about the foods that were there, not ones added later
  await page.getByLabel("Save as a meal: lunch").click();
  await page.getByLabel("Name for this lunch").fill("Usual");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  const saved = page.getByText("Saved. Find it under Add food.");
  await expect(saved).toBeVisible();
  await addTo(page, "lunch");
  await add.click();
  await expect(day(page)).toHaveText("1,640 calories left");
  await expect(saved).toBeHidden();
});
