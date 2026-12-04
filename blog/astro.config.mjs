// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL to your real domain before deploying (used for canonical URLs, sitemap, OG tags).
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  build: {
    // Inline small CSS so the first paint needs no extra request (good for Facebook in-app browser).
    inlineStylesheets: 'always',
  },
});
