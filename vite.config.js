import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Allow VS Code Dev Tunnels (*.devtunnels.ms) so the app can be opened from a shared link.
const allowedHosts = ['.devtunnels.ms'];

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173, open: true, allowedHosts },
  preview: { port: 5173, allowedHosts },
});
