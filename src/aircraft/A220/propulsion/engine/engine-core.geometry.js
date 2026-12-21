import { getEngineeringMaterials, tagComponent } from "../../materials.js";

export const COMPONENT_ID = 'PROP-ENG-L-CORE';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Geared Turbofan Core & Fan Rotor';
  const mats = getEngineeringMaterials(THREE);

  // Fan spinner nose cone
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 24), mats.titanium);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 1.62;
  group.add(spinner);

  // Fan disk hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 24), mats.steelFastener);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 1.18;
  group.add(hub);

  // 18 Wide-chord swept fan blades
  const bladeCount = 18;
  const bladeGeo = new THREE.BoxGeometry(0.032, 0.68, 0.32);
  for (let i = 0; i < bladeCount; i++) {
    const ang = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = ang;
    const blade = new THREE.Mesh(bladeGeo, mats.engineFan);
    blade.position.set(0, 0.64, 1.18);
    blade.rotation.y = 0.42;
    pivot.add(blade);
    group.add(pivot);
  }

  // Forward containment ring band
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.045, 10, 32), mats.titaniumForged);
  ring.position.z = 1.18;
  group.add(ring);

  // Engine core compressor & combustor barrel
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 2.35, 24), mats.engineCore);
  core.rotation.x = Math.PI / 2;
  core.position.z = -0.05;
  group.add(core);

  // Mount yoke collars matching FEMB (z≈+0.05 local -> world +2.60) & AEMF (z≈-2.12 local -> world +0.43)
  const fwdYoke = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.042, 8, 24), mats.titanium);
  fwdYoke.position.z = 0.05;
  group.add(fwdYoke);

  const aftYoke = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.042, 8, 24), mats.titanium);
  aftYoke.position.z = -1.65;
  group.add(aftYoke);

  // Exhaust nozzle & center plug
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.38, 0.95, 24), mats.engineExhaust);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -1.68;
  group.add(nozzle);

  const plug = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 20), mats.inconelHeatShield);
  plug.rotation.x = -Math.PI / 2;
  plug.position.z = -2.42;
  group.add(plug);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
