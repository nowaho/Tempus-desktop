import { useState } from "react";
import type { Selection } from "@/entities/Statistic";

export interface Option {
  id: string;
  label: string;
  color?: string;
  group?: string;
  detail?: string;
  value: string;
}

interface Props {
  label: string;

  selection: Selection;
  options: Option[];
  onApply: (ids: Selection) => void;
  disabled: boolean;
}

export function SelectionPicker({
  label,

  selection,
  options,
  onApply,
  disabled,
}: Props) {
  const [search, setSearch] = useState("");
  const selected = new Set(selection);
  const query = search.trim().toLowerCase();
  const visible = options.filter((o) =>
    [o.label, o.detail, o.group].join(" ").toLowerCase().includes(query),
  );
  function toggle(id: string) {
    const next = new Set(selection ?? options.map((o) => o.id));
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onApply([...next]);
  }
  return (
    <fieldset
      disabled={disabled}
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 text-sm disabled:opacity-50"
    >
      <input
        type="search"
        aria-label={"Search " + label}
        placeholder={"Search " + label.toLowerCase()}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-xl border border-border bg-transparent px-3 py-2"
      />
      <div className="flex items-center justify-between px-2">
        <button className="hover:underline" onClick={() => onApply(null)}>
          Select all
        </button>
        <button className="hover:underline" onClick={() => onApply([])}>
          Clear
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-border py-1">
        {!visible.length && <p className="p-3 text-center">No results</p>}
        {visible.map((o, i) => (
          <div key={o.id}>
            {o.group && o.group !== visible[i - 1]?.group && (
              <div className="px-2 pt-3 pb-1 text-xs text-[var(--foreground-secondary)]">
                {o.group}
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-xl p-2 hover:bg-secondary">
              <input
                type="checkbox"
                className="accent-primary"
                checked={selection === null || selected.has(o.id)}
                onChange={() => toggle(o.id)}
              />
              <span
                className="size-2 shrink-0 rounded-full bg-muted-foreground"
                style={{ backgroundColor: o.color }}
              />
              <span className="min-w-0 flex-1 truncate" title={o.label}>
                {o.label}
                {o.detail && (
                  <span className="block truncate text-xs text-[var(--foreground-secondary)]">
                    {o.detail}
                  </span>
                )}
              </span>
              <span className="text-xs tabular-nums">{o.value}</span>
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
