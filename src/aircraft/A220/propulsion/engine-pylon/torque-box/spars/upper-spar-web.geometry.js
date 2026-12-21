import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-USWEB';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Upper Spar Web';
  const mats = getEngineeringMaterials(THREE);

  // Build horizontal-sloping upper web as a thick plate from FEMB (1.05) to Aft Bulkhead (-1.62)
  const zStations = [1.05, 0.56, 0.08, -0.40, -0.78, -1.14, -1.62];
  const plateThickness = 0.022;

  for (let i = 0; i < zStations.length - 1; i++) {
    const a = samplePylonSection(zStations[i]);
    const b = samplePylonSection(zStations[i + 1]);
    const len = Math.hypot(b.z - a.z, b.yTop - a.yTop);
    const angle = Math.atan2(b.yTop - a.yTop, a.z - b.z);
    const avgW = (a.hw + b.hw) * 1.96;

    // Shape in XZ plane (width along X, length along Y local before rotate) with lightening hole
    const shape = new THREE.Shape();
    shape.moveTo(-avgW / 2, -len / 2);
    shape.lineTo(avgW / 2, -len / 2);
    shape.lineTo(avgW / 2, len / 2);
    shape.lineTo(-avgW / 2, len / 2);
    shape.closePath();

    // Add circular access/lightening hole on bays 1–5 matching Figure 4
    if (i >= 0 && i <= 4) {
      const hole = new THREE.Path();
      const r = i === 2 ? 0.068 : 0.082;
      hole.absarc(0, 0, r, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: plateThickness,
      bevelEnabled: false,
      curveSegments: 18,
    });
    geo.translate(0, 0, -plateThickness / 2);
    const bayMesh = new THREE.Mesh(geo, mats.aluminum);
    bayMesh.position.set(0, (a.yTop + b.yTop) / 2 - plateThickness * 0.5, (a.z + b.z) / 2);
    bayMesh.rotation.x = Math.PI / 2 + angle;
    addCadEdges(THREE, bayMesh, mats.structEdge, 32);
    group.add(bayMesh);

    // Flanged stiffening ring around lightening hole
    if (i >= 0 && i <= 4) {
      const r = i === 2 ? 0.068 : 0.082;
      const flange = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.011, 8, 20),
        mats.titanium
      );
      flange.position.set(0, (a.yTop + b.yTop) / 2 - plateThickness * 0.5, (a.z + b.z) / 2);
      flange.rotation.x = Math.PI / 2 + angle;
      group.add(flange);
    }
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
