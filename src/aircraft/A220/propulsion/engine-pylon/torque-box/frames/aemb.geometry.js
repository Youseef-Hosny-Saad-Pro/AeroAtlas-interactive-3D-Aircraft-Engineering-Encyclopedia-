import { getEngineeringMaterials, tagComponent } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-AEMB';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Aft Engine Mount Bulkhead (AEMB)';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.AEMB_Z;
  const blk = buildBulkheadMesh(THREE, z, 0.088, mats.titaniumForged, mats.structEdge, {
    holes: [{ x: 0, y: 0.14, r: 0.092 }],
  });
  group.add(blk);

  // Lower reinforced pad receiving the Aft Engine Mount Fitting (AEMF)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.19), mats.titaniumForged);
  pad.position.set(0, -0.47, z);
  group.add(pad);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
