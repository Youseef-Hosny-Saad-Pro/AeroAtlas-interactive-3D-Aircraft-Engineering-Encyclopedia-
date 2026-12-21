import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-LSWEB';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Lower Spar Web';
  const mats = getEngineeringMaterials(THREE);

  const zStations = [1.05, 0.56, 0.08, -0.40, -0.78, -1.14, -1.62];
  const plateThickness = 0.022;

  for (let i = 0; i < zStations.length - 1; i++) {
    const a = samplePylonSection(zStations[i]);
    const b = samplePylonSection(zStations[i + 1]);
    const len = Math.hypot(b.z - a.z, b.yBot - a.yBot);
    const angle = Math.atan2(b.yBot - a.yBot, a.z - b.z);
    const avgW = (a.hw + b.hw) * 1.94;

    const shape = new THREE.Shape();
    shape.moveTo(-avgW / 2, -len / 2);
    shape.lineTo(avgW / 2, -len / 2);
    shape.lineTo(avgW / 2, len / 2);
    shape.lineTo(-avgW / 2, len / 2);
    shape.closePath();

    if (i >= 1 && i <= 4) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.068, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    const geo = new THREE.ExtrudeGeometry(shape, { depth: plateThickness, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -plateThickness / 2);
    const bayMesh = new THREE.Mesh(geo, mats.aluminumDark);
    bayMesh.position.set(0, (a.yBot + b.yBot) / 2 + plateThickness * 0.5, (a.z + b.z) / 2);
    bayMesh.rotation.x = Math.PI / 2 + angle;
    addCadEdges(THREE, bayMesh, mats.structEdge, 32);
    group.add(bayMesh);
  }

  // Lower corner chord rails
  for (const side of [-1, 1]) {
    const pts = zStations.map((z) => {
      const s = samplePylonSection(z);
      return new THREE.Vector3(side * (s.hw - 0.012), s.yBot + 0.012, z);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.019, 6, false), mats.titaniumForged));
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
