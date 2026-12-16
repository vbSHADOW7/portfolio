import { expect, test, type Page } from "@playwright/test";
import { caseStudies } from "../src/content/content";

// Hero solar-system behaviour (spec §5). The stage is the element with data-variant.
const stage = (page: Page) => page.locator("[data-variant]");
const moons = (page: Page) => page.getByRole("list", { name: "Projects" }).getByRole("link");

const skipIntro = (page: Page) =>
  page.addInitScript(() => sessionStorage.setItem("vb-hero-intro", "1"));
const centre = (b: { x: number; y: number; width: number; height: number } | null) => {
  if (!b) throw new Error("no box");
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("live scene loads after idle and plays the intro once per session", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#top canvas")).toHaveCount(1, { timeout: 20_000 });
    await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    expect(await stage(page).getAttribute("data-intro")).toBe("");
    await page.reload();
    await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    expect(await stage(page).getAttribute("data-intro")).toBeNull();
  });

  test("hovering a moon pauses the orbits and opens its card beside it", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    const link = moons(page).first();

    // headless software GL renders at a few fps, so poll rather than sample a fixed window
    const a = centre(await link.boundingBox());
    await expect
      .poll(
        async () => {
          const b = centre(await link.boundingBox());
          return Math.hypot(a.x - b.x, a.y - b.y);
        },
        { message: "moons orbit when idle", timeout: 10_000 },
      )
      .toBeGreaterThan(0.5);

    // the moon never stops moving until hovered, so move the mouse to it directly
    const at = centre(await link.boundingBox());
    await page.mouse.move(at.x, at.y);
    await expect(page.locator("[data-open]")).toHaveCount(1);
    await expect(stage(page)).toHaveAttribute("data-selected", "");
    await page.waitForTimeout(1500); // time scale eases to zero
    const c = centre(await link.boundingBox());
    await page.waitForTimeout(1500);
    const d = centre(await link.boundingBox());
    expect(Math.hypot(c.x - d.x, c.y - d.y), "orbits paused on hover").toBeLessThan(0.75);

    // the card sits beside the moon, inside the viewport, without covering it
    const cardBox = await page.locator("[data-open]").boundingBox();
    expect(cardBox).not.toBeNull();
    const cb = cardBox!;
    expect(cb.x).toBeGreaterThanOrEqual(0);
    expect(cb.y).toBeGreaterThanOrEqual(0);
    expect(cb.x + cb.width).toBeLessThanOrEqual(1440);
    expect(cb.y + cb.height).toBeLessThanOrEqual(900);
    const inside = d.x > cb.x && d.x < cb.x + cb.width && d.y > cb.y && d.y < cb.y + cb.height;
    expect(inside, "card must not cover its moon").toBe(false);
    await expect(page.locator("[data-open]")).toContainText(caseStudies[0].title);

    // leaving closes it
    await page.mouse.move(10, 890);
    await expect(page.locator("[data-open]")).toHaveCount(0);
  });

  test("keyboard: tab reaches every moon, focus opens the card, Escape closes, Enter opens", async ({
    page,
  }) => {
    await skipIntro(page);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    const labels: string[] = [];
    for (let i = 0; i < 40 && labels.length < caseStudies.length; i++) {
      await page.keyboard.press("Tab");
      const label = await page.evaluate(
        () => document.activeElement?.getAttribute("aria-label") ?? "",
      );
      if (label.startsWith("Open ")) {
        labels.push(label);
        await expect(page.locator("[data-open]")).toHaveCount(1);
      }
    }
    expect(labels).toHaveLength(caseStudies.length);
    for (const cs of caseStudies) expect(labels.some((l) => l.includes(cs.title))).toBe(true);

    await page.keyboard.press("Escape");
    await expect(page.locator("[data-open]")).toHaveCount(0);

    await page.keyboard.press("Enter");
    await page.waitForURL(/\/work\//);
  });

  test("no moon is inert while one is selected (keyboard users can reach all of them)", async ({
    page,
  }) => {
    await skipIntro(page);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    await moons(page).first().focus();
    await page.waitForTimeout(500);
    const inert = await moons(page).evaluateAll(
      (els) => els.filter((e) => (e as HTMLElement).inert).length,
    );
    expect(inert).toBe(0);
  });
});

test.describe("touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("first tap opens the card, second tap opens the case study", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    // phones keep the poster until the first interaction
    await page.waitForTimeout(1500);
    await expect(page.locator("#top canvas")).toHaveCount(0);
    const link = moons(page).nth(1);
    const y0 = await page.evaluate(() => window.scrollY);
    await link.scrollIntoViewIfNeeded();
    // scrolling counts as the first interaction and starts the live scene: let it take over first
    if ((await page.evaluate(() => window.scrollY)) !== y0) {
      await expect(stage(page)).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    }
    // a live moon never stops moving, so tap where it is now rather than wait for it to be still
    const at = centre(await link.boundingBox());
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator("[data-open]")).toHaveCount(1);
    expect(new URL(page.url()).pathname).toBe("/");
    await expect(page.locator("[data-open]")).toContainText(caseStudies[1].title);
    // the card stays within the screen
    const cb = (await page.locator("[data-open]").boundingBox())!;
    expect(cb.x).toBeGreaterThanOrEqual(0);
    expect(cb.x + cb.width).toBeLessThanOrEqual(390);
    // the orbits ease to a stop while a card is open; tap where the moon is now
    await page.waitForTimeout(1500);
    const at2 = centre(await link.boundingBox());
    await page.touchscreen.tap(at2.x, at2.y);
    await page.waitForURL(`**/work/${caseStudies[1].slug}`);
  });
});

test.describe("poster fallback", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  async function expectPoster(page: Page) {
    await page.goto("/");
    await page.waitForTimeout(3500);
    await expect(page.locator("#top canvas")).toHaveCount(0);
    const img = page.locator("[data-variant] picture img");
    await expect(img).toBeVisible();
    expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(
      true,
    );
    await expect(moons(page)).toHaveCount(caseStudies.length);
    for (const l of await moons(page).all()) await expect(l).toBeVisible();
    await moons(page).nth(2).click();
    await page.waitForURL(`**/work/${caseStudies[2].slug}`);
  }

  test("reduced motion shows the poster with working moon links", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expectPoster(page);
  });

  test("no WebGL shows the poster with working moon links", async ({ page }) => {
    await page.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype as unknown as {
        getContext: (...a: unknown[]) => unknown;
      };
      const orig = proto.getContext;
      proto.getContext = function (this: HTMLCanvasElement, type: unknown, ...rest: unknown[]) {
        if (String(type).includes("webgl")) return null;
        return orig.call(this, type, ...rest);
      };
    });
    await expectPoster(page);
  });
});
