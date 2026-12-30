import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The build goes into the backend's public folder, so `php artisan serve` also serves the
// Admin Panel at /admin/. While developing, `npm run dev` passes API calls to the backend.
export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  build: { outDir: '../public/admin', emptyOutDir: true },
  server: { proxy: { '^/(api|brand|site)/': 'http://127.0.0.1:8000' } },
});
