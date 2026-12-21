import { ChevronDown, ChevronUp, Focus, RotateCcw, Ruler, Scissors } from 'lucide-react';
import type { CameraPresetId, VisualizationMode } from '../core/types';

interface ViewportDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  vizMode: VisualizationMode;
  onChangeMode: (mode: VisualizationMode) => void;
  glassOpacity: number;
  onChangeGlassOpacity: (val: number) => void;
  explodeAmount: number;
  onChangeExplode: (val: number) => void;
  showLeftPylonSkin: boolean;
  onToggleLeftPylonSkin: () => void;
  showLoadPaths: boolean;
  onToggleLoadPaths: () => void;
  showLinks: boolean;
  onToggleLinks: () => void;
  sectionEnabled: boolean;
  onToggleSection: () => void;
  sectionX: number;
  onChangeSectionX: (val: number) => void;
  measureMode: boolean;
  onToggleMeasure: () => void;
  measureDistance: number | null;
  onCameraPreset: (preset: CameraPresetId) => void;
  onFocusSelected: () => void;
  onReset: () => void;
}

const MODES: Array<{ id: VisualizationMode; label: string }> = [
  { id: 'glass', label: 'Glass' },
  { id: 'solid', label: 'Solid' },
  { id: 'internal', label: 'Internal' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'highlight', label: 'Highlight' },
  { id: 'exploded', label: 'Exploded' },
  { id: 'isolated', label: 'Isolate' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'assembly', label: 'Assembly' },
];

export function ViewportDock(props: ViewportDockProps) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex flex-col items-center px-3 z-20">
      <button
        type="button"
        onClick={props.onToggleCollapsed}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#334155] bg-[#f8fafc] border border-[#cbd5e1] rounded shadow-xs hover:bg-[#f1f5f9] cursor-pointer"
      >
        {props.collapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        <span>{props.collapsed ? 'Show Controls' : 'Hide Controls'}</span>
      </button>

      {!props.collapsed && (
        <div className="pointer-events-auto w-full max-w-[800px] bg-[#f8fafc] border border-[#cbd5e1] rounded-md shadow-sm px-3 py-2 space-y-2">
          {/* Row 1: 9 Visualization Modes */}
          <div className="flex items-center gap-1 overflow-x-auto eng-scroll pb-0.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => props.onChangeMode(m.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.vizMode === m.id
                    ? 'bg-[#0f3d6e] text-white'
                    : 'bg-[#f1f5f9] text-[#334155] hover:bg-[#e2e8f0]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Row 2: Sliders & Engineering Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1.5 border-t border-[#e2e8f0] text-[11px]">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="flex items-center gap-1.5 text-[#334155]">
                <span className="whitespace-nowrap">Explode</span>
                <input
                  type="range"
                  aria-label="Exploded view separation"
                  min={0}
                  max={1}
                  step={0.02}
                  value={props.explodeAmount}
                  onChange={(e) => props.onChangeExplode(parseFloat(e.target.value))}
                  className="cad-slider w-20"
                />
                <span className="font-mono tabular-nums text-[#64748b] w-7">
                  {Math.round(props.explodeAmount * 100)}%
                </span>
              </label>

              <label className="flex items-center gap-1.5 text-[#334155]">
                <span className="whitespace-nowrap">Glass</span>
                <input
                  type="range"
                  aria-label="Glass skin opacity"
                  min={0.06}
                  max={0.65}
                  step={0.02}
                  value={props.glassOpacity}
                  onChange={(e) => props.onChangeGlassOpacity(parseFloat(e.target.value))}
                  className="cad-slider w-16"
                />
              </label>

              {props.sectionEnabled && (
                <label className="flex items-center gap-1.5 text-[#334155]">
                  <span>Slice X</span>
                  <input
                    type="range"
                    aria-label="Section clip X position"
                    min={-14}
                    max={14}
                    step={0.25}
                    value={props.sectionX}
                    onChange={(e) => props.onChangeSectionX(parseFloat(e.target.value))}
                    className="cad-slider w-20"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={props.onToggleLeftPylonSkin}
                className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  !props.showLeftPylonSkin
                    ? 'bg-[#e0ebf5] border-[#0f3d6e] text-[#0f3d6e]'
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                {props.showLeftPylonSkin ? 'Cutaway Skin' : 'Skin Hidden'}
              </button>

              <button
                type="button"
                onClick={props.onToggleLoadPaths}
                className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  props.showLoadPaths
                    ? 'bg-[#fef3c7] border-[#d97706] text-[#92400e]'
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                Load Paths
              </button>

              <button
                type="button"
                onClick={props.onToggleLinks}
                className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  props.showLinks
                    ? 'bg-[#e0ebf5] border-[#0f3d6e] text-[#0f3d6e]'
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                Links
              </button>

              <button
                type="button"
                onClick={props.onToggleSection}
                aria-label="Toggle section clipping"
                className={`p-1 rounded border cursor-pointer ${
                  props.sectionEnabled
                    ? 'bg-[#e0ebf5] border-[#0f3d6e] text-[#0f3d6e]'
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                }`}
                title="Section clip"
              >
                <Scissors className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={props.onToggleMeasure}
                aria-label="Toggle distance measurement tool"
                className={`p-1 rounded border cursor-pointer ${
                  props.measureMode
                    ? 'bg-[#fef3c7] border-[#d97706] text-[#92400e]'
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                }`}
                title="Measure distance (2 clicks)"
              >
                <Ruler className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={props.onFocusSelected}
                aria-label="Focus selected component"
                className="p-1 rounded border border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                title="Focus selected"
              >
                <Focus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={props.onReset}
                aria-label="Reset camera view"
                className="p-1 rounded border border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                title="Reset view"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Row 3: Quick Camera Presets + Measurement Readout */}
          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#475569]">
            <div className="flex items-center gap-1 overflow-x-auto eng-scroll">
              {(
                [
                  ['overview', 'Aircraft'],
                  ['pylon-iso', 'Pylon Iso'],
                  ['pylon-torque-box', 'Torque Box'],
                  ['pylon-side', 'Pylon Side'],
                  ['wing-top', 'Wing Top'],
                  ['front', 'Front'],
                ] as Array<[CameraPresetId, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onCameraPreset(id)}
                  className="px-2 py-0.5 text-[11px] text-[#475569] hover:text-[#0f3d6e] hover:bg-[#e2e8f0] rounded whitespace-nowrap cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
            {props.measureMode && (
              <span className="font-mono text-[11px] text-[#92400e] whitespace-nowrap shrink-0 tabular-nums">
                {props.measureDistance !== null
                  ? `≈ ${props.measureDistance.toFixed(2)} m (est.)`
                  : 'Click 2 points'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
