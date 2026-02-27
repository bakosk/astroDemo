// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';

export default defineConfig({
  output: 'server',
  adapter: netlify(),
  session: {
    driver: 'netlify-blobs',
    options: { name: 'sessions', deployScoped: false },
  },
});
