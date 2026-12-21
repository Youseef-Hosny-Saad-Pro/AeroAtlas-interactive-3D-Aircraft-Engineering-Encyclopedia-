/**
 * Shared parametric loft profile for the Airbus A220 reference Engine Pylon (ATA 54-50).
 * Local coordinate frame: +Z forward, +Y up, +X right (inboard on left pylon).
 * NOTE: Proportions are ESTIMATED / EDUCATIONAL from Figures 3 & 4 — not OEM dimensions.
 */

const STATIONS = [
  { z: 1.05, hw: 0.23, yTop: 0.16, yBot: -0.25 }, // FEMB
  { z: 0.56, hw: 0.26, yTop: 0.23, yBot: -0.34 }, // Frame 1
  { z: 0.08, hw: 0.285, yTop: 0.30, yBot: -0.41 }, // Frame 2
  { z: -0.40, hw: 0.305, yTop: 0.38, yBot: -0.46 }, // Frame 3
  { z: -0.78, hw: 0.315, yTop: 0.44, yBot: -0.48 }, // Mid Bulkhead Fitting
  { z: -1.14, hw: 0.305, yTop: 0.50, yBot: -0.50 }, // AEMB / AEMF
  { z: -1.62, hw: 0.275, yTop: 0.58, yBot: -0.24 }, // Aft Bulkhead
  { z: -3.15, hw: 0.05, yTop: 0.84, yBot: 0.62 }, // Aft fairing tip
];

export const PYLON_STATIONS = {
  FCSB_TIP_Z: 2.72,
  FEMB_Z: 1.05,
  FRAME_1_Z: 0.56,
  FRAME_2_Z: 0.08,
  FRAME_3_Z: -0.40,
  MID_BULKHEAD_Z: -0.78,
  AEMB_Z: -1.14,
  AFT_BULKHEAD_Z: -1.62,
  TAIL_TIP_Z: -3.15,
};

export function samplePylonSection(z) {
  if (z >= STATIONS[0].z) return { ...STATIONS[0] };
  if (z <= STATIONS[STATIONS.length - 1].z) return { ...STATIONS[STATIONS.length - 1] };

  for (let i = 0; i < STATIONS.length - 1; i++) {
    const a = STATIONS[i];
    const b = STATIONS[i + 1];
    if (z <= a.z && z >= b.z) {
      const t = (a.z - z) / (a.z - b.z);
      return {
        z,
        hw: a.hw + (b.hw - a.hw) * t,
        yTop: a.yTop + (b.yTop - a.yTop) * t,
        yBot: a.yBot + (b.yBot - a.yBot) * t,
      };
    }
  }
  return { ...STATIONS[0] };
}

/**
 * Helper to create a machined bulkhead plate with optional circular lightening holes
 * in the XY plane extruded along Z.
 */
export function buildBulkheadMesh(THREE, z, thickness, material, edgeMat, options = {}) {
  const sec = samplePylonSection(z);
  const hw = options.halfWidth ?? sec.hw;
  const yTop = options.yTop ?? sec.yTop;
  const yBot = options.yBot ?? sec.yBot;
  const corner = options.corner ?? 0.04;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + corner, yBot);
  shape.lineTo(hw - corner, yBot);
  shape.lineTo(hw, yBot + corner);
  shape.lineTo(hw, yTop - corner);
  shape.lineTo(hw - corner, yTop);
  shape.lineTo(-hw + corner, yTop);
  shape.lineTo(-hw, yTop - corner);
  shape.lineTo(-hw, yBot + corner);
  shape.closePath();

  const holes = options.holes || [];
  for (const h of holes) {
    const path = new THREE.Path();
    path.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -thickness / 2);

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.z = z;
  if (edgeMat) {
    const edges = new THREE.EdgesGeometry(geo, 30);
    const lines = new THREE.LineSegments(edges, edgeMat);
    lines.raycast = () => {};
    mesh.add(lines);
  }
  return mesh;
}

/**
 * Helper to build a lofted quad-strip plate between station Z values (used for upper/lower webs and side skins).
 */
export function buildLoftedPlate(THREE, stations, getCorners, material) {
  const positions = [];
  const indices = [];

  // For each station, emit 4 verts: front/back or inner/outer
  for (let i = 0; i < stations.length; i++) {
    const c = getCorners(stations[i]);
    // c = [p0, p1] (2 points defining a thick strip or single face)
    for (const p of c) {
      positions.push(p[0], p[1], p[2]);
    }
  }

  const stride = 2;
  for (let i = 0; i < stations.length - 1; i++) {
    const a = i * stride;
    const b = (i + 1) * stride;
    indices.push(a, a + 1, b);
    indices.push(a + 1, b + 1, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}
