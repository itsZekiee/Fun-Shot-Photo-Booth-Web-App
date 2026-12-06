'use client';
import { THEME_LIST } from '@/lib/frames/themes';
import { FILTER_IDS, FILTER_LABELS, type DynamicFrameTemplate, type FilterId } from '@/lib/ids';

export function ThemeChips({
  value,
  onChange,
  dynamicTemplates = [],
}: {
  value: string;
  onChange: (id: string) => void;
  dynamicTemplates?: DynamicFrameTemplate[];
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Frame theme">
      {THEME_LIST.map((t) => (
        <button key={t.id} role="radio" aria-checked={value === t.id} className="chip flex items-center gap-2" data-on={value === t.id} onClick={() => onChange(t.id)}>
          <span className="h-3 w-3 rounded-full border border-black/20" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
          {t.name}
        </button>
      ))}
      {dynamicTemplates.map((tpl) => (
        <button
          key={tpl.slug}
          role="radio"
          aria-checked={value === tpl.slug}
          className="chip flex items-center gap-2"
          data-on={value === tpl.slug}
          onClick={() => onChange(tpl.slug)}
        >
          <span
            className="h-3 w-3 rounded-full border border-black/20"
            style={{ background: `linear-gradient(135deg, ${tpl.defaultBgColor}, ${tpl.defaultTextColor})` }}
          />
          {tpl.name}
        </button>
      ))}
    </div>
  );
}

export function FilterChips({ value, onChange }: { value: FilterId; onChange: (id: FilterId) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Filter">
      {FILTER_IDS.map((f) => (
        <button key={f} role="radio" aria-checked={value === f} className="chip" data-on={value === f} onClick={() => onChange(f)}>
          {FILTER_LABELS[f]}
        </button>
      ))}
    </div>
  );
}
