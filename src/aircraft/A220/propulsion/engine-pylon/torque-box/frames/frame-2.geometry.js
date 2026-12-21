import { getEngineeringMaterials, tagComponent } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FRM2';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Torque Box Frame 2';
  const mats = getEngineeringMaterials(THREE);

  const frame = buildBulkheadMesh(THREE, PYLON_STATIONS.FRAME_2_Z, 0.036, mats.aluminum, mats.structEdge, {
    holes: [
      { x: 0, y: 0.06, r: 0.11 },
      { x: 0, y: -0.21, r: 0.085 },
    ],
  });
  group.add(frame);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
