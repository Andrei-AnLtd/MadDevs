import { defineConfig, devices } from '@playwright/test'


const PORT = 4173


// Tests run against the production build: the mock API must work there too
export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	// A CI machine is slow and shared. A test that passes only the second time is reported as flaky
	retries: process.env.CI ? 1 : 0,
	reporter: 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		locale: 'ru-RU',
		// The same as the default office zone; local-time.spec.ts covers the others
		timezoneId: 'Asia/Bishkek',
		trace: 'retain-on-failure'
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		// The narrowest supported screen: every scenario must be possible there too
		{ name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } }
	],
	webServer: {
		command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
		port: PORT,
		reuseExistingServer: false
	}
})