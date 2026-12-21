# AeroAtlas — System Architecture & First Deliverables

This document provides the 12 required architectural deliverables specified in Section 18 of the Master Project Prompt before expanding to hundreds or thousands of components.

## 1. Complete System Architecture

AeroAtlas decouples **3D Geometry** from **Engineering Documentation** and orchestrates both through a strict manifest-driven core:

- **Core Engine Layer (`src/core/`)**
  - `aircraftEngine.ts`: Initializes the Three.js `WebGLRenderer`, studio `RoomEnvironment`, warm/cool 3-point lighting, software-WebGL safety guard (`isSoftwareGl`), on-demand coalesced rendering (`requestRender`), and smooth `THREE.MathUtils.damp` camera transitions.
  - `componentLoader.ts`: Dynamic lazy-loading registry pairing each `geometry_key` (`*.geometry.js`) and `data_key` (`*.data.json`) via Vite module maps so adding a new component never alters the engine.
  - `databaseManager.ts`: Indexes loaded JSON records, links parent/child/connection graphs, resolves materials from `/database/material-database.json`, and provides weighted multi-field engineering search.
  - `visualizationManager.ts`: Applies the 9 visualization modes (`glass`, `solid`, `internal`, `wireframe`, `highlight`, `exploded`, `isolated`, `xray`, `assembly`), section clipping planes, and Left Side Skin inspection toggle without scene reload.
  - `relationshipManager.ts`: Renders 3D connection link vectors and conceptual structural load-path arrows between connected components, clearly distinguishing documented paths from educational representations.
  - `treeUtils.ts`: Pure hierarchical navigation utilities (ancestor path lookup, subtree collection, filtering, ID validation) unit-tested with `node:test`.
- **Modular Aircraft Layer (`src/aircraft/A220/`)**
  - Every independently identifiable engineering component consists of two sibling files sharing one unique `component_id`:
    - `<name>.geometry.js`: Exports `createComponent(THREE, options)` returning a `THREE.Group` tagged with `userData.componentId`.
    - `<name>.data.json`: Structured record conforming to `/database/component-schema.json`.
- **Presentation Layer (`src/components/`)**
  - Synchronized 3-panel CAD shell: Left Navigation Tree, Center 3D Viewport + Collapsible Bottom Dock, Right Tabbed Engineering Information Panel, plus dedicated overlays for Materials Database, Architecture Specification, Reference Drawings (A220 Figures 3 & 4), and Global Search.

## 2. Full Project Folder Structure

```text
├── database/
│   ├── aircraft-index.json
│   ├── component-schema.json
│   ├── engineering-classification.json
│   ├── manufacturing-processes.json
│   └── material-database.json
├── documentation/
│   └── system-architecture/
│       └── ARCHITECTURE.md
├── public/assets/aistudio/
│   ├── image_a2762268.png   (A220 ATA 54-50 Figure 3: Pylon)
│   └── image_8c3994ae.png   (A220 ATA 54-50 Figure 4: Pylon Torque Box)
├── src/
│   ├── aircraft/A220/
│   │   ├── aircraft.manifest.json
│   │   ├── materials.js     (shared PBR engineering material library)
│   │   ├── fuselage/        (shell, internal frames & stringers, bulkheads, cockpit floor)
│   │   ├── wings/           (left/right wing skin, wing box spars & ribs, control surfaces)
│   │   ├── empennage/       (vertical & horizontal stabilizers)
│   │   ├── propulsion/
│   │   │   ├── engine/      (nacelle barrel, fan rotor, core/exhaust)
│   │   │   └── engine-pylon/
│   │   │       ├── engine-pylon.geometry.js & .data.json
│   │   │       ├── torque-box/
│   │   │       │   ├── torque-box.geometry.js & .data.json
│   │   │       │   ├── spars/        (upper-spar-web, upper-spar-chord, lower-spar-web)
│   │   │       │   ├── frames/       (femb, frame-1, frame-2, frame-3, mid-bulkhead-fitting, aemb, aft-bulkhead)
│   │   │       │   ├── skins/        (left-side-skin, right-side-skin)
│   │   │       │   └── fittings/     (wing-attach-r1, wing-attach-r2, wing-attach-r3-r4, link-r7-r8)
│   │   │       ├── engine-mounts/    (aemf, fcsb)
│   │   │       ├── secondary/        (forward-fairing-attach, heat-shield-panel, fire-seal-depressor, pylon-wing-seal)
│   │   │       └── interfaces/       (system-interfaces)
│   │   ├── landing-gear/    (nose gear, main gear)
│   │   └── systems/         (hydraulic, fuel, electrical, pneumatic runs)
│   ├── core/
│   │   ├── types.ts
│   │   ├── treeUtils.ts
│   │   ├── treeUtils.test.ts
│   │   ├── databaseManager.ts
│   │   ├── componentLoader.ts
│   │   ├── relationshipManager.ts
│   │   └── aircraftEngine.ts
│   └── components/          (UI panels, dock, modals)
```

## 3. Engineering Component Hierarchy

Supports unlimited recursive nesting across Levels 1–5+ (Complete Aircraft → 16 ATA Primary Categories → Subassemblies → Structural Members → Detailed Fittings/Fasteners).

