import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxy = { '/api': 'http://127.0.0.1:8000' };

// Относительный base: одна и та же сборка работает и в корне домена, и в подпапке GitHub Pages.
export default defineConfig({ base: './', plugins: [react()], server: { proxy }, preview: { proxy } });
