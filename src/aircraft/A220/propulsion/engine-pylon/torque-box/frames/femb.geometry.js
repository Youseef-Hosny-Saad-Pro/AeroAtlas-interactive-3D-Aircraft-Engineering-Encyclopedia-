import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FEMB';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Forward Engine Mount Bulkhead (FEMB)';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.FEMB_Z;

  // Main forged bulkhead plate
  const plate = buildBulkheadMesh(THREE, z, 0.088, mats.titaniumForged, mats.structEdge, {
    halfWidth: 0.258,
    yTop: 0.24,
    yBot: -0.28,
    corner: 0.042,
    holes: [{ x: 0, y: 0.02, r: 0.052 }],
  });
  group.add(plate);

  // Broad lower forward FCSB Attachment Flange (Figure 6 Detail A)
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.056, 0.22), mats.titanium);
  flange.position.set(0, -0.255, z + 0.085);
  addCadEdges(THREE, flange, mats.structEdge, 28);
  group.add(flange);

  // Lower flat mount base plate carrying 4x Tension Bolts & 2x Shear Pin Holes with Bushings
  const mountPad = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.048, 0.26), mats.titaniumForged);
  mountPad.position.set(0, -0.295, z + 0.025);
  addCadEdges(THREE, mountPad, mats.structEdge, 28);
  group.add(mountPad);

  // Shear Pin Holes with Bushings (2x recessed steel bushing sleeves on underside, Figure 6 A)
  for (const bx of [-0.095, 0.095]) {
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.062, 16), mats.steelFastener);
    bushing.position.set(bx, -0.305, z + 0.035);
    group.add(bushing);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.066, 12), mats.elastomerSeal);
    inner.position.set(bx, -0.306, z + 0.035);
    group.add(inner);
  }

  // Tension Bolts (4x) — Engine Mount Hardware (Figure 6 Detail C)
  const boltCoords = [
    [-0.175, z + 0.09],
    [0.175, z + 0.09],
    [-0.175, z - 0.045],
    [0.175, z - 0.045],
  ];
  for (const [bx, bz] of boltCoords) {
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.115, 12), mats.steelFastener);
    shank.position.set(bx, -0.355, bz);
    group.add(shank);

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 6), mats.titanium);
    nut.position.set(bx, -0.405, bz);
    addCadEdges(THREE, nut, mats.structEdge, 35);
    group.add(nut);

    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 14), mats.titaniumForged);
    washer.position.set(bx, -0.326, bz);
    group.add(washer);
  }

  // Twin upper FCSB Tie Rod Attach Fittings (Figure 6 Detail A)
  for (const side of [-1, 1]) {
    const earShape = new THREE.Shape();
    earShape.moveTo(-0.048, 0);
    earShape.lineTo(0.048, 0);
    earShape.lineTo(0.038, 0.125);
    earShape.absarc(0, 0.125, 0.038, 0, Math.PI, false);
    earShape.closePath();
    const bore = new THREE.Path();
    bore.absarc(0, 0.125, 0.017, 0, Math.PI * 2, true);
    earShape.holes.push(bore);

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
      curveSegments: 16,
    });
    earGeo.translate(0, 0, -0.028);
    const ear = new THREE.Mesh(earGeo, mats.titanium);
    ear.position.set(side * 0.175, 0.21, z);
    addCadEdges(THREE, ear, mats.structEdge, 30);
    group.add(ear);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.072, 12), mats.steelFastener);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(side * 0.175, 0.335, z);
    group.add(pin);
  }

  // Twin Engine GSE Attach Lugs (Figure 6 Detail A — side/aft hoist ears)
  for (const side of [-1, 1]) {
    const gseLug = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.088, 0.075), mats.titanium);
    gseLug.position.set(side * 0.275, -0.145, z - 0.035);
    addCadEdges(THREE, gseLug, mats.structEdge, 30);
    group.add(gseLug);

    const gsePin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.056, 12), mats.steelFastener);
    gsePin.rotation.z = Math.PI / 2;
    gsePin.position.set(side * 0.275, -0.155, z - 0.048);
    group.add(gsePin);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
