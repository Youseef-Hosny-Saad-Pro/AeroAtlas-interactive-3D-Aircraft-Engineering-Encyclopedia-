import { getEngineeringMaterials, tagComponent, addCadEdges } from "../materials.js";

export const COMPONENT_ID = 'FUS-SKIN';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Fuselage Outer Skin (Glass Loft)';
  const mats = getEngineeringMaterials(THREE);

  // Smooth profile along Z using LatheGeometry rotated so Y_lathe -> +Z
  const pts = [
    new THREE.Vector2(0.0, -17.4),  // tail cone tip
    new THREE.Vector2(0.28, -16.8),
    new THREE.Vector2(0.68, -15.4),
    new THREE.Vector2(1.18, -13.2),
    new THREE.Vector2(1.62, -10.6),
    new THREE.Vector2(1.83, -8.4),
    new THREE.Vector2(1.85, -5.0),
    new THREE.Vector2(1.85, 0.0),
    new THREE.Vector2(1.85, 6.2),
    new THREE.Vector2(1.84, 9.5),
    new THREE.Vector2(1.74, 11.4),
    new THREE.Vector2(1.48, 13.0),
    new THREE.Vector2(1.06, 14.4),
    new THREE.Vector2(0.58, 15.6),
    new THREE.Vector2(0.22, 16.3),
    new THREE.Vector2(0.0, 16.5),   // nose tip
  ];

  const geo = new THREE.LatheGeometry(pts, 44);
  geo.rotateX(Math.PI / 2);
  // Subtle A220 double-bubble elliptical cross-section feel
  geo.scale(0.98, 1.04, 1.0);

  const skin = new THREE.Mesh(geo, mats.glassShell);
  skin.renderOrder = 10;
  group.add(skin);

  // Crisp subtle meridian silhouette lines on glass skin
  const linePts = [];
  for (const angDeg of [0, 90, 180, 270]) {
    const a = (angDeg * Math.PI) / 180;
    const ptsArc = pts.map((p) => new THREE.Vector3(Math.cos(a) * p.x * 0.98, Math.sin(a) * p.x * 1.04, p.y));
    const curveGeo = new THREE.BufferGeometry().setFromPoints(ptsArc);
    linePts.push(new THREE.Line(curveGeo, mats.shellEdge));
  }
  for (const l of linePts) {
    l.raycast = () => {};
    group.add(l);
  }

  // Cockpit glazing band (forward-upper crown)
  const cockpitGeo = new THREE.CylinderGeometry(1.18, 1.56, 1.65, 24, 1, true, -0.82, 1.64);
  cockpitGeo.rotateX(Math.PI / 2);
  const cockpit = new THREE.Mesh(cockpitGeo, mats.glassCockpit);
  cockpit.position.set(0, 0.42, 13.15);
  cockpit.rotation.x = 0.24;
  cockpit.renderOrder = 12;
  group.add(cockpit);

  // Subtle wing-to-body belly fairing
  const fairingGeo = new THREE.BoxGeometry(3.85, 0.85, 7.6);
  const fairing = new THREE.Mesh(fairingGeo, mats.glassShell);
  fairing.position.set(0, -1.58, -0.6);
  fairing.scale.set(1.0, 0.95, 1.0);
  addCadEdges(THREE, fairing, mats.shellEdge, 40);
  fairing.renderOrder = 9;
  group.add(fairing);

  return tagComponent(group, COMPONENT_ID, { isShell: true, assemblyGroup: 'fuselage' });
}
