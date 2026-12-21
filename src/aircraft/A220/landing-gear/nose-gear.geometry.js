import { getEngineeringMaterials, tagComponent } from "../materials.js";

export const COMPONENT_ID = 'LDG-NOSE';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Nose Landing Gear Assembly';
  const mats = getEngineeringMaterials(THREE);

  // Ground sits at Y = -4.25. Tire outer radius = 0.42 -> wheel axle at Y = -3.83!
  const wheelY = -3.83;
  const gearZ = 12.15;

  // Main oleo shock strut from fuselage wheel bay (-1.5) down to axle (-3.83)
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 2.35, 16), mats.titaniumForged);
  strut.position.set(0, -2.68, gearZ);
  group.add(strut);

  // Chrome lower piston
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 16), mats.aluminum);
  piston.position.set(0, -3.52, gearZ);
  group.add(piston);

  // Drag brace angling forward into nose bay
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.85, 10), mats.titanium);
  brace.position.set(0, -2.18, gearZ + 0.62);
  brace.rotation.x = 0.72;
  group.add(brace);

  // Twin wheels flush on Y = -4.25
  for (const side of [-1, 1]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24), mats.rubberTire);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(side * 0.24, wheelY, gearZ);
    group.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.25, 16), mats.aluminum);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(side * 0.24, wheelY, gearZ);
    group.add(rim);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'landing-gear' });
}
