import { getEngineeringMaterials, tagComponent } from "../materials.js";

export const COMPONENT_ID = 'SYS-ROOT';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Primary Aircraft System Runs (Hydraulic, Fuel, Bleed, Electrical)';
  const mats = getEngineeringMaterials(THREE);

  // Fuselage spinal electrical harness (Indigo — ATA 24)
  const elec = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.25, 11.8),
    new THREE.Vector3(0.32, 0.25, 2.0),
    new THREE.Vector3(0.32, 0.25, -9.8),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(elec, 24, 0.045, 8, false), mats.sysElectrical));

  // Centerline hydraulic trunk (Amber — ATA 29)
  const hyd = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, -0.58, 10.5),
    new THREE.Vector3(-0.32, -0.68, 0.2),
    new THREE.Vector3(-0.32, -0.62, -12.8),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(hyd, 26, 0.042, 8, false), mats.sysHydraulic));

  // Wing fuel & bleed feeds branching to LH & RH pylons
  for (const side of [-1, 1]) {
    const fuel = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.1, -0.92, 0.1),
      new THREE.Vector3(side * 3.5, -0.65, 0.45),
      new THREE.Vector3(side * 5.6, -0.45, 0.85),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(fuel, 16, 0.048, 8, false), mats.sysFuel));

    const bleed = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.45, -0.78, 1.35),
      new THREE.Vector3(side * 3.2, -0.45, 1.05),
      new THREE.Vector3(side * 5.6, -0.25, 0.95),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(bleed, 16, 0.052, 8, false), mats.sysPneumatic));
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'systems' });
}
