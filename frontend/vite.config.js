import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';   // Tailwind v4 integration

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),   // scans your files and generates the utility classes
  ],
});