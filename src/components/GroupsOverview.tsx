import type { DirectionGroup } from "../lib/analysis";

interface Props {
  groups: DirectionGroup[];
  myGroupKeys: Set<string>;
}

/**
 * Обзор укрупнённых направлений: уникальных людей на всё направление
 * (в сумме по всем кафедрам) против суммарных заявок с дублями.
 */
export function GroupsOverview({ groups, myGroupKeys }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>📊 По направлениям (укрупнённо)</h2>
        <span className="muted">
          уникальные люди против заявок с дублями по кафедрам
        </span>
      </div>
      <div className="group-grid">
        {groups.map((g) => {
          const mine = myGroupKeys.has(g.key);
          const perPlace =
            g.totalPlan > 0 ? (g.uniquePeople / g.totalPlan).toFixed(1) : "—";
          return (
            <div key={g.key} className={`group-card${mine ? " group-card--mine" : ""}`}>
              <div className="group-head">
                <span className="group-key">Направление {g.key}</span>
                {mine && <span className="badge">моё</span>}
              </div>
              <div className="group-big">{g.uniquePeople}</div>
              <div className="muted">уникальных людей</div>
              <div className="group-stats">
                <span title="Кафедр (программ)">🏫 {g.comps.length}</span>
                <span title="Заявок с дублями">👥 {g.totalApplications}</span>
                <span title="Бюджетных мест">🎯 {g.totalPlan}</span>
              </div>
              <div className="muted small">≈ {perPlace} чел/место</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
