import { expect, test } from "@playwright/test";

test("a phone can put Stacked on its home screen", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const link = page.locator('link[rel="manifest"]');
  const manifest = await (
    await request.get((await link.getAttribute("href"))!)
  ).json();
  expect(manifest).toMatchObject({
    name: "Stacked",
    display: "standalone",
    start_url: "/",
  });
  const apple = page.locator('link[rel="apple-touch-icon"]');
  await expect(apple).toHaveAttribute("href", /icon-192\.png/);

  // Some browsers ask for this one without being told to.
  manifest.icons.push({ src: "/favicon.ico", sizes: "192x192" });
  for (const { src, sizes } of manifest.icons) {
    const real = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, src);
    expect(real).toBe(sizes);
  }
});
