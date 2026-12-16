import "server-only";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Optional files Vishnu will drop into /public later. Checked at build time, so
// adding a file and redeploying is enough: no code changes needed.
const publicDir = join(process.cwd(), "public");

export const CV_PATH = "/Vishnu_Bharadwaj_CV.pdf";
export const PHOTO_PATH = "/me.jpg";

export const hasCv = () => existsSync(join(publicDir, CV_PATH));
export const hasPhoto = () => existsSync(join(publicDir, PHOTO_PATH));

/** Screenshots in /public/img/{slug}/ for projects that don't have a hand-built gallery. */
export function projectScreenshots(slug: string): string[] {
  const dir = join(publicDir, "img", slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f))
    .sort()
    .map((f) => `/img/${slug}/${f}`);
}
