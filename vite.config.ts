import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { mireaApiPlugin } from "./src/server/middleware";

// Кастомный плагин mireaApiPlugin добавляет dev-эндпоинты /api/data и /api/refresh,
// которые ходят к API приёмной комиссии на стороне Node (в обход CORS браузера).
export default defineConfig({
  plugins: [react(), mireaApiPlugin()],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
