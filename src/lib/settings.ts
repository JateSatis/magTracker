// Мои настройки для подсветки/расчётов, хранятся в localStorage.

export interface MySettings {
  /** Мой СНИЛС для подсветки своей строки (формат как в API, напр. "123-456-789 00") */
  snils: string;
  /** Мои баллы за индивидуальные достижения (ИД) */
  achievementScore: number;
  /** Мои баллы за вступительное испытание (экзамен). 0, пока не сдан */
  examScore: number;
  /** compId направлений (кафедр), на которые я подал документы */
  myCompIds: string[];
}

const KEY = "magtracker.settings";

export const DEFAULT_SETTINGS: MySettings = {
  snils: "",
  achievementScore: 48, // из README
  examScore: 0,
  myCompIds: [],
};

/** Мой суммарный балл = экзамен + индивидуальные достижения. */
export function myTotalScore(s: MySettings): number {
  return (s.examScore || 0) + (s.achievementScore || 0);
}

export function loadSettings(): MySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: MySettings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Нормализует СНИЛС к цифрам для устойчивого сравнения. */
export function normalizeSnils(snils: string): string {
  return (snils || "").replace(/\D/g, "");
}
