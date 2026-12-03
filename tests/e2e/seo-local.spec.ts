import { expect, test } from "@playwright/test";

test("root is the single canonical homepage", async ({ page, request }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: "Professional Aesthetic and Laser Clinic in Naga City and Daet",
    }),
  ).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(new URL(canonical!).pathname).toBe("/");

  const legacy = await request.get("/home", { maxRedirects: 0 });
  expect(legacy.status()).toBe(308);
  expect(legacy.headers().location).toBe("/");
});

test("metadata and structured data use the canonical business name", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Aesthetic Clinic in Naga City & Daet | Esclare Aesthetic Center");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    "Esclare Aesthetic Center",
  );

  await expect
    .poll(async () =>
      (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n"),
    )
    .toContain('"name":"Esclare Aesthetic Center"');

  const html = await (await request.get("/")).text();
  expect(html).not.toMatch(/Aesthetic\s*(?:&|and)\s*Wellness Clinic/i);

  await page.goto("/skin-education/diode-laser-hair-removal-guide");
  await expect(page).toHaveTitle(
    "4D Diode Laser Hair Removal Guide | Sessions & Aftercare | Esclare Aesthetic Center",
  );

  await page.goto("/branches/naga");
  await expect(page).toHaveTitle("Esclare Aesthetic Center – Naga City");
});

test("sitemap includes the root and excludes the legacy homepage", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const sitemap = await response.text();

  expect(sitemap).toMatch(/<loc>[^<]+\/<\/loc>/);
  expect(sitemap).not.toContain("/home</loc>");
  expect(sitemap).not.toContain("/dashboard</loc>");
  expect(sitemap).not.toContain("/patients</loc>");
});

test("analytics stays off before consent and initializes once after acceptance", async ({
  page,
  request,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(
    page.locator('script[src*="googletagmanager.com/gtag/js?id=G-RS34GQW8W6"]'),
  ).toHaveCount(0);
  await expect(page.locator("script#meta-pixel")).toHaveCount(0);
  const html = await (await request.get("/")).text();
  expect(html).not.toContain("googletagmanager.com/gtag/js");
  expect(html).not.toContain("facebook.com/tr?id=");

  await page.getByRole("button", { name: "Accept all" }).click();
  await expect(
    page.locator('script[src*="googletagmanager.com/gtag/js?id=G-RS34GQW8W6"]'),
  ).toHaveCount(1);
  await expect(page.locator("script#meta-pixel")).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const analyticsWindow = window as Window & {
          dataLayer?: ArrayLike<unknown>[];
          gtag?: (...args: unknown[]) => void;
        };
        const configEvents = Array.from(analyticsWindow.dataLayer ?? []).filter(
          (entry) => entry?.[0] === "config" && entry?.[1] === "G-RS34GQW8W6",
        );
        return { hasGtag: typeof analyticsWindow.gtag === "function", config: configEvents.length };
      }),
    )
    .toEqual({ hasGtag: true, config: 1 });
});

test("booking analytics excludes entered personal information", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "esclare-privacy-consent-v1",
      JSON.stringify({
        version: 1,
        analytics: true,
        marketing: false,
        updatedAt: new Date().toISOString(),
      }),
    );
  });
  await page.goto("/appointment-request");
  await expect.poll(() => page.evaluate(() => typeof Reflect.get(window, "gtag"))).toBe("function");
  await page.getByLabel("Full name").fill("Reagan Test");
  await page.locator("main").getByLabel("Treatment").selectOption({ index: 1 });

  const serialized = await page.evaluate(() => {
    const analyticsWindow = window as Window & {
      dataLayer?: ArrayLike<unknown>[];
    };
    const allowedEvents = new Set(["booking_form_started", "treatment_selected"]);
    const publicEvents = (analyticsWindow.dataLayer ?? [])
      .filter((entry) => entry?.[0] === "event" && allowedEvents.has(String(entry[1])))
      .map((entry) => ({ event: entry[1], parameters: entry[2] }));
    return JSON.stringify(publicEvents);
  });
  expect(serialized).toContain("booking_form_started");
  expect(serialized).toContain("treatment_selected");
  expect(serialized).not.toContain("Reagan Test");
});

test("branches page has one local-search heading", async ({ page }) => {
  await page.goto("/branches");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Visit ESCLARE in Naga City or Daet" }),
  ).toBeVisible();
});

test("visible hours and clinic schema agree across branch and visit pages", async ({ page }) => {
  for (const path of [
    "/",
    "/branches",
    "/contact",
    "/treatments",
    "/diode-laser",
    "/treatments/pico-glow-face",
  ]) {
    await page.goto(path);
    for (const hours of ["Monday-Sunday, 10:00 AM-7:00 PM", "Tuesday-Sunday, 9:30 AM-6:00 PM"]) {
      await expect(page.getByText(hours, { exact: false }).first()).toBeVisible();
    }
  }
  for (const branch of ["naga", "daet"]) {
    await page.goto(`/branches/${branch}`);
    const hours =
      branch === "naga" ? "Monday-Sunday, 10:00 AM-7:00 PM" : "Tuesday-Sunday, 9:30 AM-6:00 PM";
    await expect(page.locator("main").getByText(hours, { exact: false })).toBeVisible();
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const clinic = scripts
      .flatMap((script) => JSON.parse(script)["@graph"] ?? [])
      .find((node) => node["@id"]?.endsWith(`/branches/${branch}#clinic`));
    const days = clinic.openingHoursSpecification.flatMap(
      (spec: { dayOfWeek: string[] }) => spec.dayOfWeek,
    );
    expect(days.includes("Monday")).toBe(branch === "naga");
    expect(days).toHaveLength(branch === "naga" ? 7 : 6);
  }
  await page.goto("/appointment-request");
  const label = page.locator("#selected-branch-hours");
  await expect(label).toContainText("Monday-Sunday, 10:00 AM-7:00 PM");
  await expect(label).toContainText("Last client at 6:30 PM");
  await page.locator('select[name="branchCode"]').selectOption("daet");
  await expect(label).toContainText("Tuesday-Sunday, 9:30 AM-6:00 PM");
  await expect(page.locator("#selected-branch-doctor")).toContainText("only by request");
});
