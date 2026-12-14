import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// The desktop app's source (submodule kizamubeam/) is imported as @kb/…: editor, model, G-code, plugins and machine
// link are shared, only the phone UI lives in this repo.
const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  clearScreen: false,
  resolve: { alias: { '@kb': fileURLToPath(new URL('./kizamubeam/src', import.meta.url)) } },
  worker: { format: 'es' },
  // Same reason as in the desktop app: QuickJS finds its .wasm next to its module
  optimizeDeps: { exclude: ['@jitl/quickjs-wasmfile-release-sync', 'occt-wasm'] },
  server: {
    port: 1430,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: 'ws', host, port: 1431 } : undefined,
  },
  build: { target: 'es2021', outDir: 'dist', assetsInlineLimit: 32768 },
});
