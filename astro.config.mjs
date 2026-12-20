import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.ts';

// Static output: every page is pre-rendered HTML, which search engines read best.
// Server code lives in /functions and runs on Cloudflare Pages Functions.
export default defineConfig({
  site: site.url,
  output: 'static',
  integrations: [sitemap()],
  build: { assets: 'assets' },
});
