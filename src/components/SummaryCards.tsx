import type { Competition } from "../types";

interface Props {
  competitions: Competition[];
  selectedCode: string;
  onSelect: (compId: string) => void;
}

/** Карточки-сводки по направлениям: план мест / подано / оригиналов. */
export function SummaryCards({ competitions, selectedCode, onSelect }: Props) {
  return (
    <div className="cards">
      {competitions.map((c) => {
        const originals = c.entrants.filter((e) => e.origIn).length;
        const active = selectedCode === c.id;
        return (
          <button
            key={c.id}
            className={`card${active ? " card--active" : ""}`}
            onClick={() => onSelect(active ? "" : c.id)}
            title={c.title}
          >
            <div className="card-code">{c.code}</div>
            <div className="card-name">{c.shortName}</div>
            <div className="card-stats">
              <span title="Бюджетных мест">🎯 {c.plan}</span>
              <span title="Подано заявлений">👥 {c.entrants.length}</span>
              <span title="С оригиналом">📄 {originals}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
