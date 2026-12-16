import { defineConfig } from "@playwright/test";

const PORT = 3200;
// BASE_URL=https://… npm test runs the suites against a deployment instead of a local build
const BASE_URL = process.env.BASE_URL;

export default defineConfig({
  testDir: "tests",
  timeout: 90_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    launchOptions: {
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
  webServer: BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
