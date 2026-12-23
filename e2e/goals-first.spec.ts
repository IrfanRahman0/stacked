import { expect, test } from "@playwright/test";

// Someone who has never been here. The other tests start past this window.
test.use({ storageState: { cookies: [], origins: [] } });

const title = "Set your goals";

test("a first visit asks for goals, and saving them sets the whole page", async ({
  page,
}) => {
  await page.goto("/");
  const window = page.getByRole("dialog", { name: title });
  await expect(window).toBeVisible();
  await expect(window).toHaveCSS("outline-style", "none");
  await window.getByRole("slider", { name: "Calories a day" }).fill("2600");
  await window.getByRole("button", { name: "Save goals" }).click();
  await expect(page.locator("#day")).toHaveText("2,600 calories left");
  await expect(window).toBeHidden();
  // The Goals section further down has them too, not the starting ones.
  await expect(
    page.getByRole("slider", { name: "Calories a day" }),
  ).toHaveValue("2600");
  await page.reload();
  await expect(page.locator("#day")).toHaveText("2,600 calories left");
  await expect(window).toBeHidden();
});

for (const skip of ["button", "Escape"])
  test(`skipping with ${skip} keeps 2,000 and never asks again`, async ({
    page,
  }) => {
    await page.goto("/");
    const window = page.getByRole("dialog", { name: title });
    await expect(window).toBeVisible();
    if (skip === "button")
      await window.getByRole("button", { name: "Use 2,000 for now" }).click();
    else await page.keyboard.press("Escape");
    await expect(window).toBeHidden();
    await expect(page.locator("#day")).toHaveText("2,000 calories left");
    await page.reload();
    await expect(page.locator("#day")).toBeVisible();
    await expect(page.locator('[data-motion="wait"]').first()).toBeAttached();
    await expect(window).toBeHidden();
  });

test("someone with an account can go straight to log in", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); // the smallest phones
  await page.goto("/");
  await page
    .getByRole("dialog", { name: title })
    .getByRole("link", { name: "Log in" })
    .click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("dialog")).toBeHidden();
});
