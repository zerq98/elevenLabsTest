// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  // ponytail: workaround — @astrojs/react 7.1.9 doesn't get react-dom/client pre-bundled in dev
  // ("does not provide an export named 'createRoot'"); drop once fixed upstream.
  vite: { optimizeDeps: { include: ['react-dom/client'] } },
});
