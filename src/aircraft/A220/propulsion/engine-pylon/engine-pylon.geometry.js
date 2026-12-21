import { getEngineeringMaterials, tagComponent } from "../../materials.js";

export const COMPONENT_ID = 'PROP-PYLON-L';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Left Engine Pylon Assembly';
  const mats = getEngineeringMaterials(THREE);

  // Local datum origin marker (tiny subtle reference cross, non-clickable)
  const datumMat = new THREE.MeshBasicMaterial({ color: 0x0f3d6e, transparent: true, opacity: 0.4 });
  const datumBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.008, 0.008), datumMat);
  datumBar.raycast = () => {};
  group.add(datumBar);

  // Subtle internal structural bracket anchor ring at origin
  const anchor = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 16), mats.titaniumForged);
  anchor.position.set(0, 0, 0);
  anchor.rotation.y = Math.PI / 2;
  anchor.visible = false;
  group.add(anchor);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
