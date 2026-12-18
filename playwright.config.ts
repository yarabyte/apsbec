import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3310",
    ...devices["iPhone 12"],
    browserName: "chromium",
    serviceWorkers: "block",
    locale: "fr-FR",
  },
  webServer: {
    command:
      "rm -rf public .next/static && mkdir -p .next && cp -R ../../public ./public && cp -R ../static ./.next/static && node --env-file=../../.env server.js",
    cwd: ".next/standalone",
    url: "http://127.0.0.1:3310/connexion",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      PORT: "3310",
      HOSTNAME: "127.0.0.1",
      APSBEC_DATE_REF: "2027-03-05",
    },
  },
});
