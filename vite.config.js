import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/postcss'
import cascadeLayers from '@csstools/postcss-cascade-layers'
import oklabFunction from '@csstools/postcss-oklab-function'
import colorMixFunction from '@csstools/postcss-color-mix-function'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss(),
        cascadeLayers(),
        oklabFunction({ preserve: false }),
        colorMixFunction({ preserve: false }),
      ],
    },
  },
  build: {
    cssTarget: 'chrome61',
  },
})
