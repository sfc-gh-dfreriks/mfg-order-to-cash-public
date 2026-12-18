import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, RotateCcw } from 'lucide-react';
import { useFilters, type CompanyMeta } from '@/hooks/useFilters';
import { STATIC } from '@/lib/api';
import { cn } from '@/lib/utils';

// Page filters, in the header next to the page title. Company code and fiscal year are what the server filters on;
// Region and SAP system are company attributes, so choosing one narrows the company selection and every page follows.
// The public build has snapshots for all companies or one company only, so it shows Company (single) and Product family.

const ATTRS: { key: keyof Omit<CompanyMeta, 'name'>; label: string }[] = [
  { key: 'region', label: 'Region' },
  { key: 'sapSystem', label: 'SAP' },
];

function useOutside(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);
  return ref;
}

function Dropdown({ label, summary, active, children }: { label: string; summary: string; active: boolean; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)}
        className={cn('flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] shadow-sm transition-colors',
          active ? 'border-sf-primary bg-sf-primary/10 text-sf-deeper' : 'border-gray-200 bg-white text-slate-700 hover:bg-gray-50')}>
        <span className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className="max-w-[110px] truncate font-medium">{summary}</span>
        <ChevronDown className="h-3 w-3 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 min-w-[220px] rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function Option({ label, checked, onClick, radio }: { label: string; checked: boolean; onClick: () => void; radio?: boolean }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-gray-50">
      <span className={cn('flex h-3.5 w-3.5 shrink-0 items-center justify-center border', radio ? 'rounded-full' : 'rounded-sm',
        checked ? 'border-sf-primary bg-sf-primary' : 'border-gray-300')}>
        {checked && <Check className="h-2.5 w-2.5 text-white" />}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function MultiSelect({ label, items, selected, setSelected, single }: {
  label: string; items: string[]; selected: string[]; setSelected: (v: string[]) => void; single?: boolean;
}) {
  const all = selected.length === items.length;
  const summary = all ? 'All' : selected.length === 0 ? 'None' : selected.length === 1 ? selected[0] : `${selected.length} of ${items.length}`;
  return (
    <Dropdown label={label} summary={summary} active={!all}>
      {(close) => (
        <>
          <div className="flex gap-3 border-b border-gray-100 px-2 pb-1.5 pt-1 text-[11px]">
            <button onClick={() => { setSelected([...items]); if (single) close(); }} className="text-sf-primary hover:underline">All</button>
            {!single && <button onClick={() => setSelected([])} className="text-sf-primary hover:underline">None</button>}
          </div>
          <div className="max-h-72 overflow-y-auto pt-1">
            {items.map((it) => (
              <Option key={it} label={it} radio={single} checked={single ? !all && selected[0] === it : selected.includes(it)}
                onClick={() => {
                  if (single) { setSelected([it]); close(); return; }
                  setSelected(selected.includes(it) ? selected.filter((s) => s !== it) : [...selected, it]);
                }} />
            ))}
          </div>
        </>
      )}
    </Dropdown>
  );
}

export default function FilterBar() {
  const f = useFilters();
  const [attr, setAttr] = useState<Record<string, string>>({});

  // Region / SAP system: select the companies that match every chosen attribute
  const pick = (key: string, value: string | null) => {
    const next = { ...attr };
    if (value === null) delete next[key]; else next[key] = value;
    setAttr(next);
    const match = f.companyMeta.filter((p) => ATTRS.every((a) => !next[a.key] || p[a.key] === next[a.key])).map((p) => p.name);
    f.setSelectedCompanies(Object.keys(next).length ? match : [...f.companies]);
  };
  // picking companies by hand clears the attribute shortcuts, so they never disagree with the company list
  const setCos = (v: string[]) => { setAttr({}); f.setSelectedCompanies(v); };
  const reset = () => { setAttr({}); f.setSelectedCompanies([...f.companies]); f.setSelectedCategories([...f.categories]); };
  const filtered = f.selectedCompanies.length !== f.companies.length || f.selectedCategories.length !== f.categories.length;

  if (f.loading && !f.companies.length) return null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {!STATIC && ATTRS.map((a) => {
        const values = [...new Set(f.companyMeta.map((p) => p[a.key]).filter(Boolean))].sort();
        return (
          <Dropdown key={a.key} label={a.label} summary={attr[a.key] ?? 'All'} active={!!attr[a.key]}>
            {(close) => (
              <>
                <Option radio label="All" checked={!attr[a.key]} onClick={() => { pick(a.key, null); close(); }} />
                {values.map((v) => <Option radio key={v} label={v} checked={attr[a.key] === v} onClick={() => { pick(a.key, v); close(); }} />)}
              </>
            )}
          </Dropdown>
        );
      })}
      <MultiSelect label="Company" items={f.companies} selected={f.selectedCompanies} setSelected={setCos} single={STATIC} />
      <MultiSelect label="Product family" items={f.categories} selected={f.selectedCategories} setSelected={f.setSelectedCategories} single={STATIC} />
      {filtered && (
        <button onClick={reset} title="Clear all filters"
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-gray-100 hover:text-slate-700">
          <RotateCcw className="h-3.5 w-3.5" />Reset
        </button>
      )}
    </div>
  );
}
