import { getEngineeringMaterials, tagComponent, addCadEdges } from "../materials.js";

export const COMPONENT_ID = 'EMP-ROOT';

function addBeamBetween(THREE, group, p0, p1, width, height, mat, edgeMat) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, len), mat);
  mesh.position.copy(p0).add(p1).multiplyScalar(0.5);
  mesh.lookAt(p1);
  if (edgeMat) addCadEdges(THREE, mesh, edgeMat, 30);
  group.add(mesh);
}

/**
 * Lofts a swept, tapered airfoil stabilizer half directly in (X, Y, Z) coordinates
 * so sweep (-Z aft), dihedral (+Y up), and internal spars match 100%.
 */
function buildHorizontalStabHalf(THREE, side) {
  const xRoot = side * 0.52;
  const xTip = side * 6.35;
  const yRoot = 0.52;
  const yTip = 1.22;
  const zLeRoot = -12.45;
  const zTeRoot = -15.55;
  const zLeTip = -15.85;
  const zTeTip = -17.30;
  const hRoot = 0.14;
  const hTip = 0.055;

  const positions = [
    // Root ring (0..3)
    xRoot, yRoot + hRoot, zLeRoot,
    xRoot, yRoot + hRoot, zTeRoot,
    xRoot, yRoot - hRoot, zTeRoot,
    xRoot, yRoot - hRoot, zLeRoot,
    // Tip ring (4..7)
    xTip, yTip + hTip, zLeTip,
    xTip, yTip + hTip, zTeTip,
    xTip, yTip - hTip, zTeTip,
    xTip, yTip - hTip, zLeTip,
  ];
  // Ensure outward normals on both left (-1) and right (+1) halves
  const indices = side < 0
    ? [
        0, 1, 5, 0, 5, 4,
        3, 6, 2, 3, 7, 6,
        0, 4, 7, 0, 7, 3,
        1, 2, 6, 1, 6, 5,
        0, 3, 2, 0, 2, 1,
        4, 5, 6, 4, 6, 7,
      ]
    : [
        0, 5, 1, 0, 4, 5,
        3, 2, 6, 3, 6, 7,
        0, 7, 4, 0, 3, 7,
        1, 6, 2, 1, 5, 6,
        0, 2, 3, 0, 1, 2,
        4, 6, 5, 4, 7, 6,
      ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return {
    geo,
    pFrontRoot: new THREE.Vector3(xRoot, yRoot, zLeRoot - 0.85),
    pFrontTip: new THREE.Vector3(xTip * 0.96, yTip, zLeTip - 0.42),
    pRearRoot: new THREE.Vector3(xRoot, yRoot, zTeRoot + 0.72),
    pRearTip: new THREE.Vector3(xTip * 0.96, yTip, zTeTip + 0.36),
  };
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Empennage Assembly (Vertical & Horizontal Stabilizers)';
  const mats = getEngineeringMaterials(THREE);

  // Vertical Stabilizer translucent glass fin sweeping aft (-Z)
  const vShape = new THREE.Shape();
  vShape.moveTo(-10.8, 1.30);
  vShape.lineTo(-15.9, 1.05);
  vShape.lineTo(-17.8, 7.60);
  vShape.lineTo(-15.8, 7.60);
  vShape.closePath();

  const vGeo = new THREE.ExtrudeGeometry(vShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  vGeo.translate(0, 0, -0.19);
  const vFin = new THREE.Mesh(vGeo, mats.glassWing);
  // rotateY(-PI/2) sends (-z, y, 0) -> (0, y, -z) = AFT!
  vFin.rotation.y = -Math.PI / 2;
  vFin.renderOrder = 8;
  addCadEdges(THREE, vFin, mats.shellEdge, 28);
  group.add(vFin);

  // Vertical stabilizer internal spars computed directly from exact root-to-tip endpoints
  const vLeRoot = new THREE.Vector3(0, 1.30, -10.8);
  const vLeTip = new THREE.Vector3(0, 7.55, -15.8);
  const vTeRoot = new THREE.Vector3(0, 1.08, -15.9);
  const vTeTip = new THREE.Vector3(0, 7.55, -17.8);

  const vFrontRoot = new THREE.Vector3().lerpVectors(vLeRoot, vTeRoot, 0.24);
  const vFrontTip = new THREE.Vector3().lerpVectors(vLeTip, vTeTip, 0.24);
  const vRearRoot = new THREE.Vector3().lerpVectors(vLeRoot, vTeRoot, 0.72);
  const vRearTip = new THREE.Vector3().lerpVectors(vLeTip, vTeTip, 0.72);

  addBeamBetween(THREE, group, vFrontRoot, vFrontTip, 0.12, 0.16, mats.cfrp, mats.structEdge);
  addBeamBetween(THREE, group, vRearRoot, vRearTip, 0.12, 0.16, mats.cfrp, mats.structEdge);

  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const pF = new THREE.Vector3().lerpVectors(vFrontRoot, vFrontTip, t);
    const pR = new THREE.Vector3().lerpVectors(vRearRoot, vRearTip, t);
    addBeamBetween(THREE, group, pF, pR, 0.18, 0.05, mats.aluminumDark);
  }

  // Horizontal Stabilizers (left & right lofted directly aft with matching internal spars)
  for (const side of [-1, 1]) {
    const stab = buildHorizontalStabHalf(THREE, side);
    const hStab = new THREE.Mesh(stab.geo, mats.glassWing);
    hStab.renderOrder = 8;
    addCadEdges(THREE, hStab, mats.shellEdge, 24);
    group.add(hStab);

    addBeamBetween(THREE, group, stab.pFrontRoot, stab.pFrontTip, 0.10, 0.14, mats.cfrp, mats.structEdge);
    addBeamBetween(THREE, group, stab.pRearRoot, stab.pRearTip, 0.09, 0.12, mats.cfrp, mats.structEdge);

    // 4 internal chordwise ribs inside each horizontal stabilizer
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const rF = new THREE.Vector3().lerpVectors(stab.pFrontRoot, stab.pFrontTip, t);
      const rR = new THREE.Vector3().lerpVectors(stab.pRearRoot, stab.pRearTip, t);
      addBeamBetween(THREE, group, rF, rR, 0.05, 0.08, mats.aluminumDark);
    }
  }

  return tagComponent(group, COMPONENT_ID, { isShell: true, assemblyGroup: 'empennage' });
}
