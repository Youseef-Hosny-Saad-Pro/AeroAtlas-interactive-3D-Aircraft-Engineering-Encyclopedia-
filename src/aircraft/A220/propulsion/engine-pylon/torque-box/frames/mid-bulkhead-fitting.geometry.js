import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { buildBulkheadMesh, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-MIDBF';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Mid Bulkhead Fitting';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.MID_BULKHEAD_Z;
  const blk = buildBulkheadMesh(THREE, z, 0.055, mats.titanium, mats.structEdge, {
    holes: [{ x: 0, y: 0.05, r: 0.11 }],
  });
  group.add(blk);

  // Machined lower side lug boss visible in Figure 4
  const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 16), mats.titaniumForged);
  lug.rotation.z = Math.PI / 2;
  lug.position.set(-0.33, -0.30, z);
  addCadEdges(THREE, lug, mats.structEdge, 30);
  group.add(lug);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 14), mats.steelFastener);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(-0.33, -0.30, z);
  group.add(pin);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
