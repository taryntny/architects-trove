import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// When deploying to GitHub Pages, set VITE_BASE_URL to your repo path (e.g. /my-repo/).
// With hash-based routing, relative paths (./') work for all sub-paths.
const base = process.env.VITE_BASE_URL ?? './';

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    // Avoid "Invalid hook call" / null dispatcher from multiple React copies (e.g. with mermaid chunk).
    dedupe: ['react', 'react-dom'],
    alias: {
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'mermaid'],
  },
});
