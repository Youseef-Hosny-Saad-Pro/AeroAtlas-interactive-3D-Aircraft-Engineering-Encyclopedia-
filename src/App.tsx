import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import manifestRaw from './aircraft/A220/aircraft.manifest.json';
import materialsRaw from '../database/material-database.json';
import type { AircraftManifest, CameraPresetId, EngineeringRecord, MaterialRecord, VisualizationMode } from './core/types';
import { flattenManifest, getAncestorIds } from './core/treeUtils';
import { ComponentLoader } from './core/componentLoader';
import { AircraftEngine } from './core/aircraftEngine';
import { TopBar, type AppSection } from './components/TopBar';
import { NavigationTree } from './components/NavigationTree';
import { EngineeringPanel } from './components/EngineeringPanel';
import { ViewportDock } from './components/ViewportDock';
import { ArchitectureView, DrawingsView, MaterialsView } from './components/ReferenceViews';
import { SearchModal } from './components/SearchModal';

const manifest = manifestRaw as AircraftManifest;
const materialsList = (materialsRaw.materials || []) as MaterialRecord[];

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<AircraftEngine | null>(null);
  const loaderRef = useRef(new ComponentLoader());

  const [section, setSection] = useState<AppSection>('encyclopedia');
  const [searchOpen, setSearchOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const [rightOpen, setRightOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [records, setRecords] = useState<Map<string, EngineeringRecord>>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>('PROP-PYLON-L');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [loadedStats, setLoadedStats] = useState({ loaded: 0, total: 0 });
  const [contextLost, setContextLost] = useState(false);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['ACFT-A220', 'PROP-ROOT', 'PROP-PYLON-L', 'PROP-PYLON-L-TBOX'])
  );
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());

  const [vizMode, setVizMode] = useState<VisualizationMode>('glass');
  const [glassOpacity, setGlassOpacity] = useState(0.2);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [showLeftPylonSkin, setShowLeftPylonSkin] = useState(false);
  const [showLoadPaths, setShowLoadPaths] = useState(false);
  const [showLinks, setShowLinks] = useState(false);
  const [sectionEnabled, setSectionEnabled] = useState(false);
  const [sectionX, setSectionX] = useState(0);
  const [measureMode, setMeasureMode] = useState(false);
  const [measureDistance, setMeasureDistance] = useState<number | null>(null);

  const materialsMap = useMemo(() => {
    const map = new Map<string, MaterialRecord>();
    for (const m of materialsList) map.set(m.material_id, m);
    return map;
  }, []);

  const flatNodes = useMemo(() => flattenManifest(manifest.root), []);
  const geomCount = useMemo(() => flatNodes.filter((n) => Boolean(n.geometry_key)).length, [flatNodes]);

  // Synchronized component selection helper (used by Tree, 3D raycast, Search, and Drawings)
  const handleSelectComponent = useCallback((id: string | null, shouldFocus = false) => {
    setSelectedId(id);
    if (id) {
      const ancestors = getAncestorIds(manifest.root, id);
      if (ancestors.length > 0) {
        setExpandedIds((prev) => {
          const next = new Set(prev);
          for (const a of ancestors) next.add(a);
          return next;
        });
      }
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setRightOpen(true);
      }
    }
    engineRef.current?.selectComponent(id, shouldFocus);
  }, []);

  const selectRef = useRef(handleSelectComponent);
  selectRef.current = handleSelectComponent;

  // Mount Three.js engine once cleanly (never re-init on React HUD state updates)
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    const engine = new AircraftEngine(el, {
      onSelectComponent: (id) => selectRef.current(id, false),
      onHoverComponent: (id) => setHoveredId(id),
      onLoadedCount: (loaded, total) => {
        if (!cancelled) setLoadedStats({ loaded, total });
      },
      onMeasureUpdate: (dist) => setMeasureDistance(dist),
      onContextLost: () => setContextLost(true),
    });
    engineRef.current = engine;

    // Dynamically load all independent JSON records and geometry modules from manifest
    loaderRef.current.loadAllData(flatNodes).then((loadedRecords) => {
      if (cancelled) return;
      setRecords(loadedRecords);
      engine.loadAircraft(manifest, loadedRecords).then(() => {
        if (!cancelled) {
          engine.selectComponent('PROP-PYLON-L', false);
        }
      });
    });

    return () => {
      cancelled = true;
      engine.dispose();
      engineRef.current = null;
    };
  }, [flatNodes]);

  // Keyboard shortcuts (H = toggle dock, Cmd/Ctrl+K = search)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Collapse side panels cleanly when viewport drops below desktop width
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1024) {
        setLeftOpen(false);
        setRightOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const selectedRecord = selectedId ? records.get(selectedId) : undefined;
  const hoveredRecord = hoveredId ? records.get(hoveredId) : undefined;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleVisibility = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      engineRef.current?.setHiddenIds(next);
      return next;
    });
  };

  const handleModeChange = (mode: VisualizationMode) => {
    setVizMode(mode);
    engineRef.current?.setVisualizationMode(mode);
    if (mode === 'exploded' && explodeAmount < 0.15) {
      setExplodeAmount(0.65);
    }
  };

  const handleExplodeChange = (val: number) => {
    setExplodeAmount(val);
    engineRef.current?.setExplodeAmount(val);
  };

  const handleGlassOpacity = (val: number) => {
    setGlassOpacity(val);
    engineRef.current?.setGlassOpacity(val);
  };

  const handleToggleLeftSkin = () => {
    setShowLeftPylonSkin((prev) => {
      const next = !prev;
      engineRef.current?.setLeftPylonSkinVisible(next);
      return next;
    });
  };

  const handleToggleLoadPaths = () => {
    setShowLoadPaths((prev) => {
      const next = !prev;
      engineRef.current?.setOverlays(next, showLinks);
      return next;
    });
  };

  const handleToggleLinks = () => {
    setShowLinks((prev) => {
      const next = !prev;
      engineRef.current?.setOverlays(showLoadPaths, next);
      return next;
    });
  };

  const handleToggleSection = () => {
    setSectionEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setSectionClip(next, sectionX);
      return next;
    });
  };

  const handleSectionX = (val: number) => {
    setSectionX(val);
    engineRef.current?.setSectionClip(sectionEnabled, val);
  };

  const handleToggleMeasure = () => {
    setMeasureMode((prev) => {
      const next = !prev;
      engineRef.current?.setMeasureMode(next);
      return next;
    });
  };

  const handleCameraPreset = (preset: CameraPresetId) => {
    engineRef.current?.setCameraPreset(preset);
  };

  const handleFocusSelected = () => {
    if (selectedId) engineRef.current?.focusComponent(selectedId);
  };

  const handleReset = () => {
    setExplodeAmount(0);
    setVizMode('glass');
    setSectionEnabled(false);
    engineRef.current?.setExplodeAmount(0);
    engineRef.current?.setVisualizationMode('glass');
    engineRef.current?.setSectionClip(false, 0);
    engineRef.current?.setCameraPreset('overview');
  };

  const jumpToComponentFromOverlay = (id: string) => {
    setSection('encyclopedia');
    setTimeout(() => handleSelectComponent(id, true), 40);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#dfe6ee] text-[#0f172a]">
      <TopBar
        activeSection={section}
        onSelectSection={setSection}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Mobile section switcher */}
      <div className="md:hidden flex items-center gap-1 px-3 py-1.5 bg-[#f1f5f9] border-b border-[#cbd5e1] overflow-x-auto">
        {(['encyclopedia', 'materials', 'architecture', 'drawings'] as AppSection[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSection(s)}
            className={`px-2.5 py-1 text-xs font-medium capitalize rounded whitespace-nowrap cursor-pointer ${
              section === s ? 'bg-[#0f3d6e] text-white' : 'text-[#475569]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Main workspace stays mounted so Three.js canvas never tears down on tab switch */}
      <div className={`flex-1 min-h-0 flex relative ${section === 'encyclopedia' ? '' : 'hidden'}`}>
        {/* Left Navigation Tree Drawer */}
        {leftOpen && (
          <div className="w-[264px] shrink-0 h-full z-20 absolute md:relative left-0 top-0 bottom-0 shadow-md md:shadow-none">
            <NavigationTree
              root={manifest.root}
              selectedId={selectedId}
              expandedIds={expandedIds}
              hiddenIds={hiddenIds}
              onToggleExpand={toggleExpand}
              onSelect={(id) => handleSelectComponent(id, true)}
              onToggleVisibility={toggleVisibility}
              onFocusPylon={() => handleSelectComponent('PROP-PYLON-L', true)}
              onFocusTorqueBox={() => handleSelectComponent('PROP-PYLON-L-TBOX', true)}
              onClosePanel={() => setLeftOpen(false)}
            />
          </div>
        )}

        {/* Center 3D Viewport */}
        <main
          className="flex-1 min-w-0 h-full relative overflow-hidden bg-[#dfe6ee]"
          data-selected-id={selectedId || ''}
          data-viz-mode={vizMode}
          data-loaded-count={`${loadedStats.loaded}/${loadedStats.total}`}
        >
          <div ref={mountRef} className="w-full h-full" data-testid="aircraft-canvas-container" />

          {/* Minimal top-left panel reopen + component readout */}
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 z-20">
            {!leftOpen && (
              <button
                type="button"
                onClick={() => setLeftOpen(true)}
                aria-label="Open assembly hierarchy"
                className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#f8fafc] border border-[#cbd5e1] text-[#0f172a] rounded shadow-xs hover:bg-[#f1f5f9] cursor-pointer"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tree</span>
              </button>
            )}
            <div className="bg-[#f8fafc]/95 border border-[#cbd5e1] rounded px-3 py-1.5 text-xs shadow-xs">
              <div className="font-semibold text-[#0f172a]">
                {hoveredRecord ? hoveredRecord.name : selectedRecord ? selectedRecord.short_name || selectedRecord.name : 'Airbus A220 Glass Digital Twin'}
              </div>
              <div className="text-[11px] font-mono text-[#64748b] tabular-nums">
                {loadedStats.total > 0
                  ? `${loadedStats.loaded}/${loadedStats.total} modules · ${vizMode}`
                  : 'Loading modular assemblies…'}
              </div>
            </div>
          </div>

          {!rightOpen && (
            <button
              type="button"
              onClick={() => setRightOpen(true)}
              aria-label="Open engineering documentation panel"
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#f8fafc] border border-[#cbd5e1] text-[#0f172a] rounded shadow-xs hover:bg-[#f1f5f9] cursor-pointer"
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Details</span>
            </button>
          )}

          {contextLost && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#dfe6ee]/95 z-40 p-6 text-center">
              <div className="max-w-sm bg-[#f8fafc] border border-[#cbd5e1] rounded-md p-5 space-y-2">
                <h2 className="text-sm font-semibold text-[#0f172a]">WebGL context paused</h2>
                <p className="text-xs text-[#475569]">Reload the page to reinitialize the 3D engineering viewport.</p>
              </div>
            </div>
          )}

          <ViewportDock
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((p) => !p)}
            vizMode={vizMode}
            onChangeMode={handleModeChange}
            glassOpacity={glassOpacity}
            onChangeGlassOpacity={handleGlassOpacity}
            explodeAmount={explodeAmount}
            onChangeExplode={handleExplodeChange}
            showLeftPylonSkin={showLeftPylonSkin}
            onToggleLeftPylonSkin={handleToggleLeftSkin}
            showLoadPaths={showLoadPaths}
            onToggleLoadPaths={handleToggleLoadPaths}
            showLinks={showLinks}
            onToggleLinks={handleToggleLinks}
            sectionEnabled={sectionEnabled}
            onToggleSection={handleToggleSection}
            sectionX={sectionX}
            onChangeSectionX={handleSectionX}
            measureMode={measureMode}
            onToggleMeasure={handleToggleMeasure}
            measureDistance={measureDistance}
            onCameraPreset={handleCameraPreset}
            onFocusSelected={handleFocusSelected}
            onReset={handleReset}
          />
        </main>

        {/* Right Engineering Documentation Panel */}
        {rightOpen && (
          <div className="w-[336px] shrink-0 h-full z-20 absolute md:relative right-0 top-0 bottom-0 shadow-md md:shadow-none">
            <EngineeringPanel
              record={selectedRecord}
              materialsMap={materialsMap}
              selectedId={selectedId}
              onSelectComponent={(id) => handleSelectComponent(id, true)}
              onFocusSelected={handleFocusSelected}
              onClosePanel={() => setRightOpen(false)}
            />
          </div>
        )}
      </div>

      {section === 'materials' && <MaterialsView materials={materialsList} />}
      {section === 'architecture' && <ArchitectureView manifest={manifest} componentCount={geomCount} />}
      {section === 'drawings' && <DrawingsView onJumpToComponent={jumpToComponentFromOverlay} />}

      <SearchModal
        open={searchOpen}
        records={records}
        onClose={() => setSearchOpen(false)}
        onSelect={(id) => {
          setSection('encyclopedia');
          handleSelectComponent(id, true);
        }}
      />
    </div>
  );
}
