import type { Competition, Entrant, Snapshot } from "../types";
import type { MySettings } from "./settings";
import { myTotalScore, normalizeSnils } from "./settings";
import { MY_PRIORITIES } from "../config/myPriorities";

/** Приоритет кафедры по её compId (1 = самый высокий). Без приоритета — в конец. */
export function priorityOf(compId: string): number {
  return MY_PRIORITIES[compId] ?? Number.POSITIVE_INFINITY;
}

/** Ключ укрупнённого направления — первая часть кода (напр. "09.04.02" -> "09"). */
export function groupKey(code: string): string {
  return code.split(".")[0];
}

/**
 * Сопоставимый балл абитуриента = экзамен + индивидуальные достижения.
 * Пока экзамены не проставлены, у большинства это 0 — расчёт предварительный.
 */
export function entrantScore(e: Entrant): number {
  return (e.entranceMark || 0) + (e.achievementMark || 0);
}

/** Уникальный ключ человека — по СНИЛС, с запасным вариантом по id. */
function personKey(e: Entrant): string {
  return normalizeSnils(e.snils) || `id:${e.id}`;
}

/** Число уникальных людей среди набора направлений. */
export function uniquePeople(comps: Competition[]): number {
  const set = new Set<string>();
  for (const c of comps) for (const e of c.entrants) set.add(personKey(e));
  return set.size;
}

/** Укрупнённое направление: все его кафедры + агрегаты. */
export interface DirectionGroup {
  key: string; // "09"
  comps: Competition[]; // кафедры (программы)
  uniquePeople: number; // уникальных абитуриентов во всей группе
  totalApplications: number; // суммарно заявок (с дублями)
  totalPlan: number; // суммарно бюджетных мест
}

/** Группирует все конкурсы по укрупнённому направлению (первая часть кода). */
export function buildGroups(comps: Competition[]): DirectionGroup[] {
  const map = new Map<string, Competition[]>();
  for (const c of comps) {
    const k = groupKey(c.code);
    (map.get(k) ?? map.set(k, []).get(k)!).push(c);
  }
  return [...map.entries()]
    .map(([key, cs]) => ({
      key,
      comps: cs,
      uniquePeople: uniquePeople(cs),
      totalApplications: cs.reduce((s, c) => s + c.entrants.length, 0),
      totalPlan: cs.reduce((s, c) => s + c.plan, 0),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Позиция на одном конкурсе: моё место и текущий проходной балл. */
export interface Position {
  comp: Competition;
  priority: number; // мой приоритет этой кафедры (1 = высший; Infinity если не задан)
  applicants: number; // сколько подало на эту кафедру
  plan: number; // бюджетных мест
  myScore: number; // мой суммарный балл
  myPlace: number; // моё предполагаемое место (1 = первый)
  passingScore: number | null; // балл на последнем бюджетном месте (null если мест хватает всем)
  fits: boolean; // прохожу ли я в рамках плана
}

/**
 * Считает моё место и проходной балл на конкурсе.
 * Место = 1 + число абитуриентов со СТРОГО большим баллом.
 * Проходной = балл того, кто стоит на последнем бюджетном месте (plan-й по убыванию).
 */
export function computePosition(comp: Competition, myScore: number): Position {
  const scores = comp.entrants.map(entrantScore).sort((a, b) => b - a);
  const better = scores.filter((s) => s > myScore).length;
  const myPlace = better + 1;
  const passingScore =
    comp.plan > 0 && scores.length >= comp.plan ? scores[comp.plan - 1] : null;
  return {
    comp,
    priority: priorityOf(comp.id),
    applicants: comp.entrants.length,
    plan: comp.plan,
    myScore,
    myPlace,
    passingScore,
    fits: myPlace <= comp.plan,
  };
}

/** Итоговая сводка «Моя ситуация» по введённым параметрам. */
export interface MySituation {
  hasSelection: boolean;
  /** Укрупнённые направления, которых я касаюсь */
  myGroups: DirectionGroup[];
  /** Уникальных конкурентов во всех этих направлениях (включая все кафедры) */
  uniqueCompetitors: number;
  /** Суммарно бюджетных мест во всех этих направлениях (все кафедры) */
  totalBudget: number;
  /** Число кафедр в моих направлениях */
  totalComps: number;
  /** Мои позиции по каждой выбранной кафедре */
  positions: Position[];
  /** Кафедра, куда я реально прохожу с учётом приоритетов (высший приоритет среди проходных) */
  admittedTo: Position | null;
  myScore: number;
}

/**
 * Собирает всё для блока «Моя ситуация»:
 *  - множество моих укрупнённых направлений (по выбранным кафедрам);
 *  - уникальных людей и суммарные места по ВСЕМ кафедрам этих направлений;
 *  - моё место и проходной по каждой кафедре, которую я выбрал.
 */
export function analyzeMySituation(
  snapshot: Snapshot,
  settings: MySettings
): MySituation {
  const myScore = myTotalScore(settings);
  // Если явно ничего не выбрано — берём все кафедры, для которых задан приоритет.
  const selected = new Set(
    settings.myCompIds.length > 0 ? settings.myCompIds : Object.keys(MY_PRIORITIES)
  );
  const myComps = snapshot.competitions.filter((c) => selected.has(c.id));

  const groups = buildGroups(snapshot.competitions);
  const myGroupKeys = new Set(myComps.map((c) => groupKey(c.code)));
  const myGroups = groups.filter((g) => myGroupKeys.has(g.key));

  const compsInMyGroups = myGroups.flatMap((g) => g.comps);

  const positions = myComps.map((c) => computePosition(c, myScore));

  // Куда прохожу с учётом приоритетов: высший приоритет (наименьшее число) среди проходных.
  const admittedTo =
    positions
      .filter((p) => p.fits)
      .sort((a, b) => a.priority - b.priority)[0] ?? null;

  return {
    hasSelection: myComps.length > 0,
    myGroups,
    uniqueCompetitors: uniquePeople(compsInMyGroups),
    totalBudget: compsInMyGroups.reduce((s, c) => s + c.plan, 0),
    totalComps: compsInMyGroups.length,
    positions,
    admittedTo,
    myScore,
  };
}
