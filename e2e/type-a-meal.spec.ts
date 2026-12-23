import { expect, test } from "@playwright/test";

test("a typed meal is checked, changed and added in one go", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Add food to lunch" }).click();
  const search = page.getByLabel("Search for a food");
  await search.fill("2 bananas and 100 g banana and a zzz");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Nothing found for “zzz”.")).toBeVisible();
  const amounts = page.getByRole("spinbutton", { name: /^Amount of/ });
  await expect(amounts).toHaveCount(2);
  await expect(amounts.first()).toHaveValue("2");
  await expect(amounts.last()).toHaveValue("100");
  const wide = await page.evaluate(
    () =>
      [...document.querySelectorAll("select, input, button")].filter(
        (e) =>
          e.checkVisibility() && e.getBoundingClientRect().right > innerWidth,
      ).length,
  );
  expect(wide).toBe(0);
  await amounts.first().fill("1");
  await page.getByRole("button", { name: "Remove" }).last().click();
  await page.getByRole("button", { name: "Add 1 food" }).click();
  await expect(page.locator("#day")).toHaveText("1,878 calories left");
  await expect(page.locator("#day")).toBeFocused();
});
