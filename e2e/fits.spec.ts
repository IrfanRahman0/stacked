import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

test("a food that still fits can be added from the front page", async ({
  page,
}) => {
  await page.goto("/");
  const day = page.locator("#day");
  await addBanana(page, "Breakfast");
  await expect(day).toHaveText("1,878 calories left");
  const amount = page.getByRole("spinbutton", {
    name: "Amount of Banana, raw",
    exact: true,
  });
  await page.getByLabel("Add to").selectOption("dinner");
  await amount.fill("2");
  await page.getByRole("button", { name: "Add Banana, raw" }).click();
  await expect(day).toHaveText("1,633 calories left");
  await expect(day).toBeFocused();
  await expect(day).toBeInViewport();
  await expect(amount).toHaveValue("1");
  await expect(page.getByRole("heading", { name: /^dinner/i })).toContainText(
    "244",
  );
  await amount.fill("13");
  await page.getByRole("button", { name: "Add Banana, raw" }).click();
  await expect(day).toHaveText("44 calories left");
  await expect(
    page.getByText("None of your usual foods fit in 44 calories."),
  ).toBeVisible();
});
