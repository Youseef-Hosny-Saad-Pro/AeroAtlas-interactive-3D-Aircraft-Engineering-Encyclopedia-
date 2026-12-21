import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-SKIN-L';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Left Side Skin (Torque Box)';
  const mats = getEngineeringMaterials(THREE);

  // Build contoured outboard skin from FEMB (1.05) to Aft Bulkhead (-1.62)
  const zStations = [1.05, 0.56, 0.08, -0.40, -0.78, -1.14, -1.62];
  const positions = [];
  const indices = [];

  for (const z of zStations) {
    const s = samplePylonSection(z);
    positions.push(-s.hw, s.yTop, z);
    positions.push(-s.hw, s.yBot, z);
  }
  for (let i = 0; i < zStations.length - 1; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Slightly translucent brushed metallic skin so user can toggle cutaway for Figure 4 view
  const mat = mats.aluminum.clone();
  mat.transparent = true;
  mat.opacity = 0.85;
  const mesh = new THREE.Mesh(geo, mat);
  addCadEdges(THREE, mesh, mats.structEdge, 22);
  group.add(mesh);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
