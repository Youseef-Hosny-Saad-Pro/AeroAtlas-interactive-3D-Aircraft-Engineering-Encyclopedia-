import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FIT-R2';

/**
 * Builds the Figure 5 R2 Diagonal Brace extending aft from the Aft Bulkhead R2 Fitting
 * with machined lightening pockets, forward Non-Fuse Pin, and aft Fuse Pin clevis.
 */
export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Fitting R2 & R2 Diagonal Brace';
  const mats = getEngineeringMaterials(THREE);

  const zAttach = PYLON_STATIONS.AFT_BULKHEAD_Z - 0.08;
  const yAttach = -0.22;

  // R2 Fitting heavy clevis block mounted on Aft Bulkhead rear face
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.16), mats.titaniumForged);
  base.position.set(0, yAttach, PYLON_STATIONS.AFT_BULKHEAD_Z - 0.03);
  addCadEdges(THREE, base, mats.structEdge, 28);
  group.add(base);

  // Twin side ears holding the R2 Non-Fuse Pin
  for (const side of [-1, 1]) {
    const earShape = new THREE.Shape();
    earShape.moveTo(-0.075, -0.075);
    earShape.lineTo(0.03, -0.075);
    earShape.absarc(0.03, 0, 0.075, -Math.PI / 2, Math.PI / 2, false);
    earShape.lineTo(-0.075, 0.075);
    earShape.closePath();
    const bore = new THREE.Path();
    bore.absarc(0.03, 0, 0.03, 0, Math.PI * 2, true);
    earShape.holes.push(bore);

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
      curveSegments: 16,
    });
    earGeo.translate(0, 0, -0.018);
    const ear = new THREE.Mesh(earGeo, mats.titanium);
    ear.position.set(side * 0.078, yAttach, PYLON_STATIONS.AFT_BULKHEAD_Z - 0.08);
    ear.rotation.y = Math.PI / 2;
    addCadEdges(THREE, ear, mats.structEdge, 28);
    group.add(ear);
  }

  // Forward R2 Non-Fuse Pin
  const nonFusePos = new THREE.Vector3(0, yAttach, zAttach - 0.03);
  const nonFusePin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 18), mats.steelFastener);
  nonFusePin.rotation.z = Math.PI / 2;
  nonFusePin.position.copy(nonFusePos);
  group.add(nonFusePin);

  // R2 Diagonal Brace extending straight aft inside the tail fairing toward rear wing mount
  const braceEnd = new THREE.Vector3(0, yAttach + 0.08, zAttach - 1.48);
  const braceLen = nonFusePos.distanceTo(braceEnd);
  const bracePitch = Math.atan2(braceEnd.y - nonFusePos.y, nonFusePos.z - braceEnd.z);

  const braceShape = new THREE.Shape();
  const hFwd = 0.078;
  const hAft = 0.064;
  braceShape.moveTo(0, -hFwd);
  braceShape.lineTo(braceLen, -hAft);
  braceShape.absarc(braceLen, 0, hAft, -Math.PI / 2, Math.PI / 2, false);
  braceShape.lineTo(0, hFwd);
  braceShape.absarc(0, 0, hFwd, Math.PI / 2, (Math.PI * 3) / 2, false);
  braceShape.closePath();

  // Pivot pin bores
  for (const [bx, br] of [[0, 0.03], [braceLen, 0.028]]) {
    const bore = new THREE.Path();
    bore.absarc(bx, 0, br, 0, Math.PI * 2, true);
    braceShape.holes.push(bore);
  }

  // 3 machined lightening pockets along the R2 Diagonal Brace truss (signature Figure 5 detail!)
  const pocketCount = 3;
  for (let i = 0; i < pocketCount; i++) {
    const x0 = 0.16 + i * 0.40;
    const x1 = x0 + 0.30;
    const pH = 0.044 - i * 0.004;
    const pocket = new THREE.Path();
    pocket.moveTo(x0, -pH);
    pocket.lineTo(x1, -pH * 0.92);
    pocket.lineTo(x1, pH * 0.92);
    pocket.lineTo(x0, pH);
    pocket.closePath();
    braceShape.holes.push(pocket);
  }

  const braceGeo = new THREE.ExtrudeGeometry(braceShape, {
    depth: 0.105,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 16,
  });
  braceGeo.translate(0, 0, -0.0525);
  const brace = new THREE.Mesh(braceGeo, mats.titanium);
  brace.position.copy(nonFusePos);
  brace.rotation.y = Math.PI / 2;
  brace.rotation.z = bracePitch;
  addCadEdges(THREE, brace, mats.structEdge, 28);
  group.add(brace);

  // Aft R2 Fuse Pin (wing-side rear attach pin on the diagonal brace)
  const fusePin = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.165, 18), mats.steelFastener);
  fusePin.rotation.z = Math.PI / 2;
  fusePin.position.copy(braceEnd);
  group.add(fusePin);

  const aftCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.125, 18), mats.titaniumForged);
  aftCollar.rotation.z = Math.PI / 2;
  aftCollar.position.copy(braceEnd);
  group.add(aftCollar);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
