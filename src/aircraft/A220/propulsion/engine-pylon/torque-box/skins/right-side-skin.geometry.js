import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-SKIN-R';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Right Side Skin (Torque Box)';
  const mats = getEngineeringMaterials(THREE);

  const zStations = [1.05, 0.56, 0.08, -0.40, -0.78, -1.14, -1.62];
  const positions = [];
  const indices = [];

  for (const z of zStations) {
    const s = samplePylonSection(z);
    positions.push(s.hw, s.yTop, z);
    positions.push(s.hw, s.yBot, z);
  }
  for (let i = 0; i < zStations.length - 1; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mats.aluminum);
  addCadEdges(THREE, mesh, mats.structEdge, 22);
  group.add(mesh);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
