import { useState } from 'react';
import { ArrowUpRight, Focus, PanelRightClose } from 'lucide-react';
import type { EngineeringRecord, MaterialRecord } from '../core/types';

export type InspectorTab =
  | 'overview'
  | 'function'
  | 'parts'
  | 'materials'
  | 'manufacturing'
  | 'design'
  | 'loads'
  | 'connections'
  | 'drawings'
  | 'references'
  | 'related';

interface EngineeringPanelProps {
  record: EngineeringRecord | undefined;
  materialsMap: Map<string, MaterialRecord>;
  selectedId: string | null;
  onSelectComponent: (id: string) => void;
  onFocusSelected: () => void;
  onClosePanel: () => void;
  onOpenDrawingsTab?: () => void;
}

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'function', label: 'Function' },
  { id: 'parts', label: 'Parts' },
  { id: 'materials', label: 'Materials' },
  { id: 'manufacturing', label: 'Mfg' },
  { id: 'design', label: 'Design' },
  { id: 'loads', label: 'Loads' },
  { id: 'connections', label: 'Links' },
  { id: 'drawings', label: 'Drawings' },
  { id: 'references', label: 'Refs' },
  { id: 'related', label: 'Related' },
];

const STATUS_STYLE: Record<string, string> = {
  VERIFIED: 'text-[#166534]',
  DOCUMENTED: 'text-[#0f3d6e]',
  EDUCATIONAL: 'text-[#4338ca]',
  ESTIMATED: 'text-[#b45309]',
  UNKNOWN: 'text-[#64748b]',
};

