import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4178";
export default defineConfig({
  testDir: "./checks",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: devices["iPhone 14"] },
  ],
  webServer: {
    command: "npm run preview -- --port 4178 --strictPort --host 127.0.0.1",
    url: baseURL,
  },
});
