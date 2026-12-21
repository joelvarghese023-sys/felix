import { expect, test } from "@playwright/test";

test.describe("musicbyfelix Public, Auth & Security E2E", () => {
  test("homepage renders brand identity, theme toggle persists, and zero horizontal overflow", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.locator("header")).toContainText("musicbyfelix");
    await expect(page.locator("h1")).toContainText(/Music\. Crafted with emotion\./i);
    await expect(page.getByText(/MUSIC PRODUCER · MUSIC PROGRAMMER · PIANIST/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Production Services/i })).toBeVisible();

    // Verify dark mode default
    const htmlClass = await page.locator("html").getAttribute("class");
    expect(htmlClass).toContain("dark");

    // Toggle to light mode and verify persistence across reload
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await page.reload();
    const afterReloadClass = await page.locator("html").getAttribute("class");
    expect(afterReloadClass || "").not.toContain("dark");

    // Verify zero horizontal overflow on current viewport
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("public navigation across all major pages works cleanly", async ({ page }) => {
    const routes = [
      { path: "/music", heading: /Music Catalogue/i },
      { path: "/releases", heading: /Albums & Releases/i },
      { path: "/playlists", heading: /Studio Playlists/i },
      { path: "/credits", heading: /Production Credits/i },
      { path: "/studio", heading: /Studio & Services/i },
      { path: "/about", heading: /musicbyfelix/i },
      { path: "/contact", heading: /Let’s Create Together/i },
      { path: "/login", heading: /Sign In/i },
      { path: "/register", heading: /Create Account/i },
      { path: "/reset-password", heading: /Reset Password/i },
      { path: "/privacy", heading: /Privacy Policy/i },
      { path: "/terms", heading: /Terms of Use/i },
      { path: "/copyright", heading: /Copyright Notice/i },
    ];

    for (const r of routes) {
      const res = await page.goto(r.path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText(r.heading);
    }
  });

  test("unauthenticated access to /admin and /account is blocked server-side", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/account");
    await expect(page).toHaveURL(/\/login/);
  });

  test("booking enquiry form validates required inputs cleanly", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: /Submit Booking Enquiry/i }).click();
    await expect(page.getByText(/Please enter your full name/i)).toBeVisible();
    await expect(page.getByText(/Please enter a valid email address/i)).toBeVisible();
  });

  test("music catalogue search, filter controls, and view toggle work cleanly", async ({
    page,
  }) => {
    await page.goto("/music");
    await expect(page.getByLabel("Search music catalogue")).toBeVisible();
    await expect(page.getByText(/Ee Angadi Kavalayil/i)).toBeVisible();
    await page.getByLabel("Search music catalogue").fill("nocturne");
    await page.getByRole("button", { name: "List view" }).click();
    await page.getByRole("button", { name: "Grid view" }).click();

    await page.goto("/about");
    await expect(page.getByText(/From Piano to Production/i)).toBeVisible();
    await expect(page.getByText(/Emotion Over Everything/i)).toBeVisible();
    await expect(page.getByText(/Mumbai Music Institute/i).first()).toBeVisible();

    await page.goto("/studio");
    await expect(page.getByText(/Logic Pro 12/i).first()).toBeVisible();
    await expect(page.getByText(/MacBook Pro M4 Pro/i)).toBeVisible();
  });

  test("SEO sitemap, robots.txt, health API, and PWA manifest respond validly", async ({
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const healthJson = await health.json();
    expect(healthJson.status).toBe("ok");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsTxt = await robots.text();
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Disallow: /account");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapXml = await sitemap.text();
    expect(sitemapXml).toContain("<urlset");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const manifestJson = await manifest.json();
    expect(manifestJson.short_name).toBe("musicbyfelix");
  });
});
