import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { AircraftManifest, MaterialRecord } from '../core/types';

export function MaterialsView({ materials }: { materials: MaterialRecord[] }) {
  const [query, setQuery] = useState('');
  const filtered = materials.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.notes.toLowerCase().includes(q)
    );
  });

  return (
    <main className="flex-1 overflow-y-auto eng-scroll bg-[#f8fafc] p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#cbd5e1] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0f172a] tracking-tight">
              Aerospace Materials Database
            </h1>
            <p className="text-sm text-[#475569] mt-1 max-w-2xl">
              Representative handbook property ranges (MMPDS / ASM / CMH-17) used for educational reference. Individual component grades remain flagged until backed by OEM documentation.
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter alloys, CFRP, seals..."
            aria-label="Filter materials database"
            className="px-3 py-2 text-sm bg-white border border-[#cbd5e1] rounded-md w-full md:w-72 focus-visible:outline-2 focus-visible:outline-[#0f3d6e]"
          />
        </div>

        <div className="overflow-x-auto border border-[#cbd5e1] rounded-md bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f1f5f9] border-b border-[#cbd5e1] text-[#334155]">
                <th className="py-2.5 px-3 font-semibold">Material / Class</th>
                <th className="py-2.5 px-3 font-semibold">Category</th>
                <th className="py-2.5 px-3 font-semibold text-right">Density</th>
                <th className="py-2.5 px-3 font-semibold text-right">Modulus E</th>
                <th className="py-2.5 px-3 font-semibold text-right">Yield σy</th>
                <th className="py-2.5 px-3 font-semibold text-right">Max Temp</th>
                <th className="py-2.5 px-3 font-semibold">Typical Processes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((m) => (
                <tr key={m.material_id} className="hover:bg-[#f8fafc] align-top">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-[#0f172a]">{m.name}</div>
                    <div className="text-[11px] font-mono text-[#64748b] mt-0.5">{m.material_id}</div>
                    <p className="text-[11px] text-[#475569] mt-1 max-w-sm">{m.notes}</p>
                  </td>
                  <td className="py-3 px-3 text-[#475569] whitespace-nowrap">{m.category}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f172a] whitespace-nowrap">
                    {m.properties.density ? `${m.properties.density.value} ${m.properties.density.unit}` : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f172a] whitespace-nowrap">
                    {m.properties.youngs_modulus ? `${m.properties.youngs_modulus.value} ${m.properties.youngs_modulus.unit}` : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f172a] whitespace-nowrap">
                    {m.properties.yield_strength ? m.properties.yield_strength.value : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f172a] whitespace-nowrap">
                    {m.properties.max_service_temp ? `${m.properties.max_service_temp.value} ${m.properties.max_service_temp.unit}` : '—'}
                  </td>
                  <td className="py-3 px-3 text-[#475569] max-w-xs">
                    {m.applicable_processes.join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

export function ArchitectureView({
  manifest,
  componentCount,
}: {
  manifest: AircraftManifest;
  componentCount: number;
}) {
  return (
    <main className="flex-1 overflow-y-auto eng-scroll bg-[#f8fafc] p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="border-b border-[#cbd5e1] pb-4">
          <h1 className="text-2xl font-bold text-[#0f172a] tracking-tight">
            System Architecture & Standards
          </h1>
          <p className="text-sm text-[#475569] mt-1 max-w-3xl">
            Every independently identifiable aircraft component pairs one modular Three.js geometry file (<span className="font-mono text-xs">*.geometry.js</span>) with one structured JSON engineering record (<span className="font-mono text-xs">*.data.json</span>), dynamically assembled from <span className="font-mono text-xs">aircraft.manifest.json</span>.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-[#cbd5e1] pb-6">
          <div>
            <h2 className="text-xs font-semibold text-[#64748b]">Loaded Modular Pairs</h2>
            <p className="text-3xl font-bold text-[#0f3d6e] font-mono tabular-nums mt-1">{componentCount}</p>
            <p className="text-xs text-[#475569] mt-1">Independent geometry + JSON pairs active in the live 3D scene.</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#64748b]">Coordinate Convention</h2>
            <dl className="text-xs text-[#334155] space-y-1 mt-1 font-mono tabular-nums">
              <div>{manifest.coordinate_convention.x}</div>
              <div>{manifest.coordinate_convention.y}</div>
              <div>{manifest.coordinate_convention.z}</div>
            </dl>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#64748b]">Scale & Accuracy</h2>
            <p className="text-xs text-[#334155] mt-1 leading-relaxed">
              Geometry scale: <strong>{manifest.coordinate_convention.scale_status}</strong> ({manifest.coordinate_convention.units}). Full 12-deliverable specification lives in <span className="font-mono">documentation/system-architecture/ARCHITECTURE.md</span>.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#0f172a]">16 Primary Aircraft Categories</h2>
          <div className="overflow-x-auto border border-[#cbd5e1] rounded-md bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f1f5f9] border-b border-[#cbd5e1] text-[#334155]">
                  <th className="py-2 px-3 font-semibold w-12">#</th>
                  <th className="py-2 px-3 font-semibold">Category</th>
                  <th className="py-2 px-3 font-semibold">ATA</th>
                  <th className="py-2 px-3 font-semibold">Scope</th>
                  <th className="py-2 px-3 font-semibold">Prototype Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {manifest.primary_categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#f8fafc]">
                    <td className="py-2 px-3 font-mono tabular-nums text-[#64748b]">{String(cat.number).padStart(2, '0')}</td>
                    <td className="py-2 px-3 font-semibold text-[#0f172a]">{cat.name}</td>
                    <td className="py-2 px-3 font-mono text-[#475569]">{cat.ata_chapter}</td>
                    <td className="py-2 px-3 text-[#475569]">{cat.description}</td>
                    <td className={`py-2 px-3 font-medium whitespace-nowrap ${
                      cat.modeled_status === 'Detailed Prototype'
                        ? 'text-[#0f3d6e]'
                        : cat.modeled_status === 'Structural Digital Twin'
                          ? 'text-[#166534]'
                          : 'text-[#64748b]'
                    }`}>
                      {cat.modeled_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

export function DrawingsView({ onJumpToComponent }: { onJumpToComponent: (id: string) => void }) {
  const fig3Links = [
    ['PROP-PYLON-L-FCSB', 'FCSB'],
    ['PROP-PYLON-L-FEMB', 'FEMB'],
    ['PROP-PYLON-L-FFAS', 'Forward Fairing Attach'],
    ['PROP-PYLON-L-TBOX', 'Torque Box'],
    ['PROP-PYLON-L-SKIN-L', 'Side Skin'],
    ['PROP-PYLON-L-FIRESD', 'Fire Seal Depressor'],
    ['PROP-PYLON-L-AEMF', 'AEMF'],
    ['PROP-PYLON-L-HEATSHIELD', 'Heat Shield Panel'],
    ['PROP-PYLON-L-SEAL', 'Pylon-to-Wing Seal'],
  ];
  const fig4Links = [
    ['PROP-PYLON-L-FEMB', 'FEMB'],
    ['PROP-PYLON-L-FRM1', 'Frame 1'],
    ['PROP-PYLON-L-FRM2', 'Frame 2'],
    ['PROP-PYLON-L-FRM3', 'Frame 3'],
    ['PROP-PYLON-L-MIDBF', 'Mid Bulkhead'],
    ['PROP-PYLON-L-USWEB', 'Upper Spar Web'],
    ['PROP-PYLON-L-USCHORD', 'Upper Spar Chord'],
    ['PROP-PYLON-L-LSWEB', 'Lower Spar Web'],
    ['PROP-PYLON-L-SKIN-R', 'Right Side Skin'],
    ['PROP-PYLON-L-FIT-R1', 'Fitting R1'],
    ['PROP-PYLON-L-FIT-R34', 'Fittings R3 & R4'],
    ['PROP-PYLON-L-LINK-R78', 'R7 & R8 Links'],
    ['PROP-PYLON-L-AEMB', 'AEMB'],
    ['PROP-PYLON-L-AEMF', 'AEMF'],
    ['PROP-PYLON-L-AFTBLK', 'Aft Bulkhead'],
    ['PROP-PYLON-L-FIT-R2', 'Fitting R2'],
  ];

  const fig5Links = [
    ['PROP-PYLON-L-FIT-R1', 'R1 Fitting & Link'],
    ['PROP-PYLON-L-FIT-R1', 'R1 Fuse / Non-Fuse Pins'],
    ['PROP-PYLON-L-FIT-R34', 'R3 & R4 Fittings'],
    ['PROP-PYLON-L-LINK-R78', 'R7 & R8 Fitting Links'],
    ['PROP-PYLON-L-FIT-R2', 'R2 Fitting & Diagonal Brace'],
    ['PROP-PYLON-L-AFTBLK', 'Aft Bulkhead'],
    ['PROP-PYLON-L-USWEB', 'Upper Spar Web'],
  ];

  const fig6Links = [
    ['PROP-PYLON-L-FEMB', 'FEMB (A)'],
    ['PROP-PYLON-L-FEMB', 'FCSB Flange & Tie Rods'],
    ['PROP-PYLON-L-FEMB', 'Tension Bolts 4x (C)'],
    ['PROP-PYLON-L-AEMF', 'AEMF (B)'],
    ['PROP-PYLON-L-AEMF', 'Mount Hardware 4x (D)'],
    ['PROP-PYLON-L-FCSB', 'FCSB Beam'],
    ['PROP-PYLON-L-AEMB', 'AEMB'],
  ];

  const fig7Links = [
    ['PROP-PYLON-L-FCSB', 'FCSB Beam'],
    ['PROP-PYLON-L-FCSB', 'Thumbnail Fairing'],
    ['PROP-PYLON-L-FCSB', 'FCSB Tie Rods'],
    ['PROP-PYLON-L-FCSB', 'Inlet Cowling Sling Point'],
    ['PROP-PYLON-L-FCSB', 'Fan Cowling Hinge Fittings'],
    ['PROP-PYLON-L-FEMB', 'FEMB Anchor Bulkhead'],
  ];

  const fig9Links = [
    ['PROP-PYLON-L-FRM2', 'Frame 2'],
    ['PROP-PYLON-L-FRM3', 'Frame 3'],
    ['PROP-PYLON-L-SYSIF', 'Wet Bay & Drain'],
    ['PROP-PYLON-L-SYSIF', 'Engine Feed & Motive Flow'],
    ['PROP-PYLON-L-SYSIF', 'Fuel Line Shroud'],
    ['PROP-PYLON-L-SYSIF', 'T-Fitting & Drain Line'],
    ['PROP-PYLON-L-SYSIF', 'Flame Arrestor'],
    ['PROP-PYLON-L-SYSIF', 'Overboard Drain'],
    ['PROP-PYLON-L-SYSIF', 'Condensation Drains'],
  ];

  return (
    <main className="flex-1 overflow-y-auto eng-scroll bg-[#f8fafc] p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="border-b border-[#cbd5e1] pb-4">
          <h1 className="text-2xl font-bold text-[#0f172a] tracking-tight">
            A220 Engine Pylon Reference Drawings (ATA 54-50)
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Provided technical illustrations used to structure the modular Engine Pylon digital twin. Click any callout below to jump straight to that component in the 3D viewport.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 3: Pylon Overview</h2>
              <span className="font-mono text-xs text-[#64748b]">CS1_CS3_5440_001</span>
            </div>
            <img
              src="/assets/aistudio/image_a2762268.png"
              alt="Airbus A220 ATA 54-50 Figure 3 Pylon illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig3Links.map(([id, label]) => (
                <button
                  key={`${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>

          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 4: Pylon Torque Box</h2>
              <span className="font-mono text-xs text-[#64748b]">Left Skin Removed</span>
            </div>
            <img
              src="/assets/aistudio/image_8c3994ae.png"
              alt="Airbus A220 ATA 54-50 Figure 4 Pylon Torque Box cutaway illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig4Links.map(([id, label]) => (
                <button
                  key={`${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>

          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 5: Pylon-To-Wing Attachments</h2>
              <span className="font-mono text-xs text-[#64748b]">Fuse Pins · R1/R7/R8 · R2 Brace</span>
            </div>
            <img
              src="/assets/aistudio/image_2a158303.png"
              alt="Airbus A220 ATA 54-50 Figure 5 Pylon-To-Wing Attachments illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig5Links.map(([id, label]) => (
                <button
                  key={`fig5-${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>

          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 6: Engine Mounts</h2>
              <span className="font-mono text-xs text-[#64748b]">FEMB (A/C) · AEMF (B/D)</span>
            </div>
            <img
              src="/assets/aistudio/image_294a6a10.png"
              alt="Airbus A220 ATA 54-50 Figure 6 Engine Mounts illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig6Links.map(([id, label]) => (
                <button
                  key={`fig6-${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>

          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 7: Fan Cowling Support Beam</h2>
              <span className="font-mono text-xs text-[#64748b]">FCSB · Tie Rods · Thumbnail Fairing</span>
            </div>
            <img
              src="/assets/aistudio/image_796add8e.png"
              alt="Airbus A220 ATA 54-50 Figure 7 Fan Cowling Support Beam illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig7Links.map(([id, label]) => (
                <button
                  key={`fig7-${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>

          <figure className="bg-white border border-[#cbd5e1] rounded-md p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0f172a]">Figure 9: Fuel Line, Wet Bay, and Torque Box Drainage</h2>
              <span className="font-mono text-xs text-[#64748b]">Shroud · T-Fitting · Flame Arrestor</span>
            </div>
            <img
              src="/assets/aistudio/image_d0ae525c.png"
              alt="Airbus A220 ATA 54-50 Figure 9 Fuel Line, Wet Bay, and Torque Box Drainage illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded bg-white border border-[#e2e8f0]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fig9Links.map(([id, label]) => (
                <button
                  key={`fig9-${id}-${label}`}
                  type="button"
                  onClick={() => onJumpToComponent(id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#f1f5f9] border border-[#cbd5e1] text-[#0f3d6e] rounded hover:bg-[#e0ebf5] cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </figure>
        </div>
      </div>
    </main>
  );
}