export function EngineeringPanel({
  record,
  materialsMap,
  selectedId,
  onSelectComponent,
  onFocusSelected,
  onClosePanel,
}: EngineeringPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('overview');
  const [eduLevel, setEduLevel] = useState<'basic' | 'engineering' | 'advanced'>('engineering');

  return (
    <aside
      aria-label="Engineering documentation panel"
      className="h-full w-full bg-[#f8fafc] border-l border-[#cbd5e1] flex flex-col overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-[#cbd5e1] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <p className="text-[11px] font-mono text-[#64748b] tabular-nums truncate">
            {record ? `${record.component_id} · ${record.ata_chapter || 'ATA'}` : selectedId || 'Engineering Record'}
          </p>
          <h2 className="text-sm font-semibold text-[#0f172a] truncate">
            {record ? record.name : 'Select a Component'}
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {record && (
            <button
              type="button"
              onClick={onFocusSelected}
              aria-label="Focus camera on selected component"
              title="Focus camera"
              className="p-1 text-[#0f3d6e] hover:bg-[#e0ebf5] rounded cursor-pointer"
            >
              <Focus className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClosePanel}
            aria-label="Collapse documentation panel"
            className="p-1 text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0] rounded cursor-pointer"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!record ? (
        <div className="flex-1 p-5 flex flex-col justify-center gap-3 text-sm text-[#475569]">
          <p className="font-medium text-[#0f172a]">No engineering member selected</p>
          <p className="text-xs leading-relaxed">
            Click any structure directly inside the 3D glass aircraft or choose an assembly in the left navigation tree to inspect its materials, manufacturing process, structural load paths, and three-level engineering explanation.
          </p>
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectComponent('PROP-PYLON-L')}
              className="px-3 py-1.5 text-xs font-medium bg-[#0f3d6e] text-white rounded hover:bg-[#0c3159] cursor-pointer"
            >
              Open Engine Pylon
            </button>
            <button
              type="button"
              onClick={() => onSelectComponent('PROP-PYLON-L-FEMB')}
              className="px-3 py-1.5 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f172a] rounded hover:bg-[#e2e8f0] cursor-pointer"
            >
              Inspect FEMB
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="px-4 py-1.5 border-b border-[#e2e8f0] bg-[#f1f5f9] text-[11px] flex items-center gap-1.5 flex-wrap shrink-0">
            <span className={`font-semibold ${STATUS_STYLE[record.verification_status] || 'text-[#475569]'}`}>
              {record.verification_status}
            </span>
            <span aria-hidden="true" className="text-[#94a3b8]">·</span>
            <span className="text-[#475569] truncate">{record.component_type}</span>
          </div>

          <div
            role="tablist"
            aria-label="Component documentation sections"
            className="flex overflow-x-auto eng-scroll border-b border-[#cbd5e1] px-2 bg-[#f8fafc] shrink-0"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`px-2 py-2 text-[11px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'text-[#0f3d6e] border-[#0f3d6e]'
                    : 'text-[#64748b] border-transparent hover:text-[#0f172a]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto eng-scroll p-4 space-y-4 text-xs leading-relaxed text-[#334155]">
            {tab === 'overview' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#0f172a]">Purpose</h3>
                  <p>{record.engineering_description.purpose}</p>
                </section>

                <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0f172a] whitespace-nowrap">Textbook Explanation</h3>
                    <div className="flex items-center gap-0.5 bg-[#e2e8f0] p-0.5 rounded shrink-0">
                      {(['basic', 'engineering', 'advanced'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setEduLevel(lvl)}
                          className={`px-2 py-0.5 text-[10px] font-medium capitalize rounded-sm whitespace-nowrap cursor-pointer ${
                            eduLevel === lvl ? 'bg-[#f8fafc] text-[#0f3d6e] shadow-xs' : 'text-[#475569]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p>
                    {eduLevel === 'basic'
                      ? record.educational_content.basic_explanation
                      : eduLevel === 'engineering'
                        ? record.educational_content.engineering_explanation
                        : record.educational_content.advanced_explanation}
                  </p>
                  {eduLevel === 'advanced' && record.educational_content.key_equations && record.educational_content.key_equations.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {record.educational_content.key_equations.map((eq) => (
                        <div key={eq.label} className="p-2.5 bg-[#f1f5f9] border border-[#cbd5e1] rounded">
                          <div className="text-[11px] font-semibold text-[#0f172a]">{eq.label}</div>
                          <div className="font-mono text-xs text-[#0f3d6e] py-1 tabular-nums">{eq.expression}</div>
                          <div className="text-[11px] text-[#475569]">{eq.explanation}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <dl className="border-t border-[#e2e8f0] pt-3 space-y-2">
                  <div>
                    <dt className="text-[11px] text-[#64748b]">Location</dt>
                    <dd className="text-[#0f172a]">{record.aircraft_location}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#64748b]">Data Confidence</dt>
                    <dd className="text-[#0f172a]">{record.data_confidence}</dd>
                  </div>
                  {record.alternative_names.length > 0 && (
                    <div>
                      <dt className="text-[11px] text-[#64748b]">Alternative Names</dt>
                      <dd className="text-[#475569]">{record.alternative_names.join(' · ')}</dd>
                    </div>
                  )}
                </dl>
              </>
            )}

            {tab === 'function' && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#0f172a]">Primary Engineering Functions</h3>
                <ul className="space-y-1.5 list-disc pl-4">
                  {record.engineering_description.primary_functions.map((fn) => (
                    <li key={fn}>{fn}</li>
                  ))}
                </ul>
                <div className="border-t border-[#e2e8f0] pt-3 space-y-1">
                  <h4 className="text-xs font-semibold text-[#0f172a]">Engineering Significance</h4>
                  <p>{record.educational_content.engineering_significance}</p>
                </div>
              </section>
            )}

            {tab === 'parts' && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#0f172a]">Constituent Parts</h3>
                {record.constituent_parts.length === 0 ? (
                  <p className="text-[#64748b]">Leaf engineering component — inspect sub-details in Manufacturing and Design tabs.</p>
                ) : (
                  <div className="divide-y divide-[#e2e8f0] border-t border-b border-[#e2e8f0]">
                    {record.constituent_parts.map((part) => (
                      <div key={part.id} className="py-2.5 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#0f172a]">{part.name}</span>
                          <span className={`font-mono text-[10px] shrink-0 ${STATUS_STYLE[part.status] || 'text-[#64748b]'}`}>
                            {part.status}
                          </span>
                        </div>
                        <p className="text-[#475569]">{part.function}</p>
                        <p className="text-[11px] text-[#64748b]">
                          {part.material.designation} · {part.manufacturing_process}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'materials' && (
              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#0f172a]">Material Specifications</h3>
                {record.materials.map((m, idx) => {
                  const full = m.material_id ? materialsMap.get(m.material_id) : undefined;
                  return (
                    <div key={`${m.designation}-${idx}`} className="border-t border-[#e2e8f0] pt-2.5 first:border-t-0 first:pt-0 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-semibold text-[#0f172a]">{m.designation}</h4>
                        <span className={`font-mono text-[10px] shrink-0 ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                      </div>
                      <p className="text-[11px] text-[#64748b]">{m.type}</p>
                      {m.rationale && <p>{m.rationale}</p>}
                      {full && (
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11px] font-mono tabular-nums bg-[#f1f5f9] p-2 rounded">
                          {full.properties.density && (
                            <>
                              <dt className="text-[#64748b]">Density</dt>
                              <dd className="text-[#0f172a] text-right">{full.properties.density.value} {full.properties.density.unit}</dd>
                            </>
                          )}
                          {full.properties.youngs_modulus && (
                            <>
                              <dt className="text-[#64748b]">Modulus E</dt>
                              <dd className="text-[#0f172a] text-right">{full.properties.youngs_modulus.value} {full.properties.youngs_modulus.unit}</dd>
                            </>
                          )}
                          {full.properties.yield_strength && (
                            <>
                              <dt className="text-[#64748b]">Yield σy</dt>
                              <dd className="text-[#0f172a] text-right">{full.properties.yield_strength.value}</dd>
                            </>
                          )}
                          {full.properties.max_service_temp && (
                            <>
                              <dt className="text-[#64748b]">Max Temp</dt>
                              <dd className="text-[#0f172a] text-right">{full.properties.max_service_temp.value} {full.properties.max_service_temp.unit}</dd>
                            </>
                          )}
                        </dl>
                      )}
                    </div>
                  );
                })}
                <p className="text-[11px] text-[#64748b] border-t border-[#e2e8f0] pt-2">
                  Handbook reference values represent typical alloy classes, never unverified OEM specifications.
                </p>
              </section>
            )}

            {tab === 'manufacturing' && (
              <section className="space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#0f172a] mb-1">Manufacturing Processes</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    {record.manufacturing.processes.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
                <div className="border-t border-[#e2e8f0] pt-2.5">
                  <h3 className="text-xs font-semibold text-[#0f172a] mb-1">Joining Methods</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    {record.manufacturing.joining_methods.map((j) => <li key={j}>{j}</li>)}
                  </ul>
                </div>
                {record.manufacturing.quality_inspection && record.manufacturing.quality_inspection.length > 0 && (
                  <div className="border-t border-[#e2e8f0] pt-2.5">
                    <h3 className="text-xs font-semibold text-[#0f172a] mb-1">Quality / NDT Inspection</h3>
                    <ul className="list-disc pl-4 space-y-1">
                      {record.manufacturing.quality_inspection.map((q) => <li key={q}>{q}</li>)}
                    </ul>
                  </div>
                )}
                <p className="border-t border-[#e2e8f0] pt-2.5 text-[#475569]">{record.manufacturing.notes}</p>
              </section>
            )}

            {tab === 'design' && (
              <section className="space-y-2.5">
                <div>
                  <h3 className="text-xs font-semibold text-[#0f172a]">Structural Role</h3>
                  <p>{record.engineering_properties.structural_role}</p>
                </div>
                {record.engineering_properties.design_philosophy && (
                  <div className="border-t border-[#e2e8f0] pt-2.5">
                    <h3 className="text-xs font-semibold text-[#0f172a]">Design Philosophy</h3>
                    <p>{record.engineering_properties.design_philosophy}</p>
                  </div>
                )}
                {record.engineering_properties.critical_failure_modes && (
                  <div className="border-t border-[#e2e8f0] pt-2.5">
                    <h3 className="text-xs font-semibold text-[#0f172a] mb-1">Critical Failure Modes</h3>
                    <ul className="list-disc pl-4 space-y-1">
                      {record.engineering_properties.critical_failure_modes.map((f) => <li key={f}>{f}</li>)}
                    </ul>
                  </div>
                )}
                <div className="border-t border-[#e2e8f0] pt-2.5 space-y-1 text-[11px] text-[#64748b]">
                  <p><strong className="text-[#0f172a]">Dimensions:</strong> {record.engineering_properties.dimensions_note}</p>
                  <p><strong className="text-[#0f172a]">Mass:</strong> {record.engineering_properties.mass_note}</p>
                </div>
              </section>
            )}

            {tab === 'loads' && (
              <section className="space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#0f172a] mb-1">Primary Load Types</h3>
                  <p className="text-[#475569]">{record.engineering_properties.load_types.join(' · ')}</p>
                </div>
                {record.load_paths.length > 0 && (
                  <div className="border-t border-[#e2e8f0] pt-2.5 space-y-2">
                    <h3 className="text-xs font-semibold text-[#0f172a]">Documented / Conceptual Load Paths</h3>
                    {record.load_paths.map((lp, idx) => (
                      <div key={idx} className="p-2.5 bg-[#f1f5f9] rounded border border-[#cbd5e1] space-y-1">
                        <div className="flex justify-between font-mono text-[10px]">
                          <span className="text-[#0f3d6e] font-semibold">{lp.load_type}</span>
                          <span className={STATUS_STYLE[lp.status]}>{lp.status}</span>
                        </div>
                        <p>{lp.description}</p>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-[#64748b]">
                  Toggle <strong>Load Paths</strong> in the bottom dock to display conceptual engine-to-wing force transfer vectors in 3D.
                </p>
              </section>
            )}

            {tab === 'connections' && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#0f172a]">Structural Connections & Interfaces</h3>
                {record.connections.length === 0 ? (
                  <p className="text-[#64748b]">No direct connection links recorded yet for this leaf element.</p>
                ) : (
                  <div className="divide-y divide-[#e2e8f0] border-t border-b border-[#e2e8f0]">
                    {record.connections.map((c, idx) => (
                      <div key={`${c.target_id}-${idx}`} className="py-2.5 space-y-1">
                        <button
                          type="button"
                          onClick={() => onSelectComponent(c.target_id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#0f3d6e] hover:underline cursor-pointer"
                        >
                          <span>{c.target_name}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                        <p className="text-[11px] text-[#64748b]">
                          {c.interface_type} · {c.status}
                          {c.load_transfer?.length ? ` · ${c.load_transfer.join(', ')}` : ''}
                        </p>
                        <p>{c.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'drawings' && (
              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-[#0f172a]">Reference Engineering Illustrations</h3>
                {(!record.drawings || record.drawings.length === 0) ? (
                  <p className="text-[#64748b]">No dedicated reference drawing attached to this record. Open the top Drawings tab for A220 Figures 3 & 4.</p>
                ) : (
                  record.drawings.map((d) => (
                    <figure key={d.figure_code} className="space-y-1.5 border border-[#cbd5e1] rounded p-2 bg-white">
                      <img
                        src={d.asset_path}
                        alt={d.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto rounded-sm bg-white"
                      />
                      <figcaption className="space-y-0.5 text-[11px]">
                        <div className="font-semibold text-[#0f172a]">{d.title}</div>
                        <div className="font-mono text-[#64748b]">{d.figure_code}</div>
                        <p className="text-[#475569]">{d.caption}</p>
                      </figcaption>
                    </figure>
                  ))
                )}
              </section>
            )}

            {tab === 'references' && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#0f172a]">Technical References</h3>
                <div className="divide-y divide-[#e2e8f0] border-t border-b border-[#e2e8f0]">
                  {record.references.map((r) => (
                    <div key={r.id} className="py-2 space-y-0.5">
                      <div className="font-semibold text-[#0f172a]">{r.title}</div>
                      <div className="text-[11px] text-[#64748b]">{r.type} · {r.source}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tab === 'related' && (
              <section className="space-y-3">
                {record.hierarchy.parent_id && (
                  <div>
                    <h3 className="text-[11px] text-[#64748b] mb-1">Parent Assembly</h3>
                    <button
                      type="button"
                      onClick={() => onSelectComponent(record.hierarchy.parent_id!)}
                      className="inline-flex items-center gap-1 font-semibold text-[#0f3d6e] hover:underline cursor-pointer"
                    >
                      <span>{record.hierarchy.parent_id}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
                {record.hierarchy.children.length > 0 && (
                  <div className="border-t border-[#e2e8f0] pt-2.5">
                    <h3 className="text-[11px] text-[#64748b] mb-1.5">Child Components ({record.hierarchy.children.length})</h3>
                    <div className="flex flex-col gap-1 items-start">
                      {record.hierarchy.children.map((cid) => (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onSelectComponent(cid)}
                          className="font-mono text-[11px] text-[#0f3d6e] hover:underline cursor-pointer"
                        >
                          {cid}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="border-t border-[#e2e8f0] pt-2.5">
                  <h3 className="text-[11px] text-[#64748b] mb-1">Related Aircraft Systems</h3>
                  <p>{record.related_systems.join(' · ')}</p>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
