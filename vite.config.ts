import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Относительный base: одна и та же сборка работает и в корне домена, и в подпапке GitHub Pages.
export default defineConfig({ base: './', plugins: [react()] });
