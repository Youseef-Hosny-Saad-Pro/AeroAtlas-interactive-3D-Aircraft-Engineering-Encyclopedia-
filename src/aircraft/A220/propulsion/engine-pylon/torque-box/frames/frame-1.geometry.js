import { getEngineeringMaterials, tagComponent } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FRM1';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Torque Box Frame 1';
  const mats = getEngineeringMaterials(THREE);

  const frame = buildBulkheadMesh(THREE, PYLON_STATIONS.FRAME_1_Z, 0.036, mats.aluminum, mats.structEdge, {
    holes: [
      { x: 0, y: 0.04, r: 0.095 },
      { x: 0, y: -0.17, r: 0.072 },
    ],
  });
  group.add(frame);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
