import { useState } from "react";
import type { UniqueEntrant } from "../lib/dedupe";

interface Props {
  rows: UniqueEntrant[];
  myKey: string;
}

type SortKey = "snils" | "achievementMark" | "apps" | "original";

export function EntrantsTable({ rows, myKey }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("achievementMark");
  const [asc, setAsc] = useState(false);

  const sorted = [...rows].sort((a, b) => {
    let d = 0;
    switch (sortKey) {
      case "snils":
        d = a.snils.localeCompare(b.snils);
        break;
      case "achievementMark":
        d = a.achievementMark - b.achievementMark;
        break;
      case "apps":
        d = a.applications.length - b.applications.length;
        break;
      case "original":
        d = Number(a.hasOriginal) - Number(b.hasOriginal);
        break;
    }
    return asc ? d : -d;
  });

  const toggle = (k: SortKey) => {
    if (k === sortKey) setAsc(!asc);
    else {
      setSortKey(k);
      setAsc(false);
    }
  };

  const arrow = (k: SortKey) => (k === sortKey ? (asc ? " ▲" : " ▼") : "");

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th className="th-sort" onClick={() => toggle("snils")}>
              СНИЛС / код{arrow("snils")}
            </th>
            <th className="th-sort" onClick={() => toggle("achievementMark")}>
              Балл ИД{arrow("achievementMark")}
            </th>
            <th className="th-sort" onClick={() => toggle("apps")}>
              Направлений{arrow("apps")}
            </th>
            <th className="th-sort" onClick={() => toggle("original")}>
              Оригинал{arrow("original")}
            </th>
            <th>Заявки (код · приоритет · место)</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((u) => {
            const isMe = myKey !== "" && u.snilsKey === myKey;
            return (
              <tr key={u.snilsKey} className={isMe ? "row-me" : ""}>
                <td>
                  <div className="mono">{u.snils || "—"}</div>
                  <div className="muted">№ {u.superCode}</div>
                </td>
                <td className="num">{u.achievementMark}</td>
                <td className="num">{u.applications.length}</td>
                <td>{u.hasOriginal ? "✅" : "—"}</td>
                <td>
                  <div className="apps">
                    {u.applications.map((a, i) => (
                      <span key={i} className="app-chip" title={a.shortName}>
                        {a.code} · п{a.priority} · м{a.place}
                        {a.origIn ? " 📄" : ""}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={5} className="empty">
                Нет данных по текущим фильтрам
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
