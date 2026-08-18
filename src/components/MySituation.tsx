import { useMemo, useState } from "react";
import type { MySituation as Situation, Position } from "../lib/analysis";

interface Props {
  situation: Situation;
  /** Есть ли уже проставленные баллы за экзамен в данных */
  examsGraded: boolean;
}

type SortMode = "priority" | "code" | "passing";

function sortPositions(positions: Position[], mode: SortMode): Position[] {
  const arr = [...positions];
  switch (mode) {
    case "priority":
      return arr.sort((a, b) => a.priority - b.priority);
    case "code":
      return arr.sort((a, b) => a.comp.code.localeCompare(b.comp.code));
    case "passing":
      // По проходному баллу — по убыванию; null (мест хватает) в конец.
      return arr.sort(
        (a, b) => (b.passingScore ?? -1) - (a.passingScore ?? -1)
      );
  }
}

const prioLabel = (p: number) => (Number.isFinite(p) ? p : "—");

/** Блок «Моя ситуация»: ключевые цифры и мои позиции по кафедрам. */
export function MySituation({ situation, examsGraded }: Props) {
  const [sort, setSort] = useState<SortMode>("priority");

  const rows = useMemo(
    () => sortPositions(situation.positions, sort),
    [situation.positions, sort]
  );

  if (!situation.hasSelection) {
    return (
      <section className="panel">
        <div className="panel-body muted">
          Отметь свои направления в блоке «Мои параметры» — и здесь появится сводка
          по конкурсу.
        </div>
      </section>
    );
  }

  const groupList = situation.myGroups.map((g) => g.key).join(", ");
  const admitted = situation.admittedTo;

  return (
    <section className="panel situation">
      <div className="panel-head">
        <h2>🎓 Моя ситуация</h2>
        <span className="muted">Мой балл: {situation.myScore}</span>
      </div>

      {/* Куда прохожу с учётом приоритетов */}
      <div className="admit-wrap">
        {admitted ? (
          <div className="admit admit--ok">
            <div className="admit-label">Сейчас прохожу (по приоритетам)</div>
            <div className="admit-main">
              <span className="admit-prio">приоритет {admitted.priority}</span>
              <span className="admit-code mono">{admitted.comp.code}</span>
              <span className="admit-name">{admitted.comp.shortName}</span>
            </div>
            <div className="admit-sub muted">
              моё место {admitted.myPlace} из {admitted.plan} мест · подано{" "}
              {admitted.applicants}
            </div>
          </div>
        ) : (
          <div className="admit admit--bad">
            <div className="admit-label">По приоритетам</div>
            <div className="admit-main">Пока не прохожу ни на одну кафедру</div>
          </div>
        )}
      </div>

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-num">{situation.uniqueCompetitors}</div>
          <div className="kpi-label">
            уникальных конкурентов
            <br />
            <span className="muted">в моих направлениях ({groupList})</span>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-num">{situation.totalBudget}</div>
          <div className="kpi-label">
            бюджетных мест
            <br />
            <span className="muted">на всех кафедрах моих направлений</span>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-num">{situation.totalComps}</div>
          <div className="kpi-label">
            кафедр
            <br />
            <span className="muted">в {situation.myGroups.length} направлениях</span>
          </div>
        </div>
      </div>

      {!examsGraded && (
        <div className="banner banner--warn">
          ⚠️ Экзамены ещё не проставлены — баллы в списках нулевые, поэтому «моё
          место» и «проходной балл» пока предварительные. Расчёт станет точным после
          публикации результатов ВИ.
        </div>
      )}

      <div className="situation-toolbar">
        <span className="muted">Сортировать мои кафедры:</span>
        <div className="segmented">
          <button
            className={sort === "priority" ? "seg seg--on" : "seg"}
            onClick={() => setSort("priority")}
          >
            по приоритету
          </button>
          <button
            className={sort === "code" ? "seg seg--on" : "seg"}
            onClick={() => setSort("code")}
          >
            по номеру
          </button>
          <button
            className={sort === "passing" ? "seg seg--on" : "seg"}
            onClick={() => setSort("passing")}
          >
            по проходному
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="num">Приор.</th>
              <th>Код</th>
              <th>Программа (кафедра)</th>
              <th className="num">Подано</th>
              <th className="num">Мест</th>
              <th className="num">Моё место</th>
              <th className="num">Проходной</th>
              <th>Прохожу?</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const isAdmit = admitted?.comp.id === p.comp.id;
              return (
                <tr
                  key={p.comp.id}
                  className={`${p.fits ? "row-ok" : "row-bad"}${
                    isAdmit ? " row-admit" : ""
                  }`}
                >
                  <td className="num">{prioLabel(p.priority)}</td>
                  <td className="mono">{p.comp.code}</td>
                  <td title={p.comp.title}>
                    {isAdmit && "⭐ "}
                    {p.comp.shortName}
                  </td>
                  <td className="num">{p.applicants}</td>
                  <td className="num">{p.plan}</td>
                  <td className="num">
                    <b>{p.myPlace}</b>
                  </td>
                  <td className="num">
                    {p.passingScore === null ? "—" : p.passingScore}
                  </td>
                  <td>{p.fits ? "✅ да" : "❌ нет"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
