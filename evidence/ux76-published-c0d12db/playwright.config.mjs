import { defineConfig } from "@playwright/test";
const baseURL = process.env.REFERENCE_BASE;
if (!baseURL || !baseURL.endsWith("/")) throw new Error("REFERENCE_BASE must end in /");
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 120000,
  workers: 2,
  use: {
    baseURL,
    headless: true,
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    storageState: {
      cookies: [],
      origins: [{
        origin: new URL(baseURL).origin,
        localStorage: [{ name: "riscv-assembly-lab:runner-intro:1", value: "1" }],
      }],
    },
    screenshot: "only-on-failure",
  },
  projects: [{ name: "desktop", use: { viewport: { width: 1440, height: 1000 } } }],
});
