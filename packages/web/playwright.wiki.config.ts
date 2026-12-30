import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
	testDir: 'tests/wiki-preview',
	webServer: {
		command: 'NITRO_HOST=127.0.0.1 NITRO_PORT=4192 bun run .output-wiki/server/index.mjs',
		url: 'http://127.0.0.1:4192/wiki',
		timeout: 30_000,
	},
	use: {
		baseURL: 'http://127.0.0.1:4192',
		...devices['Desktop Chrome'],
	},
})
