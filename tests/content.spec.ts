import { expect, test } from "@playwright/test";
import {
  about,
  awards,
  caseStudies,
  education,
  experience,
  moreProjects,
  site,
} from "../src/content/content";

// Copy on the page must match content.ts word for word (quotes and spacing normalised).
const norm = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

async function pageText(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  return norm(await page.locator("body").innerText());
}

test("home page copy matches content.ts", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const text = await pageText(page, "/?noscene");
  const want = [
    site.name,
    site.role,
    site.intro,
    site.status,
    site.email,
    ...caseStudies.flatMap((c) => [
      c.title,
      c.context,
      c.summary,
      ...c.stack,
      ...c.facts.flatMap((f) => [f.value, f.label]),
    ]),
    ...moreProjects.flatMap((p) => [
      p.title,
      p.context,
      p.summary,
      ...p.stack,
      ...p.links.map((l) => l.label),
    ]),
    experience.role,
    experience.company,
    experience.dates,
    ...experience.groups.flatMap((g) => [g.title, ...g.points]),
    ...about.paragraphs,
    ...about.offscreen,
    ...[...education, ...awards].flatMap((e) => [e.when, e.what, e.where, e.note]),
  ];
  const missing = want.filter((w) => !text.includes(norm(w)));
  expect(missing).toEqual([]);
});

for (const cs of caseStudies) {
  test(`case study copy matches content.ts: ${cs.slug}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const text = await pageText(page, `/work/${cs.slug}`);
    const want = [
      cs.title,
      cs.context,
      cs.summary,
      cs.role,
      cs.team,
      cs.timeline,
      ...cs.stack,
      ...cs.facts.flatMap((f) => [f.value, f.label]),
      ...cs.links.map((l) => l.label),
      ...cs.sections.flatMap((s) => [s.heading, ...(s.body ?? []), ...(s.points ?? [])]),
    ];
    const missing = want.filter((w) => !text.includes(norm(w)));
    expect(missing).toEqual([]);
  });
}

test("wording rules from the spec hold on every page", async ({ page }) => {
  const pages = ["/?noscene", ...caseStudies.map((c) => `/work/${c.slug}`)];
  for (const p of pages) {
    const text = await pageText(page, p);
    // Vishnu's engine is "Kalman-style predict-and-correct"; "Kalman filter" appears only
    // in the sentence crediting the colleague who later extended it.
    for (const m of text.matchAll(/Kalman filter/gi)) {
      expect(text.slice(Math.max(0, m.index! - 44), m.index!), p).toBe(
        "a colleague later extended it with a formal ",
      );
    }
    // "2nd place" only ever as "2nd place, Cost Event"
    for (const m of text.matchAll(/2nd place/g))
      expect(text.slice(m.index!, m.index! + 21)).toBe("2nd place, Cost Event");
  }
});
