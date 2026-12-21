import { ChevronDown, ChevronRight, Eye, EyeOff, PanelLeftClose } from 'lucide-react';
import type { ManifestNode } from '../core/types';

interface NavigationTreeProps {
  root: ManifestNode;
  selectedId: string | null;
  expandedIds: Set<string>;
  hiddenIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onFocusPylon: () => void;
  onFocusTorqueBox: () => void;
  onClosePanel: () => void;
}

const STATUS_SHORT: Record<string, string> = {
  VERIFIED: 'VER',
  DOCUMENTED: 'DOC',
  EDUCATIONAL: 'EDU',
  ESTIMATED: 'EST',
  UNKNOWN: 'UNK',
};

function TreeNodeRow({
  node,
  depth,
  selectedId,
  expandedIds,
  hiddenIds,
  onToggleExpand,
  onSelect,
  onToggleVisibility,
}: {
  node: ManifestNode;
  depth: number;
  selectedId: string | null;
  expandedIds: Set<string>;
  hiddenIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
}) {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedId === node.id;
  const isHidden = hiddenIds.has(node.id);

  return (
    <li>
      <div
        className={`flex items-center gap-1 pr-1.5 py-1 rounded-sm transition-colors ${
          isSelected
            ? 'bg-[#e0ebf5] text-[#0f3d6e] font-semibold'
            : 'text-[#1e293b] hover:bg-[#e9eff5]'
        }`}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.short_name || node.name}`}
            onClick={() => onToggleExpand(node.id)}
            className="w-5 h-5 flex items-center justify-center shrink-0 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
          >
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-5 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={() => onSelect(node.id)}
          className="flex-1 min-w-0 text-left text-xs leading-snug truncate py-0.5 cursor-pointer"
          title={`${node.name} (${node.id})`}
        >
          {node.short_name || node.name}
        </button>

        <span className="text-[10px] font-mono text-[#64748b] tabular-nums shrink-0 mr-0.5">
          {STATUS_SHORT[node.status] || 'UNK'}
        </span>

        {node.geometry_key && (
          <button
            type="button"
            aria-label={`${isHidden ? 'Show' : 'Hide'} ${node.short_name || node.name}`}
            onClick={() => onToggleVisibility(node.id)}
            className={`w-5 h-5 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isHidden ? 'text-[#94a3b8]' : 'text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        )}
      </div>

      {hasChildren && isExpanded && (
        <ul className="space-y-0.5">
          {node.children!.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              expandedIds={expandedIds}
              hiddenIds={hiddenIds}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function NavigationTree({
  root,
  selectedId,
  expandedIds,
  hiddenIds,
  onToggleExpand,
  onSelect,
  onToggleVisibility,
  onFocusPylon,
  onFocusTorqueBox,
  onClosePanel,
}: NavigationTreeProps) {
  return (
    <aside
      aria-label="Engineering navigation tree"
      className="h-full w-full bg-[#f8fafc] border-r border-[#cbd5e1] flex flex-col overflow-hidden"
    >
      <div className="px-3.5 py-2.5 border-b border-[#cbd5e1] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-[#0f172a] truncate">Assembly Hierarchy</h2>
          <p className="text-[11px] text-[#64748b] truncate">Airbus A220 · ATA 54-50 Focus</p>
        </div>
        <button
          type="button"
          onClick={onClosePanel}
          aria-label="Collapse navigation panel"
          className="p-1 text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0] rounded cursor-pointer shrink-0"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 py-2 border-b border-[#e2e8f0] flex items-center gap-1.5 shrink-0 bg-[#f1f5f9]">
        <button
          type="button"
          onClick={onFocusPylon}
          className="flex-1 py-1.5 px-2 text-[11px] font-medium bg-[#f8fafc] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] whitespace-nowrap cursor-pointer"
        >
          Inspect Pylon
        </button>
        <button
          type="button"
          onClick={onFocusTorqueBox}
          className="flex-1 py-1.5 px-2 text-[11px] font-medium bg-[#f8fafc] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] whitespace-nowrap cursor-pointer"
        >
          Torque Box
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto eng-scroll p-2" aria-label="Aircraft components">
        <ul className="space-y-0.5">
          <TreeNodeRow
            node={root}
            depth={0}
            selectedId={selectedId}
            expandedIds={expandedIds}
            hiddenIds={hiddenIds}
            onToggleExpand={onToggleExpand}
            onSelect={onSelect}
            onToggleVisibility={onToggleVisibility}
          />
        </ul>
      </nav>
    </aside>
  );
}
