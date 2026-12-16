/**
 * Renders the hero poster stills from the live WebGL scene.
 *
 *   npm run build && npm run poster
 *
 * Starts `next start`, loads /?poster=wide and /?poster=tall at the exact
 * reference frame sizes from system.ts, waits for the scene to settle, reads the
 * canvas pixels and writes:
 *   public/hero-poster.{avif,webp}        (1600×1000)
 *   public/hero-poster-tall.{avif,webp}   (1000×1000)
 *   src/components/hero/posterLayout.json (moon positions for the DOM buttons)
 */
import { spawn, spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { FRAMES, type Variant } from "../src/components/hero/system";

const PORT = 3123;
const root = process.cwd();

async function waitForServer(url: string) {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server did not start");
}

async function main() {
  const server = spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "start", "-p", String(PORT)],
    {
      cwd: root,
      stdio: "ignore",
      shell: process.platform === "win32",
    },
  );
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    const browser = await chromium.launch({
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    });
    const layout: Record<string, unknown> = {};
    for (const v of ["wide", "tall"] as Variant[]) {
      const f = FRAMES[v];
      const page = await browser.newPage({
        viewport: { width: f.w, height: f.h },
        deviceScaleFactor: 1,
      });
      page.on("console", (m) => m.type() === "error" && console.error("[page]", m.text()));
      page.on("pageerror", (e) => console.error("[pageerror]", e.message));
      await page.goto(`http://localhost:${PORT}/?poster=${v}`, { waitUntil: "load" });
      await page.waitForFunction(
        () => (window as unknown as { __heroPoster?: unknown }).__heroPoster,
        null,
        { timeout: 120_000 },
      );
      const data = await page.evaluate(() => {
        const canvas = document.querySelector("canvas") as HTMLCanvasElement;
        return {
          png: canvas.toDataURL("image/png"),
          poster: (
            window as unknown as {
              __heroPoster: { moons: unknown[]; width: number; height: number };
            }
          ).__heroPoster,
        };
      });
      if (data.poster.width !== f.w || data.poster.height !== f.h) {
        throw new Error(
          `${v}: canvas was ${data.poster.width}×${data.poster.height}, expected ${f.w}×${f.h}`,
        );
      }
      const png = Buffer.from(data.png.split(",")[1], "base64");
      const name = v === "wide" ? "hero-poster" : "hero-poster-tall";
      const img = sharp(png).resize(f.w, f.h);
      await img
        .clone()
        .avif({ quality: 52, effort: 8 })
        .toFile(join(root, "public", `${name}.avif`));
      await img
        .clone()
        .webp({ quality: 74, effort: 6 })
        .toFile(join(root, "public", `${name}.webp`));
      layout[v] = data.poster.moons;
      console.log(`${v}: wrote ${name}.avif/.webp`, data.poster.moons);
      await page.close();
    }
    await browser.close();
    await writeFile(
      join(root, "src/components/hero/posterLayout.json"),
      JSON.stringify(layout, null, 2) + "\n",
    );
    console.log("wrote posterLayout.json");
  } finally {
    // kill the whole tree (npx → next start) synchronously
    if (process.platform === "win32" && server.pid)
      spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"]);
    else server.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
