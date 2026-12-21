import { getEngineeringMaterials, tagComponent } from "../../../materials.js";

export const COMPONENT_ID = 'PROP-PYLON-L-TBOX';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Pylon Torque Box Structure';
  const mats = getEngineeringMaterials(THREE);

  // Torque box coordinate marker frame (tiny internal shear-tie gusset)
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), mats.titanium);
  tie.position.set(0, 0.25, -0.3);
  tie.visible = false;
  group.add(tie);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
