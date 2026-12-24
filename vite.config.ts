import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so the build also works under github.io/my-qa-portfolio/.
  base: './',
  plugins: [react()],
});
