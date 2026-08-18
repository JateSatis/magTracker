import { DIRECTIONS, EDU_LEVEL } from "../config/directions";
import type { Competition, Entrant, Snapshot } from "../types";

const API_BASE = "https://priem.mirea.ru/competitions_api/entrants";
const DELAY_MS = 150; // небольшая пауза между запросами, чтобы не долбить сервер

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Тело ответа — JSON, где почти всё приходит \u-escape'ами (ASCII), но поле `s`
 * (статус согласия) — сырыми байтами в cp1251. Декодируем весь ответ как
 * windows-1251: ASCII-часть (включая escapes) не меняется, а байты `s`
 * превращаются в корректную кириллицу.
 */
async function fetchCompetition(compId: string): Promise<any> {
  const url = `${API_BASE}?competitions[]=${compId}&edu_level=${EDU_LEVEL}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const text = new TextDecoder("windows-1251").decode(buf);
  return JSON.parse(text);
}

// API отдаёт баллы в тысячных (15 баллов приходят как 15000). Приводим к реальным.
const toScore = (v: any): number => (Number(v) || 0) / 1000;

function mapEntrant(raw: any): Entrant {
  return {
    id: String(raw.id),
    snils: raw.snils ?? "",
    superCode: raw.superCode ?? 0,
    priority: raw.priority ?? 0,
    finalMark: toScore(raw.finalMark),
    entranceMark: toScore(raw.entranceMark),
    achievementMark: toScore(raw.achievementMark),
    averageScore: String(raw.averageScore ?? ""),
    marks: Array.isArray(raw.marks) ? raw.marks : [],
    place: raw.place ?? 0,
    accepted: raw.accepted ?? 0,
    origIn: raw.origIn ?? 0,
    isBVI: raw.isBVI ?? 0,
    isActive: raw.isActive ?? 0,
    s: raw.s ?? "",
    benefitCategoryTitle: raw.benefitCategoryTitle ?? null,
  };
}

/** Собирает данные по всем направлениям и формирует снапшот. */
export async function fetchAll(): Promise<Snapshot> {
  const competitions: Competition[] = [];
  const errors: Snapshot["errors"] = [];

  for (const dir of DIRECTIONS) {
    try {
      const json = await fetchCompetition(dir.compId);
      const c = json?.data?.[0];
      if (!c) throw new Error("пустой ответ (data[0] отсутствует)");
      competitions.push({
        id: String(c.id),
        code: dir.code,
        shortName: dir.name,
        title: c.title ?? dir.name,
        plan: c.plan ?? 0,
        minScore: c.minScore ?? 0,
        appCount: c.appCount ?? 0,
        updatedAt: c.updatedAt ?? "",
        isFinal: Boolean(c.isFinal),
        entrants: (c.entrants ?? []).map(mapEntrant),
      });
    } catch (e) {
      errors.push({
        code: dir.code,
        compId: dir.compId,
        message: e instanceof Error ? e.message : String(e),
      });
    }
    await sleep(DELAY_MS);
  }

  return {
    fetchedAt: new Date().toISOString(),
    competitions,
    errors,
  };
}
