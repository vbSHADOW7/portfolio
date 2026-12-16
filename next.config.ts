import type { NextConfig } from "next";

// The site is fully static. Cache Components is left off on purpose: it keeps
// visited routes mounted in hidden <Activity> trees, which would keep the WebGL
// hero alive in the background instead of disposing it on navigation.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