## 4. Standard Geometry Module Interface

```js
export function createComponent(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'Component Human Name';
  group.userData.componentId = 'PROP-PYLON-L-FEMB';
  // Individual sub-meshes, materials, local coordinate frame, mount markers
  return group;
}
```

## 5. Standard JSON Database Schema

Defined formally in `/database/component-schema.json`. Every record tracks `component_id`, `hierarchy`, `constituent_parts`, `materials`, `engineering_properties`, `connections`, `load_paths`, `manufacturing`, 3-tier `educational_content`, `references`, and explicit `verification_status` (`VERIFIED`, `DOCUMENTED`, `EDUCATIONAL`, `ESTIMATED`, `UNKNOWN`).

## 6. Component ID and Naming Convention

Uppercase hyphenated tokens: `<DOMAIN>-<SUBASSEMBLY>-<SIDE?>-<ELEMENT>-<INDEX?>`. Example: `PROP-PYLON-L-FIT-R1` pairs with `wing-attach-r1.geometry.js` and `wing-attach-r1.data.json`.

## 7. Aircraft Assembly Manifest Specification

`/src/aircraft/A220/aircraft.manifest.json` defines the aircraft coordinate convention (`+X` starboard, `+Y` up, `+Z` forward; meters; `ESTIMATED` scale), the 16 primary categories, and the recursive tree mapping IDs to module keys, assembly groups, explode offsets, and mount transforms.

## 8. Component Relationship Model

Each record declares directed `connections[]` (target ID, interface type, load transfer description, confidence status) and `load_paths[]` (from/to IDs, load type, polyline waypoints, status). The UI renders both as clickable cross-links and optional 3D load-path vectors.

## 9. Three.js Visualization Architecture

- Physically grounded cool-light CAD studio (`#dfe6ee`), `RoomEnvironment` PMREM reflections, warm directional key light + cool hemisphere fill + rim light.
- Optical glass airframe (`opacity: 0.16–0.22`, `depthWrite: false`) paired with crisp `EdgesGeometry` silhouettes so internal structures remain razor-sharp even on software WebGL.
- Coalesced on-demand rendering (`requestRender()`), damped camera presets, clipping plane control, two-point 3D distance measurement tool, and `InstancedMesh` fasteners/rivets where repeated.

## 10. UI Wireframe & Interaction Design

- Single-row 44px Top Bar: Wordmark · 4 concise section tabs (`Encyclopedia`, `Materials`, `Architecture`, `Drawings`) · `Search`.
- Left Collapsible Panel (`272px`): Expandable engineering hierarchy tree with visibility eye toggles and pylon quick-focus.
- Center 3D Viewport + Collapsible Bottom Dock: 9 visualization modes, exploded slider, Load Paths / Links / Section / Left Skin / Measure / Focus / Reset controls.
- Right Collapsible Panel (`340px`): 11 synchronized tabs (`Overview`, `Function`, `Parts`, `Materials`, `Manufacturing`, `Design`, `Load Paths`, `Connections`, `Drawings`, `References`, `Related`).

## 11. Development Roadmap

1. **Phase 1 — Core Architecture** (Complete in prototype)
2. **Phase 2 — A220 Engine Pylon Deep-Dive** (Complete in prototype, 23+ independent geometry/data pairs matching Figures 3 & 4)
3. **Phase 3 — Two-Way Tree ↔ 3D ↔ Database Sync** (Complete in prototype)
4. **Phase 4 — Wing, Fuselage, Empennage, Gear & Systems Expansion** (Base structural twin live; expandable per rib/frame/actuator)
5. **Phase 5 — Advanced Inspection Tools** (Exploded view, load paths, section clip, 3D measure, 3-level textbook live)
6. **Phase 6 — Full-Aircraft Multi-Thousand-Part Integration** (Supported via lazy manifest loading and `InstancedMesh` fastener batching)

## 12. First Implementation Plan: A220 Engine Pylon (ATA 54-50)

Modeled directly from **Figure 3: Pylon** and **Figure 4: Pylon Torque Box** with independent geometry + JSON modules for:
- Pylon Root Assembly (`PROP-PYLON-L`)
- Torque Box Subassembly (`PROP-PYLON-L-TBOX`)
  - Upper Spar Web (with lightening holes), Upper Spar Chord (with rivet rows), Lower Spar Web
  - FEMB (Forward Engine Mount Bulkhead), Frame 1, Frame 2, Frame 3, Mid Bulkhead Fitting, AEMB (Aft Engine Mount Bulkhead), Aft Bulkhead
  - Left Side Skin (removable for Figure 4 inspection!), Right Side Skin
  - Wing Attach Fitting R1, Lower Aft Fitting R2, Aft Upper Fittings R3 & R4, R7/R8 Link Attach Points
- Engine Mounts & Cowling Support: AEMF (Aft Engine Mount Fitting), FCSB (Fan Cowling Support Beam)
- Secondary Structures: Forward Fairing Attach Structure, Heat Shield Panel, Fire Seal Depressor, Pylon-to-Wing Seal
- System Interfaces: Fuel, hydraulic, pneumatic bleed, electrical, and engine control harnesses routed along the pylon spine
