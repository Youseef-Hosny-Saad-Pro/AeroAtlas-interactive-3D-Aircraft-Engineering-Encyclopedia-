import { Search } from 'lucide-react';

export type AppSection = 'encyclopedia' | 'materials' | 'architecture' | 'drawings';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'encyclopedia', label: 'Encyclopedia' },
  { id: 'materials', label: 'Materials' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'drawings', label: 'Drawings' },
];

export function TopBar({ activeSection, onSelectSection, onOpenSearch }: TopBarProps) {
  return (
    <header className="h-12 shrink-0 bg-[#f8fafc] border-b border-[#cbd5e1] px-4 md:px-6 flex items-center justify-between gap-8 z-30">
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectSection('encyclopedia');
        }}
        className="text-base font-bold tracking-tight text-[#0f172a] whitespace-nowrap shrink-0"
      >
        AeroAtlas
      </a>

      <nav aria-label="Primary sections" className="hidden md:flex items-center gap-6">
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                active
                  ? 'text-[#0f3d6e] border-[#0f3d6e]'
                  : 'text-[#475569] border-transparent hover:text-[#0f172a]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#f8fafc] bg-[#0f3d6e] hover:bg-[#0c3159] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f3d6e]"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>
    </header>
  );
}
