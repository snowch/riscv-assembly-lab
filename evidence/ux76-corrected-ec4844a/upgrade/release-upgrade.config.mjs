import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "release-upgrade.spec.mjs",
  timeout: 300000,
  workers: 1,
  use: {
    headless: true,
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    viewport: { width: 768, height: 1024 },
  },
});
