import { getEngineeringMaterials, tagComponent } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FRM3';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Torque Box Frame 3';
  const mats = getEngineeringMaterials(THREE);

  const frame = buildBulkheadMesh(THREE, PYLON_STATIONS.FRAME_3_Z, 0.04, mats.aluminum, mats.structEdge, {
    holes: [
      { x: 0, y: 0.09, r: 0.125 },
      { x: 0, y: -0.23, r: 0.095 },
    ],
  });
  group.add(frame);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
