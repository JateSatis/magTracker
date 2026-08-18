interface Props {
  search: string;
  onSearch: (v: string) => void;
  onlyOriginal: boolean;
  onOnlyOriginal: (v: boolean) => void;
  total: number;
  shown: number;
}

export function FiltersBar({
  search,
  onSearch,
  onlyOriginal,
  onOnlyOriginal,
  total,
  shown,
}: Props) {
  return (
    <div className="filters">
      <input
        className="input"
        placeholder="Поиск по СНИЛС или коду…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={onlyOriginal}
          onChange={(e) => onOnlyOriginal(e.target.checked)}
        />
        Только с оригиналом
      </label>
      <span className="count">
        Показано {shown} из {total}
      </span>
    </div>
  );
}
