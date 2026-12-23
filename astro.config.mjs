import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://limenxi07.github.io',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
