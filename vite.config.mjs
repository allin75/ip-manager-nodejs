import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Important for Electron relative paths
    root: path.join(__dirname, 'src/renderer'), // Set root to renderer
    publicDir: path.join(__dirname, 'public'),
    build: {
        outDir: path.join(__dirname, 'dist'),
        emptyOutDir: true
    },
    server: {
        port: 3000,
        strictPort: true
    }
});
