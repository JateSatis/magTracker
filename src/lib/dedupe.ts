import type { Competition, Entrant, Snapshot } from "../types";
import { normalizeSnils } from "./settings";

/** Одна заявка абитуриента на конкретное направление. */
export interface Application {
  compId: string;
  code: string;
  shortName: string;
  /** Приоритет, указанный абитуриентом на этом направлении */
  priority: number;
  /** Место в списке этого направления */
  place: number;
  finalMark: number;
  origIn: number;
  isBVI: number;
}

/** Уникальный абитуриент со всеми его заявками (свёрнут по СНИЛС). */
export interface UniqueEntrant {
  /** Нормализованный СНИЛС — ключ */
  snilsKey: string;
  snils: string;
  superCode: number;
  achievementMark: number;
  /** Все направления, куда подал документы */
  applications: Application[];
  /** Подал ли хотя бы один оригинал */
  hasOriginal: boolean;
  /** Без вступительных испытаний хотя бы где-то */
  isBVI: boolean;
}

/**
 * Сводит все заявки во всех направлениях к списку уникальных абитуриентов
 * (ключ — СНИЛС). Основа для дальнейшего расчёта реального положения в конкурсе.
 */
export function dedupeEntrants(snapshot: Snapshot): UniqueEntrant[] {
  const byKey = new Map<string, UniqueEntrant>();

  for (const comp of snapshot.competitions) {
    for (const e of comp.entrants) {
      const key = normalizeSnils(e.snils) || `id:${e.id}`;
      let u = byKey.get(key);
      if (!u) {
        u = {
          snilsKey: key,
          snils: e.snils,
          superCode: e.superCode,
          achievementMark: e.achievementMark,
          applications: [],
          hasOriginal: false,
          isBVI: false,
        };
        byKey.set(key, u);
      }
      u.applications.push(applicationFrom(comp, e));
      if (e.origIn) u.hasOriginal = true;
      if (e.isBVI) u.isBVI = true;
    }
  }

  // Внутри каждого абитуриента упорядочиваем заявки по приоритету.
  for (const u of byKey.values()) {
    u.applications.sort((a, b) => a.priority - b.priority);
  }

  return [...byKey.values()];
}

function applicationFrom(comp: Competition, e: Entrant): Application {
  return {
    compId: comp.id,
    code: comp.code,
    shortName: comp.shortName,
    priority: e.priority,
    place: e.place,
    finalMark: e.finalMark,
    origIn: e.origIn,
    isBVI: e.isBVI,
  };
}
