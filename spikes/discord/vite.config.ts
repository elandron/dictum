import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    // Autorise les requêtes qui arrivent par le tunnel cloudflared
    allowedHosts: [".trycloudflare.com"],
    // Le rechargement à chaud ne traverse pas le proxy de Discord : rechargement manuel
    hmr: false,
    // Discord retire le préfixe /.proxy : /.proxy/api/token arrive ici en /api/token
    proxy: {
      "/api": "http://localhost:3001",
      "/ws": { target: "ws://localhost:3001", ws: true },
    },
  },
});
