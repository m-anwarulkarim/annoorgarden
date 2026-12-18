import tailwindcss from '@tailwindcss/vite';
import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import adapterNode from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const isNodeBuild = process.env.BUILD_TARGET === 'node';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			paths: {
				relative: false
			},
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: isNodeBuild ? adapterNode({ out: 'build' }) : adapterCloudflare()
		})
	],
	resolve: isNodeBuild
		? {
				alias: {
					'cloudflare:workers': resolve('src/lib/server/cloudflare-workers-node-shim.ts'),
					wrangler: resolve('src/lib/server/cloudflare-workers-node-shim.ts')
				}
			}
		: undefined,
	ssr: {
		noExternal: ['svelte-sonner']
	},
	build: {
		cssMinify: 'esbuild'
	}
});
