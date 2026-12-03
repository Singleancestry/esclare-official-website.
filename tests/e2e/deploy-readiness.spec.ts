import { expect, test } from "@playwright/test";

const baseURL =
  process.env.VALIDATION_BASE_URL ?? process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const websiteOnlyValidation =
  process.env.PUBLIC_WEBSITE_ONLY === "true" || Boolean(process.env.VALIDATION_BASE_URL);
const pages = [
  "/",
  "/treatments",
  "/appointment-request",
  ...(websiteOnlyValidation ? [] : ["/login"]),
];
const viewports = [
  { name: "android", width: 360, height: 800 },
  { name: "iphone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "desktop", width: 1920, height: 1080 },
];

for (const viewport of viewports) {
  test(`deploy pages fit ${viewport.name} viewport`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const path of pages) {
      await page.goto(`${baseURL}${path}`);
      await expect(page.locator("main, #main-content").first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.screenshot({
        path: `test-results/deploy-readiness/${viewport.name}-${path.slice(1).replaceAll("/", "-")}.png`,
        fullPage: false,
      });
    }
  });
}

test("mobile navigation remains keyboard and touch usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/`);
  const menu = page.getByRole("button", { name: "Open menu" });
  await expect(menu).toHaveCSS("width", "44px");
  await expect(menu).toHaveCSS("height", "44px");
  await menu.click();
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "Treatments", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});
