import { useEffect, useMemo, useState } from "react";
import type { Snapshot } from "./types";
import { dedupeEntrants } from "./lib/dedupe";
import {
  loadSettings,
  saveSettings,
  normalizeSnils,
  type MySettings,
} from "./lib/settings";
import { analyzeMySituation, buildGroups } from "./lib/analysis";
import { Header } from "./components/Header";
import { MyParamsPanel } from "./components/MyParamsPanel";
import { MySituation } from "./components/MySituation";
import { GroupsOverview } from "./components/GroupsOverview";
import { SummaryCards } from "./components/SummaryCards";
import { FiltersBar } from "./components/FiltersBar";
import { EntrantsTable } from "./components/EntrantsTable";

export function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<MySettings>(loadSettings);
  const [search, setSearch] = useState("");
  const [onlyOriginal, setOnlyOriginal] = useState(false);
  const [selectedComp, setSelectedComp] = useState(""); // compId выбранной карточки

  useEffect(() => saveSettings(settings), [settings]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      if (!res.ok) throw new Error(`refresh: HTTP ${res.status}`);
      setSnapshot(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/data");
        if (res.ok) {
          setSnapshot(await res.json());
          setLoading(false);
          return;
        }
      } catch {
        /* нет кэша — соберём ниже */
      }
      setLoading(false);
      await refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unique = useMemo(
    () => (snapshot ? dedupeEntrants(snapshot) : []),
    [snapshot]
  );

  const situation = useMemo(
    () => (snapshot ? analyzeMySituation(snapshot, settings) : null),
    [snapshot, settings]
  );

  const groups = useMemo(
    () => (snapshot ? buildGroups(snapshot.competitions) : []),
    [snapshot]
  );

  const myGroupKeys = useMemo(
    () => new Set(situation?.myGroups.map((g) => g.key) ?? []),
    [situation]
  );

  // Есть ли уже реальные баллы за экзамен хоть у кого-то.
  const examsGraded = useMemo(
    () =>
      snapshot?.competitions.some((c) =>
        c.entrants.some((e) => e.entranceMark > 0)
      ) ?? false,
    [snapshot]
  );

  const myKey = normalizeSnils(settings.snils);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = normalizeSnils(search);
    return unique.filter((u) => {
      if (onlyOriginal && !u.hasOriginal) return false;
      if (selectedComp && !u.applications.some((a) => a.compId === selectedComp))
        return false;
      if (q) {
        const inSnils = qDigits && normalizeSnils(u.snils).includes(qDigits);
        const inCode = u.applications.some((a) =>
          a.code.toLowerCase().includes(q)
        );
        const inSuper = String(u.superCode).includes(q);
        if (!inSnils && !inCode && !inSuper) return false;
      }
      return true;
    });
  }, [unique, search, onlyOriginal, selectedComp]);

  return (
    <div className="app">
      <Header
        fetchedAt={snapshot?.fetchedAt ?? null}
        loading={loading}
        onRefresh={refresh}
      />

      {error && <div className="banner banner--error">Ошибка: {error}</div>}
      {snapshot?.errors && snapshot.errors.length > 0 && (
        <div className="banner banner--warn">
          Не удалось загрузить направлений: {snapshot.errors.length} (
          {snapshot.errors.map((e) => e.code).join(", ")})
        </div>
      )}

      {snapshot && situation && (
        <>
          <MyParamsPanel
            competitions={snapshot.competitions}
            settings={settings}
            onChange={setSettings}
          />

          <MySituation situation={situation} examsGraded={examsGraded} />

          <GroupsOverview groups={groups} myGroupKeys={myGroupKeys} />

          <details className="details">
            <summary>Все абитуриенты (детальная таблица)</summary>

            <SummaryCards
              competitions={snapshot.competitions}
              selectedCode={selectedComp}
              onSelect={setSelectedComp}
            />
            <FiltersBar
              search={search}
              onSearch={setSearch}
              onlyOriginal={onlyOriginal}
              onOnlyOriginal={setOnlyOriginal}
              total={unique.length}
              shown={filtered.length}
            />
            <EntrantsTable rows={filtered} myKey={myKey} />
          </details>
        </>
      )}

      {!snapshot && loading && (
        <div className="banner">Загрузка данных с сайта приёмной комиссии…</div>
      )}
    </div>
  );
}
