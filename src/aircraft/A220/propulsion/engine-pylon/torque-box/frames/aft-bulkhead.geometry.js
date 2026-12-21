import { getEngineeringMaterials, tagComponent } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-AFTBLK';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Aft Bulkhead';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.AFT_BULKHEAD_Z;
  const blk = buildBulkheadMesh(THREE, z, 0.08, mats.titanium, mats.structEdge, {
    holes: [{ x: 0, y: 0.22, r: 0.115 }],
  });
  group.add(blk);

  // Flanged stiffening ring around aft bulkhead circular cutout
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 10, 22), mats.titaniumForged);
  ring.position.set(0, 0.22, z);
  group.add(ring);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
