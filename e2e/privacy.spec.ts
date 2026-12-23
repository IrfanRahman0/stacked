import { expect, test } from "@playwright/test";
import { addBanana } from "./helpers";

test("a person can delete everything they saved, after being asked", async ({
  page,
}) => {
  const answer = await page.goto("/");
  expect(answer!.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await addBanana(page, "Lunch");
  await expect(page.getByText("Nothing logged yet.")).toBeHidden();

  await page.getByRole("link", { name: "Privacy" }).click();
  const remove = page.getByRole("button", {
    name: "Delete everything I saved",
  });
  await remove.click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await remove.click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByText("Nothing logged yet.")).toBeVisible();

  // The same browser can start again.
  await addBanana(page, "Lunch");
  await expect(page.getByText("Nothing logged yet.")).toBeHidden();
});
