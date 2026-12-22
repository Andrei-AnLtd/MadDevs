import { defineConfig, devices } from '@playwright/test'


const PORT = 4173


// Tests run against the production build: the mock API must work there too
export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		locale: 'ru-RU',
		timezoneId: 'Asia/Tokyo',
		trace: 'retain-on-failure'
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }
	],
	webServer: {
		command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
		port: PORT,
		reuseExistingServer: false
	}
})