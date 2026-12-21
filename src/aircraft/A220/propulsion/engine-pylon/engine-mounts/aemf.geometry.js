import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../materials.js";
import { PYLON_STATIONS } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-AEMF';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Aft Engine Mount Fitting (AEMF)';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.AEMB_Z + 0.02;

  // Heavy forged upper saddle plate bolting directly beneath AEMB (Figure 6 Detail B)
  const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.34), mats.titaniumForged);
  upperPlate.position.set(0, -0.52, z);
  addCadEdges(THREE, upperPlate, mats.structEdge, 28);
  group.add(upperPlate);

  // Waffle/pocketed forged side walls forming the deep machined underside cavities (Figure 6 B)
  const outerDepth = 0.095;
  const wallThick = 0.036;
  const yWall = -0.585;

  // Perimeter longitudinal & transverse ribs
  for (const sx of [-0.222, 0, 0.222]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(wallThick, outerDepth, 0.34), mats.titanium);
    rib.position.set(sx, yWall, z);
    addCadEdges(THREE, rib, mats.structEdge, 28);
    group.add(rib);
  }
  for (const sz of [z - 0.152, z, z + 0.152]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.48, outerDepth, wallThick), mats.titanium);
    rib.position.set(0, yWall, sz);
    addCadEdges(THREE, rib, mats.structEdge, 28);
    group.add(rib);
  }

  // Twin recessed shear-pin bushing bosses centered on the underside grid
  for (const bx of [-0.11, 0.11]) {
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16), mats.steelFastener);
    bushing.position.set(bx, -0.59, z);
    group.add(bushing);
  }

  // Engine Mount Hardware (4x) — corner tension bolts with lower flanged nuts (Figure 6 Detail D)
  const cornerBolts = [
    [-0.195, z + 0.125],
    [0.195, z + 0.125],
    [-0.195, z - 0.125],
    [0.195, z - 0.125],
  ];
  for (const [bx, bz] of cornerBolts) {
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.145, 12), mats.steelFastener);
    shank.position.set(bx, -0.64, bz);
    group.add(shank);

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.032, 6), mats.titaniumForged);
    nut.position.set(bx, -0.70, bz);
    addCadEdges(THREE, nut, mats.structEdge, 35);
    group.add(nut);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 14), mats.titanium);
    collar.position.set(bx, -0.635, bz);
    group.add(collar);
  }

  // Twin Precooler Rod Attach Points (upper forward vertical ears, Figure 6 Detail B)
  for (const side of [-1, 1]) {
    const earShape = new THREE.Shape();
    earShape.moveTo(-0.04, 0);
    earShape.lineTo(0.04, 0);
    earShape.lineTo(0.032, 0.095);
    earShape.absarc(0, 0.095, 0.032, 0, Math.PI, false);
    earShape.closePath();
    const bore = new THREE.Path();
    bore.absarc(0, 0.095, 0.014, 0, Math.PI * 2, true);
    earShape.holes.push(bore);

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
      curveSegments: 14,
    });
    earGeo.translate(0, 0, -0.016);
    const ear = new THREE.Mesh(earGeo, mats.titanium);
    ear.position.set(side * 0.21, -0.505, z + 0.145);
    ear.rotation.y = Math.PI / 2;
    addCadEdges(THREE, ear, mats.structEdge, 28);
    group.add(ear);
  }

  // Twin Engine GSE Attach Lugs (aft lower corners, Figure 6 Detail B)
  for (const side of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.072, 0.068), mats.titanium);
    lug.position.set(side * 0.258, -0.595, z - 0.13);
    addCadEdges(THREE, lug, mats.structEdge, 30);
    group.add(lug);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.052, 12), mats.steelFastener);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(side * 0.258, -0.605, z - 0.14);
    group.add(pin);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
