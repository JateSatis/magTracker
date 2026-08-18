interface HeaderProps {
  fetchedAt: string | null;
  loading: boolean;
  onRefresh: () => void;
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("ru-RU");
}

export function Header({ fetchedAt, loading, onRefresh }: HeaderProps) {
  return (
    <header className="header">
      <div>
        <h1>magTracker</h1>
        <p className="subtitle">Конкурс в магистратуру РТУ МИРЭА · ВИ — Высшая математика</p>
      </div>
      <div className="header-right">
        <span className="fetched-at">Данные от: {formatTime(fetchedAt)}</span>
        <button className="btn" onClick={onRefresh} disabled={loading}>
          {loading ? "Обновление…" : "Обновить"}
        </button>
      </div>
    </header>
  );
}
