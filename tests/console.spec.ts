import { expect, test } from "@playwright/test";
import { ROUTES, revealAll } from "./routes";

// No console errors or uncaught exceptions on any route (the 404 route's own 404 is expected).
for (const route of ROUTES) {
  test(`no console errors ${route}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !(route.includes("does-not-exist") && m.text().includes("404")))
        errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route);
    if (route === "/")
      await expect(page.locator("[data-variant]")).toHaveAttribute("data-ready", "", {
        timeout: 30_000,
      });
    await revealAll(page);
    expect(errors).toEqual([]);
  });
}
