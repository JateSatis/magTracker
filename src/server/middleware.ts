import { promises as fs } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { fetchAll } from "./fetchAll";

const DATA_DIR = path.resolve(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "data.json");

async function readCache(): Promise<string | null> {
  try {
    return await fs.readFile(DATA_FILE, "utf-8");
  } catch {
    return null;
  }
}

async function refreshAndSave(): Promise<string> {
  const snapshot = await fetchAll();
  await fs.mkdir(DATA_DIR, { recursive: true });
  const json = JSON.stringify(snapshot, null, 2);
  await fs.writeFile(DATA_FILE, json, "utf-8");
  return json;
}

function sendJson(res: any, status: number, body: string) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(body);
}

/**
 * Dev-плагин: добавляет два эндпоинта на стороне Node (в обход CORS браузера).
 *   GET  /api/data    — отдаёт закэшированный снапшот (404, если кэша нет).
 *   POST /api/refresh — пересобирает данные из API МИРЭА и перезаписывает data.json.
 */
export function mireaApiPlugin(): Plugin {
  return {
    name: "mirea-api",
    configureServer(server) {
      server.middlewares.use("/api/data", async (_req, res) => {
        const cache = await readCache();
        if (cache === null) {
          sendJson(res, 404, JSON.stringify({ error: "нет кэша" }));
          return;
        }
        sendJson(res, 200, cache);
      });

      server.middlewares.use("/api/refresh", async (_req, res) => {
        try {
          const json = await refreshAndSave();
          sendJson(res, 200, json);
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          sendJson(res, 500, JSON.stringify({ error: message }));
        }
      });
    },
  };
}
