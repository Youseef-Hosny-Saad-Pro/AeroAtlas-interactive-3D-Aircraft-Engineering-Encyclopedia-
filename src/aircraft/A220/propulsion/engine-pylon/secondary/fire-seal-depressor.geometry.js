import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../materials.js";
import { samplePylonSection } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FIRESD';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Fire Seal Depressor';
  const mats = getEngineeringMaterials(THREE);

  const zPts = [0.92, 0.45, -0.08, -0.58, -1.05];
  for (let i = 0; i < zPts.length - 1; i++) {
    const a = samplePylonSection(zPts[i]);
    const b = samplePylonSection(zPts[i + 1]);
    const len = Math.hypot(b.z - a.z, b.yBot - a.yBot);
    const angle = Math.atan2(b.yBot - a.yBot, a.z - b.z);
    const avgW = (a.hw + b.hw) * 1.12;

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(avgW, 0.032, len + 0.01),
      mats.titaniumForged
    );
    bar.position.set(0, (a.yBot + b.yBot) * 0.5 - 0.032, (a.z + b.z) * 0.5);
    bar.rotation.x = angle;
    addCadEdges(THREE, bar, mats.structEdge, 40);
    group.add(bar);

    const seal = new THREE.Mesh(
      new THREE.BoxGeometry(avgW + 0.04, 0.016, len + 0.01),
      mats.elastomerSeal
    );
    seal.position.set(0, (a.yBot + b.yBot) * 0.5 - 0.056, (a.z + b.z) * 0.5);
    seal.rotation.x = angle;
    group.add(seal);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
