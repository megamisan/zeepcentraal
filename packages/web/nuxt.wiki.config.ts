import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

export function wikiConfig(base: ReturnType<typeof defineNuxtConfig>) {
	return defineNuxtConfig({
		...base,
		buildDir: '.nuxt-wiki',
		serverDir: 'wiki/server',
		hooks: {
			...base.hooks,
			'pages:extend': (pages) => {
				pages.splice(
					0,
					pages.length,
					...pages.filter(
						(page) => page.path === '/wiki' || page.path.startsWith('/wiki/'),
					),
				)
			},
			'app:resolve': (app) => {
				app.mainComponent = `${root}wiki/app.vue`
				app.layouts = {}
				app.middleware = []
				app.plugins = app.plugins.filter(
					(plugin) => !plugin.src.startsWith(`${root}app/plugins/`),
				)
			},
		},
		serverHandlers: [
			{
				route: '/api/modkist/releases',
				method: 'get',
				handler: `${root}server/api/modkist/releases.get.ts`,
			},
			{
				route: '/api/downloads/modkist/:channel/:format',
				method: 'get',
				handler: `${root}server/api/downloads/modkist/[channel]/[format].get.ts`,
			},
		],
		routeRules: {
			'/': { redirect: { to: '/wiki', statusCode: 302 } },
			'/**': { headers: { 'x-robots-tag': 'noindex, nofollow' } },
		},
		ogImage: { enabled: false },
		sitemap: { enabled: false },
		nitro: {
			...base.nitro,
			output: { dir: '.output-wiki' },
		},
	})
}
