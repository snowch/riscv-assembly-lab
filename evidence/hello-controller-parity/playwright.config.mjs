// Evidence-only runner. Point PARITY_SITE at an exact built candidate for migration verification.
import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
const root = resolve(process.env.PARITY_SITE ?? ".build/site");
export default defineConfig({
  testDir: ".",
  testMatch: "upgrade.spec.mjs",
  timeout: 120000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4275",
    headless: true,
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    viewport: { width: 768, height: 1024 },
  },
  webServer: {
    command: "python3 -m http.server 4275 --bind 127.0.0.1 --directory " + JSON.stringify(root),
    url: "http://127.0.0.1:4275",
    reuseExistingServer: false,
  },
});
