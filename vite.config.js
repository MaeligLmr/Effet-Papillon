import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  base: './', // chemins relatifs : fonctionne sur https://user.github.io/<repo>/
  build: {
    assetsInlineLimit: 0, // SVG décor référencés par URL (masques CSS)
  },
});
