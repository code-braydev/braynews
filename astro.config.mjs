import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';

const { items } = JSON.parse(readFileSync('./src/data/news-snapshot.json', 'utf8'));
const published = new Map(items.map((item) => [item.slug, item.pubDate]));

export default defineConfig({
  output: 'server',
  adapter: vercel({
    webAnalytics: { enabled: true },
  }),
  site: 'https://news.braydev.xyz',
  integrations: [
    sitemap({
      filter: (page) => !/\/categoria\/(general|local)\/?$/.test(page),
      serialize(entry) {
        const date = published.get(entry.url.match(/\/noticia\/([^/]+)/)?.[1]);
        if (date) entry.lastmod = new Date(date).toISOString();
        return entry;
      },
    }),
  ],
  build: {
    inlineStylesheets: 'always'
  },
  vite: {
    plugins: [tailwindcss()],
  }
});