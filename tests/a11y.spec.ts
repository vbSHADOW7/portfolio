import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ROUTES, revealAll } from "./routes";

// axe on every route, at phone and desktop widths, after every reveal has played.
for (const width of [390, 1440]) {
  for (const route of ROUTES) {
    test(`axe ${width} ${route}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" }); // settled state, poster hero
      await page.goto(route);
      await revealAll(page);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
        .analyze();
      const summary = results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
      );
      expect(summary).toEqual([]);
    });
  }
}

test("axe on the live hero with a card open", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => sessionStorage.setItem("vb-hero-intro", "1"));
  await page.goto("/");
  await expect(page.locator("[data-variant]")).toHaveAttribute("data-ready", "", {
    timeout: 30_000,
  });
  await page.getByRole("list", { name: "Projects" }).getByRole("link").first().focus();
  const results = await new AxeBuilder({ page })
    .include("#main > section:first-child, header")
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
  ).toEqual([]);
});
