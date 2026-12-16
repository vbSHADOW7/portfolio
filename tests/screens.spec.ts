import { test } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { ROUTES } from "./routes";

mkdirSync("screens", { recursive: true });

// Visual-review screenshots (not compared). Stitched from viewport frames, not
// fullPage: fullPage resizes the viewport, which changes svh-based layout.
const WIDTHS = (process.env.SCREEN_WIDTHS ?? "390,1440").split(",").map(Number);

for (const width of WIDTHS) {
  for (const route of ROUTES) {
    test(`screenshot ${width} ${route}`, async ({ page }) => {
      test.setTimeout(300_000);
      const height = width < 600 ? 844 : 900;
      await page.setViewportSize({ width, height });
      await page.addInitScript(() => sessionStorage.setItem("vb-hero-intro", "1"));
      // poster mode keeps SwiftShader from starving the screenshots; the live scene has its own test
      await page.goto(route === "/" ? "/?noscene" : route);
      await page.waitForTimeout(route === "/" ? 3500 : 400);
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const frames: { input: Buffer; top: number; left: number }[] = [];
      for (let y = 0; y < total; y += height) {
        const top = Math.min(y, total - height);
        await page.evaluate(
          (t) => window.scrollTo({ top: t, behavior: "instant" as ScrollBehavior }),
          top,
        );
        await page.waitForTimeout(900);
        frames.push({ input: await page.screenshot(), top, left: 0 });
      }
      const name = route === "/" ? "home" : route.replaceAll("/", "_");
      await sharp({ create: { width, height: total, channels: 3, background: "#000" } })
        .composite(frames)
        .png()
        .toFile(`screens/${width}${name}.png`);
    });
  }
}
