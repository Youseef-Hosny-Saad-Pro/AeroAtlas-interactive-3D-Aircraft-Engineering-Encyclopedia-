import { getEngineeringMaterials, tagComponent } from "../materials.js";

export const COMPONENT_ID = 'LDG-MAIN';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Main Landing Gear Assemblies (LH & RH)';
  const mats = getEngineeringMaterials(THREE);

  // Ground sits at Y = -4.25. Main tire outer radius = 0.56 -> axle at Y = -3.69!
  const wheelY = -3.69;
  const gearZ = -1.25;

  for (const side of [-1, 1]) {
    const legX = side * 2.75;

    // Main oleo cylinder mounted to wing rear-spar/keel area
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 2.72, 16), mats.titaniumForged);
    strut.position.set(legX, -2.36, gearZ);
    group.add(strut);

    // Lower piston
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.72, 16), mats.aluminum);
    piston.position.set(legX, -3.38, gearZ);
    group.add(piston);

    // Diagonal side brace inward to fuselage keel
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.15, 10), mats.titanium);
    brace.position.set(legX - side * 0.65, -2.18, gearZ);
    brace.rotation.z = side * 0.68;
    group.add(brace);

    // Twin main wheels per leg flush on Y = -4.25
    for (const wSide of [-1, 1]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.34, 24), mats.rubberTire);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(legX + wSide * 0.32, wheelY, gearZ);
      group.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 16), mats.aluminum);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(legX + wSide * 0.32, wheelY, gearZ);
      group.add(rim);
    }
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'landing-gear' });
}
