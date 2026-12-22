import { defineConfig } from "@playwright/test";

// Runs against a synthetic HTTPS site with an isolated Chromium context.
export default defineConfig({
	testDir: "./e2e/browser-sign-in",
	forbidOnly: !!process.env.CI,
	reporter: [["list"]],
	retries: 0,
	use: { browserName: "chromium", screenshot: "off", trace: "off", video: "off" },
});
