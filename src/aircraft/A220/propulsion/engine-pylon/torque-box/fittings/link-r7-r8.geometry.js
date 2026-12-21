import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-LINK-R78';

function buildVerticalLink(THREE, length, endRadius, thickness, mat, edgeMat) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -endRadius);
  shape.lineTo(length * 0.28, -endRadius * 0.62);
  shape.lineTo(length * 0.72, -endRadius * 0.62);
  shape.lineTo(length, -endRadius);
  shape.absarc(length, 0, endRadius, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(length * 0.72, endRadius * 0.62);
  shape.lineTo(length * 0.28, endRadius * 0.62);
  shape.lineTo(0, endRadius);
  shape.absarc(0, 0, endRadius, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.closePath();

  for (const bx of [0, length]) {
    const bore = new THREE.Path();
    bore.absarc(bx, 0, endRadius * 0.44, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, mat);
  addCadEdges(THREE, mesh, edgeMat, 28);
  return mesh;
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'R7 & R8 Fitting Links';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.AFT_BULKHEAD_Z + 0.08;
  const sec = samplePylonSection(z);

  // Port (R7 Fitting Link) and Starboard (R8 Fitting Link) tucked inboard of R3/R4 as shown in Figure 5
  for (const side of [-1, 1]) {
    const xPos = side * 0.145;
    const lowPos = new THREE.Vector3(xPos, sec.yTop - 0.14, z);
    const highPos = new THREE.Vector3(xPos, sec.yTop + 0.16, z - 0.10);

    // Lower attach boss on Aft Bulkhead shoulder
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.072, 16), mats.titaniumForged);
    boss.rotation.z = Math.PI / 2;
    boss.position.copy(lowPos);
    addCadEdges(THREE, boss, mats.structEdge, 28);
    group.add(boss);

    const lowPin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.095, 16), mats.steelFastener);
    lowPin.rotation.z = Math.PI / 2;
    lowPin.position.copy(lowPos);
    group.add(lowPin);

    // Dogbone R7/R8 Fitting Link sweeping upward & slightly aft
    const linkLen = lowPos.distanceTo(highPos);
    const pitch = Math.atan2(highPos.y - lowPos.y, lowPos.z - highPos.z);
    const link = buildVerticalLink(THREE, linkLen, 0.056, 0.044, mats.titanium, mats.structEdge);
    link.position.copy(lowPos);
    link.rotation.y = Math.PI / 2;
    link.rotation.z = pitch;
    group.add(link);

    const topPin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.092, 16), mats.steelFastener);
    topPin.rotation.z = Math.PI / 2;
    topPin.position.copy(highPos);
    group.add(topPin);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
