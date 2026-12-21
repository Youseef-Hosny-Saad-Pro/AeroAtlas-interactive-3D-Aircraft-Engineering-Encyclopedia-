import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { EngineeringRecord } from '../core/types';
import { searchRecords } from '../core/databaseManager';

interface SearchModalProps {
  open: boolean;
  records: Map<string, EngineeringRecord>;
  onClose: () => void;
  onSelect: (id: string) => void;
}

export function SearchModal({ open, records, onClose, onSelect }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    if (!query.trim()) {
      return Array.from(records.values())
        .slice(0, 12)
        .map((r) => ({
          component_id: r.component_id,
          name: r.name,
          category: r.category,
          subcategory: r.subcategory,
          status: r.verification_status,
          match_fields: [] as string[],
          score: 0,
        }));
    }
    return searchRecords(records, query).slice(0, 20);
  }, [records, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search engineering encyclopedia"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-[#0f172a]/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#f8fafc] border border-[#cbd5e1] rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#cbd5e1]">
          <Search className="w-4 h-4 text-[#64748b] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by component, ID, material, load, or process (e.g. FEMB, R1, Titanium)..."
            aria-label="Search query"
            className="flex-1 bg-transparent text-sm text-[#0f172a] placeholder:text-[#94a3b8] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#64748b] hover:text-[#0f172a] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto eng-scroll divide-y divide-[#e2e8f0]">
          {results.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#64748b]">
              No components match "{query}".
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.component_id}
                type="button"
                onClick={() => {
                  onSelect(r.component_id);
                  onClose();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-[#e0ebf5] flex items-center justify-between gap-4 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0f172a] truncate">{r.name}</div>
                  <div className="text-xs text-[#64748b] truncate">
                    <span className="font-mono">{r.component_id}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{r.subcategory}</span>
                    {r.match_fields.length > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#0f3d6e]">Matched: {r.match_fields.join(', ')}</span>
                      </>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-[#64748b] shrink-0">{r.status}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
