import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Builds into the ASP.NET Core app's wwwroot, with fixed (non-hashed)
// filenames so the Razor view can reference them with a plain <script>/<link>.
export default defineConfig({
  plugins: [react()],
  base: '/admin-dashboard/',
  build: {
    outDir: '../../wwwroot/admin-dashboard',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'main.js',
        chunkFileNames: 'main.js',
        assetFileNames: (info) => (info.name && info.name.endsWith('.css') ? 'main.css' : 'assets/[name][extname]'),
      },
    },
  },
})
