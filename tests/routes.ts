import { caseStudies } from "../src/content/content";

export const ROUTES = [
  "/",
  ...caseStudies.map((c) => `/work/${c.slug}`),
  "/this-page-does-not-exist",
];

/** Scroll through the page so every first-view reveal has played. */
export async function revealAll(page: import("@playwright/test").Page) {
  // let hydration attach the observers first
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    // two passes: under heavy load (4 workers on software GL) hydration can still be
    // attaching observers during the first one
    for (let pass = 0; pass < 2; pass++)
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
        // IntersectionObserver samples at rendering frames: make sure this position was rendered
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise((r) => setTimeout(r, 120));
      }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    await new Promise((r) => setTimeout(r, 1000));
  });
}
