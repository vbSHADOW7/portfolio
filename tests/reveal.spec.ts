import { expect, test } from "@playwright/test";
import { ROUTES, revealAll } from "./routes";

// Every scroll reveal must fire once its element has been on screen; a reveal
// that never fires leaves content invisible (clip-path or opacity 0).
for (const width of [390, 1440]) {
  for (const route of ROUTES) {
    test(`all reveals fire ${width} ${route}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route === "/" ? "/?noscene" : route);
      await revealAll(page);
      const stuck = await page.$$eval("[data-r]:not([data-in])", (els) =>
        els
          .filter((e) => (e as HTMLElement).offsetParent !== null) // ignore display:none (wide/tall twins)
          .map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`),
      );
      expect(stuck).toEqual([]);
    });
  }
}
