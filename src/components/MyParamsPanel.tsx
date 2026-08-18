import { useMemo, useState } from "react";
import type { Competition } from "../types";
import type { MySettings } from "../lib/settings";
import { groupKey, priorityOf } from "../lib/analysis";

interface Props {
  competitions: Competition[];
  settings: MySettings;
  onChange: (s: MySettings) => void;
}

/** Панель «Мои параметры»: баллы, СНИЛС и выбор направлений (кафедр). */
export function MyParamsPanel({ competitions, settings, onChange }: Props) {
  const [open, setOpen] = useState(true);

  const groups = useMemo(() => {
    const map = new Map<string, Competition[]>();
    for (const c of competitions) {
      const k = groupKey(c.code);
      const arr = map.get(k) ?? [];
      arr.push(c);
      map.set(k, arr);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [competitions]);

  const toggleComp = (id: string) => {
    const set = new Set(settings.myCompIds);
    set.has(id) ? set.delete(id) : set.add(id);
    onChange({ ...settings, myCompIds: [...set] });
  };

  const num = (v: string) => Math.max(0, Number(v) || 0);

  return (
    <section className="panel">
      <div className="panel-head" onClick={() => setOpen(!open)}>
        <h2>⚙️ Мои параметры</h2>
        <span className="muted">
          {settings.myCompIds.length === 0
            ? "все по приоритетам"
            : `${settings.myCompIds.length} кафедр`}{" "}
          · {open ? "свернуть" : "развернуть"}
        </span>
      </div>

      {open && (
        <div className="panel-body">
          <div className="params-row">
            <label className="field">
              Балл за экзамен
              <input
                className="input input--xs"
                type="number"
                value={settings.examScore}
                onChange={(e) =>
                  onChange({ ...settings, examScore: num(e.target.value) })
                }
              />
            </label>
            <label className="field">
              Баллы ИД
              <input
                className="input input--xs"
                type="number"
                value={settings.achievementScore}
                onChange={(e) =>
                  onChange({ ...settings, achievementScore: num(e.target.value) })
                }
              />
            </label>
            <span className="field">
              Итого:&nbsp;
              <b>{settings.examScore + settings.achievementScore}</b>
            </span>
            <label className="field">
              Мой СНИЛС
              <input
                className="input input--sm"
                placeholder="123-456-789 00"
                value={settings.snils}
                onChange={(e) => onChange({ ...settings, snils: e.target.value })}
              />
            </label>
          </div>

          <div className="pick-label">
            На какие направления я подал (отметь кафедры):
          </div>
          <div className="pick-groups">
            {groups.map(([key, comps]) => (
              <div key={key} className="pick-group">
                <div className="pick-group-title">Направление {key}</div>
                {[...comps]
                  .sort((a, b) => priorityOf(a.id) - priorityOf(b.id))
                  .map((c) => {
                    const prio = priorityOf(c.id);
                    return (
                      <label key={c.id} className="pick-item" title={c.title}>
                        <input
                          type="checkbox"
                          checked={settings.myCompIds.includes(c.id)}
                          onChange={() => toggleComp(c.id)}
                        />
                        {Number.isFinite(prio) && (
                          <span className="pick-prio">{prio}</span>
                        )}
                        <span className="pick-code">{c.code}</span>
                        <span className="pick-name">{c.shortName}</span>
                      </label>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
