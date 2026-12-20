import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.ts';

// Pages are pre-rendered to static HTML, which search engines read best.
// Only the routes in src/pages/api run on the server (a Node process on Render).
export default defineConfig({
  site: site.url,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [sitemap({ filter: (page) => !page.includes('/api/') && !page.includes('/thanks') })],
  build: { assets: 'assets' },
});
