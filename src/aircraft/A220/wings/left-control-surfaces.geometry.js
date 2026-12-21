import { getEngineeringMaterials, tagComponent, addCadEdges } from "../materials.js";

export const COMPONENT_ID = 'WING-L-CTRL';

// Exact match to left-wing-skin & left-wing-box parametric coordinates
const ROOT_X = -1.68;
const TIP_X = -16.2;
const leZ = (t) => 2.40 - t * 4.05;
const frontZ = (t) => 1.55 - t * 3.85;
const rearZ = (t) => -1.35 - t * 3.65;
const teZ = (t) => -2.55 - t * 3.30;
const centerY = (t) => -0.88 + t * 1.38;

function addSweptStrip(THREE, group, t0, t1, zStartFn, zEndFn, thickness, mat, edgeMat) {
  const x0 = ROOT_X + (TIP_X - ROOT_X) * t0;
  const x1 = ROOT_X + (TIP_X - ROOT_X) * t1;
  const y0 = centerY(t0);
  const y1 = centerY(t1);
  const z0s = zStartFn(t0);
  const z0e = zEndFn(t0);
  const z1s = zStartFn(t1);
  const z1e = zEndFn(t1);

  const h0 = thickness * 0.5;
  const h1 = thickness * 0.5 * (1 - (t1 - t0) * 0.25);

  const positions = [
    // Root ring (0..3)
    x0, y0 + h0, z0s,
    x0, y0 + h0, z0e,
    x0, y0 - h0, z0e,
    x0, y0 - h0, z0s,
    // Tip ring (4..7)
    x1, y1 + h1, z1s,
    x1, y1 + h1, z1e,
    x1, y1 - h1, z1e,
    x1, y1 - h1, z1s,
  ];
  const indices = [
    0, 1, 5, 0, 5, 4, // top
    3, 6, 2, 3, 7, 6, // bottom
    0, 4, 7, 0, 7, 3, // leading
    1, 2, 6, 1, 6, 5, // trailing
    0, 3, 2, 0, 2, 1, // root cap
    4, 5, 6, 4, 6, 7, // tip cap
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  addCadEdges(THREE, mesh, edgeMat, 28);
  group.add(mesh);
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Left Wing Control Surfaces & High-Lift Devices';
  const mats = getEngineeringMaterials(THREE);

  // Inboard & Outboard Trailing-Edge Flaps seated flush inside rear spar → TE shroud
  addSweptStrip(
    THREE, group, 0.02, 0.36,
    (t) => rearZ(t) - 0.06,
    (t) => teZ(t) + 0.08,
    0.14, mats.aluminum, mats.structEdge
  );
  addSweptStrip(
    THREE, group, 0.39, 0.74,
    (t) => rearZ(t) - 0.06,
    (t) => teZ(t) + 0.08,
    0.12, mats.aluminum, mats.structEdge
  );

  // Outboard Aileron
  addSweptStrip(
    THREE, group, 0.77, 0.985,
    (t) => rearZ(t) - 0.06,
    (t) => teZ(t) + 0.06,
    0.09, mats.cfrpLight, mats.structEdge
  );

  // Leading-Edge Slats (inboard + outboard panels clear of pylon nose bay)
  addSweptStrip(
    THREE, group, 0.06, 0.22,
    (t) => leZ(t) - 0.05,
    (t) => frontZ(t) + 0.08,
    0.13, mats.aluminumDark, mats.structEdge
  );
  addSweptStrip(
    THREE, group, 0.32, 0.96,
    (t) => leZ(t) - 0.05,
    (t) => frontZ(t) + 0.08,
    0.11, mats.aluminumDark, mats.structEdge
  );

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'wings' });
}
