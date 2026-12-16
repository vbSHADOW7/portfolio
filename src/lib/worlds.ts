import type { World } from "@/content/content";

/** Which NASA map each project world wears. Files live in /public/textures. */
export const WORLD_MAP: Record<World, "moon" | "mars" | "europa" | "earth"> = {
  verdant: "moon",
  desert: "mars",
  ice: "europa",
  ocean: "earth",
  lava: "mars",
  rocky: "moon",
};

export const textureUrl = (name: string) => `/textures/${name}.webp`;
