import { getEngineeringMaterials, tagComponent } from "../../../materials.js";
import { PYLON_STATIONS } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-SEAL';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Pylon-to-Wing Seal';
  const mats = getEngineeringMaterials(THREE);

  // Twin upper elastomeric aerodynamic seal strips hugging the upper pylon-wing seam
  for (const side of [-1, 1]) {
    const pts = [
      new THREE.Vector3(side * 0.29, 0.42, -0.35),
      new THREE.Vector3(side * 0.30, 0.52, -1.14),
      new THREE.Vector3(side * 0.24, 0.62, -1.68),
      new THREE.Vector3(side * 0.14, 0.74, -2.42),
      new THREE.Vector3(side * 0.05, 0.85, PYLON_STATIONS.TAIL_TIP_Z),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const seal = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.024, 6, false), mats.elastomerSeal);
    group.add(seal);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
