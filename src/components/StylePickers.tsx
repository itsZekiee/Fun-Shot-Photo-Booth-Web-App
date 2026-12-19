'use client';
import { CLASSIC_THEME_LIST, STUDIO_LAYOUT_LIST } from '@/lib/frames/themes';
import { FILTER_IDS, FILTER_LABELS, getThemeRowCount, type DynamicFrameTemplate, type FilterId } from '@/lib/ids';

export function ThemeChips({
  value,
  onChange,
  dynamicTemplates = [],
  maxAllowedRows,
}: {
  value: string;
  onChange: (id: string) => void;
  dynamicTemplates?: DynamicFrameTemplate[];
  /** When set (after host locks their column), hides/disables themes requiring more poses than captured. */
  maxAllowedRows?: number;
}) {
  const lockedRows = maxAllowedRows ?? Infinity;
  const classicOptions = CLASSIC_THEME_LIST;
  const layoutOptions = STUDIO_LAYOUT_LIST;

  return (
    <div className="space-y-3" role="radiogroup" aria-label="Frame theme">
      <div className="flex flex-wrap gap-2">
        {classicOptions.map((t) => {
          const rows = getThemeRowCount(t.id);
          const disabled = rows > lockedRows;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={value === t.id}
              disabled={disabled}
              title={disabled ? `Requires ${rows} poses (you locked ${lockedRows})` : undefined}
              className="chip flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
              data-on={value === t.id}
              onClick={() => onChange(t.id)}
            >
              <span className="h-3 w-3 shrink-0 rounded-full border border-black/20" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
              {t.name}
            </button>
          );
        })}
        {dynamicTemplates.map((tpl) => {
          const rows = getThemeRowCount(tpl.slug);
          const disabled = rows > lockedRows;
          return (
            <button
              key={tpl.slug}
              type="button"
              role="radio"
              aria-checked={value === tpl.slug}
              disabled={disabled}
              title={disabled ? `Requires ${rows} poses (you locked ${lockedRows})` : undefined}
              className="chip flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
              data-on={value === tpl.slug}
              onClick={() => onChange(tpl.slug)}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                style={{ background: `linear-gradient(135deg, ${tpl.defaultBgColor}, ${tpl.defaultTextColor})` }}
              />
              {tpl.name}
            </button>
          );
        })}
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/50">
          Studio print layouts (A, B, C, D, F, J, L×2)
        </p>
        <div className="flex flex-wrap gap-2">
          {layoutOptions.map((t) => {
            const rows = getThemeRowCount(t.id);
            const disabled = rows > lockedRows;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={value === t.id}
                disabled={disabled}
                title={disabled ? `Requires ${rows} poses (you locked ${lockedRows})` : `${rows} pose${rows === 1 ? '' : 's'} per person`}
                className="chip flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
                data-on={value === t.id}
                onClick={() => onChange(t.id)}
              >
                <span className="h-3 w-3 shrink-0 rounded-full border border-black/25" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
                <span>{t.name}</span>
                <span className="font-mono text-[10px] opacity-65">{rows}p</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function FilterChips({ value, onChange }: { value: FilterId; onChange: (id: FilterId) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Filter">
      {FILTER_IDS.map((f) => (
        <button key={f} type="button" role="radio" aria-checked={value === f} className="chip" data-on={value === f} onClick={() => onChange(f)}>
          {FILTER_LABELS[f]}
        </button>
      ))}
    </div>
  );
}
