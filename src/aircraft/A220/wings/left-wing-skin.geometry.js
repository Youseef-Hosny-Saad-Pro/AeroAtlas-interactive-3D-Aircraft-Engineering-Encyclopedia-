import { getEngineeringMaterials, tagComponent, addCadEdges } from "../materials.js";

export const COMPONENT_ID = 'WING-L-SKIN';

// Shared A220 port wing parametric stations (exact match to left-wing-box & left-control-surfaces)
// Right-handed: +X starboard, +Y up, +Z forward.
const ROOT_X = -1.68;
const TIP_X = -16.2;
const leZ = (t) => 2.40 - t * 4.05;
const teZ = (t) => -2.55 - t * 3.30;
const centerY = (t) => -0.88 + t * 1.38;
const halfThick = (t) => 0.28 * (1 - t * 0.56);

/**
 * Lofts a closed cambered airfoil shell directly in (X, Y, Z) coordinates
 * so sweep (-Z aft), dihedral (+Y up), and thickness taper align 100% with the internal wing box.
 */
function buildLoftedWingGeo(THREE) {
  // Normalized airfoil section profile (s = 0 at LE, s = 1 at TE)
  // Upper surface curves smoothly forward-to-aft, lower surface returns aft-to-forward.
  const sectionPts = [
    [0.00, 0.00],
    [0.05, 0.52],
    [0.16, 0.86],
    [0.32, 1.00],
    [0.54, 0.90],
    [0.76, 0.60],
    [0.92, 0.26],
    [1.00, 0.02],
    [0.92, -0.18],
    [0.76, -0.42],
    [0.54, -0.68],
    [0.32, -0.82],
    [0.16, -0.74],
    [0.05, -0.46],
  ];

  const spanSteps = 10;
  const ring = sectionPts.length;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= spanSteps; i++) {
    const t = i / spanSteps;
    const x = ROOT_X + (TIP_X - ROOT_X) * t;
    const zFront = leZ(t);
    const zRear = teZ(t);
    const yc = centerY(t);
    const ht = halfThick(t);
    for (let j = 0; j < ring; j++) {
      const [s, ny] = sectionPts[j];
      const z = zFront + (zRear - zFront) * s;
      const y = yc + ny * ht;
      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < spanSteps; i++) {
    const rowA = i * ring;
    const rowB = (i + 1) * ring;
    for (let j = 0; j < ring; j++) {
      const jNext = (j + 1) % ring;
      const a0 = rowA + j;
      const a1 = rowA + jNext;
      const b0 = rowB + j;
      const b1 = rowB + jNext;
      // Outward winding for port (-X) swept wing
      indices.push(a0, a1, b0, a1, b1, b0);
    }
  }

  // Cap wing root & wing tip cleanly
  const rootCenterIdx = positions.length / 3;
  positions.push(ROOT_X, centerY(0), (leZ(0) + teZ(0)) * 0.5);
  for (let j = 0; j < ring; j++) {
    const jNext = (j + 1) % ring;
    indices.push(rootCenterIdx, jNext, j);
  }

  const tipStart = spanSteps * ring;
  const tipCenterIdx = positions.length / 3;
  positions.push(TIP_X, centerY(1), (leZ(1) + teZ(1)) * 0.5);
  for (let j = 0; j < ring; j++) {
    const jNext = (j + 1) % ring;
    indices.push(tipCenterIdx, tipStart + j, tipStart + jNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofts a blended winglet directly from the exact wingtip coordinates upward & slightly outboard/aft.
 */
function buildWingletGeo(THREE) {
  const levels = [
    { x: TIP_X, y: centerY(1), zLE: leZ(1) - 0.15, zTE: teZ(1) + 0.15, t: 0.08 },
    { x: TIP_X - 0.35, y: centerY(1) + 0.65, zLE: leZ(1) - 0.95, zTE: teZ(1) - 0.25, t: 0.055 },
    { x: TIP_X - 0.58, y: centerY(1) + 1.55, zLE: leZ(1) - 1.95, zTE: teZ(1) - 0.55, t: 0.032 },
  ];
  const positions = [];
  const indices = [];
  const ring = 4; // LE-top, TE-top, TE-bot, LE-bot (simple chamfered airfoil fin)

  for (const lv of levels) {
    positions.push(lv.x - lv.t, lv.y, lv.zLE);
    positions.push(lv.x - lv.t * 0.4, lv.y, lv.zTE);
    positions.push(lv.x + lv.t * 0.4, lv.y, lv.zTE);
    positions.push(lv.x + lv.t, lv.y, lv.zLE);
  }
  for (let i = 0; i < levels.length - 1; i++) {
    const a = i * ring;
    const b = (i + 1) * ring;
    for (let j = 0; j < ring; j++) {
      const jn = (j + 1) % ring;
      indices.push(a + j, a + jn, b + j, a + jn, b + jn, b + j);
    }
  }
  // Tip cap
  const top = (levels.length - 1) * ring;
  indices.push(top, top + 1, top + 2, top, top + 2, top + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Left Wing Outer Skin (Glass)';
  const mats = getEngineeringMaterials(THREE);

  const skin = new THREE.Mesh(buildLoftedWingGeo(THREE), mats.glassWing);
  skin.renderOrder = 8;
  addCadEdges(THREE, skin, mats.shellEdge, 24);
  group.add(skin);

  const wl = new THREE.Mesh(buildWingletGeo(THREE), mats.glassWing);
  wl.renderOrder = 8;
  addCadEdges(THREE, wl, mats.shellEdge, 24);
  group.add(wl);

  return tagComponent(group, COMPONENT_ID, { isShell: true, assemblyGroup: 'wings' });
}
