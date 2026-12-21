import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../materials.js";

export const COMPONENT_ID = 'PROP-ENG-L-NAC';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Engine Nacelle (Translucent Fan Cowl)';
  const mats = getEngineeringMaterials(THREE);

  // Outer aerodynamic barrel (open-ended lathe profile so fan & core shine through!)
  const pts = [
    new THREE.Vector2(0.96, 1.98),  // inner inlet lip
    new THREE.Vector2(1.06, 2.06),  // leading lip crest
    new THREE.Vector2(1.16, 1.85),
    new THREE.Vector2(1.22, 1.15),
    new THREE.Vector2(1.20, 0.20),
    new THREE.Vector2(1.04, -0.78),
    new THREE.Vector2(0.84, -1.55), // bypass nozzle exit
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.rotateX(Math.PI / 2);

  const cowl = new THREE.Mesh(geo, mats.glassNacelle);
  cowl.renderOrder = 9;
  group.add(cowl);

  // Crisp polished aluminum anti-ice intake lip ring
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.068, 12, 38), mats.aluminum);
  lip.position.z = 1.98;
  group.add(lip);

  // Structural fan cowl ring frames faintly visible
  for (const fz of [1.4, 0.45, -0.6]) {
    const r = fz < 0 ? 1.07 : 1.19;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 36), mats.shellEdge);
    frame.position.z = fz;
    frame.raycast = () => {};
    group.add(frame);
  }

  return tagComponent(group, COMPONENT_ID, { isShell: true, assemblyGroup: 'propulsion' });
}
