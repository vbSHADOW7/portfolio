import { expect, test } from "@playwright/test";
import { ROUTES } from "./routes";

// Link crawl: every internal link resolves, every hash target exists, every
// external link opens in a new tab with rel=noopener, and metadata routes render.
test("internal links, anchors and external link attributes", async ({ page, request, baseURL }) => {
  test.setTimeout(180_000);
  const internal = new Set<string>();
  const problems: string[] = [];
  for (const route of ROUTES.filter((r) => !r.includes("does-not-exist"))) {
    await page.goto(route);
    const links = await page.$$eval("a[href]", (as) =>
      as.map((a) => ({
        href: (a as HTMLAnchorElement).href,
        raw: a.getAttribute("href") ?? "",
        target: a.getAttribute("target"),
        rel: a.getAttribute("rel") ?? "",
        text: (a.textContent ?? "").trim() || a.getAttribute("aria-label") || "",
      })),
    );
    for (const l of links) {
      const u = new URL(l.href);
      if (u.protocol === "mailto:") continue;
      if (u.origin === new URL(baseURL!).origin) {
        if (l.target === "_blank")
          problems.push(`${route}: internal link opens a new tab: ${l.raw}`);
        internal.add(u.pathname + (u.hash ? u.hash : ""));
      } else {
        if (l.target !== "_blank" || !/noopener/.test(l.rel))
          problems.push(`${route}: external link without target/rel: ${l.raw}`);
      }
      if (!l.text) problems.push(`${route}: link without text: ${l.raw}`);
    }
  }
  for (const path of internal) {
    const [p, hash] = path.split("#");
    const res = await request.get(p);
    if (res.status() !== 200) problems.push(`${path}: HTTP ${res.status()}`);
    if (hash) {
      await page.goto(p);
      if ((await page.locator(`[id="${hash}"]`).count()) !== 1)
        problems.push(`${path}: no #${hash}`);
    }
  }
  expect(problems).toEqual([]);
});

test("metadata routes render", async ({ request }) => {
  const checks: [string, RegExp][] = [
    ["/opengraph-image", /image\/png/],
    ["/twitter-image", /image\/png/],
    ["/work/leafaid/opengraph-image", /image\/png/],
    ["/work/selkie/twitter-image", /image\/png/],
    ["/apple-icon", /image\/png/],
    ["/icon.svg", /image\/svg/],
    ["/sitemap.xml", /xml/],
    ["/robots.txt", /text\/plain/],
  ];
  for (const [path, type] of checks) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toMatch(type);
  }
  const nf = await request.get("/this-page-does-not-exist");
  expect(nf.status()).toBe(404);
});
