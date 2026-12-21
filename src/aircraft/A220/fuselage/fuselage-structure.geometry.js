import { getEngineeringMaterials, tagComponent } from "../materials.js";

export const COMPONENT_ID = 'FUS-FRAMES';

function fuselageRadiusAt(z) {
  if (z >= -8.4 && z <= 9.5) return 1.80;
  if (z > 9.5) {
    const t = Math.min(1, (z - 9.5) / 7.0);
    return 1.80 * Math.sqrt(Math.max(0.02, 1 - t * t));
  }
  const t = Math.min(1, (-8.4 - z) / 9.0);
  return 1.80 * (1 - t * 0.88);
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Fuselage Internal Frames, Stringers & Bulkheads';
  const mats = getEngineeringMaterials(THREE);

  // Circumferential frame rings (26 stations spaced cleanly along fuselage)
  for (let z = -15.2; z <= 13.6; z += 1.15) {
    const r = fuselageRadiusAt(z);
    if (r < 0.35) continue;
    const ringGeo = new THREE.TorusGeometry(r, r > 1.5 ? 0.036 : 0.026, 6, 30);
    const ring = new THREE.Mesh(ringGeo, mats.aluminumDark);
    ring.scale.set(0.98, 1.04, 1.0);
    ring.position.z = z;
    group.add(ring);
  }

  // Longitudinal stringers (8 primary tracks)
  const zVals = [-14.8, -11.5, -8.4, -4.0, 0.0, 4.0, 9.5, 12.6, 14.2];
  for (const angDeg of [0, 45, 90, 135, 180, 225, 270, 315]) {
    const a = (angDeg * Math.PI) / 180;
    const pts = zVals.map((z) => {
      const r = fuselageRadiusAt(z);
      return new THREE.Vector3(Math.cos(a) * r * 0.98, Math.sin(a) * r * 1.04, z);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.02, 5, false), mats.aluminum));
  }

  // Cabin floor deck beam structure
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.09, 20.5), mats.aluminumDark);
  floor.position.set(0, -0.34, 1.1);
  group.add(floor);

  // Forward & Aft Pressure Bulkheads
  const fwdBulkhead = new THREE.Mesh(new THREE.SphereGeometry(1.42, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.titanium);
  fwdBulkhead.rotation.x = Math.PI / 2;
  fwdBulkhead.scale.set(0.98, 1.04, 0.35);
  fwdBulkhead.position.set(0, 0, 12.9);
  group.add(fwdBulkhead);

  const aftBulkhead = new THREE.Mesh(new THREE.SphereGeometry(1.62, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.cfrp);
  aftBulkhead.rotation.x = -Math.PI / 2;
  aftBulkhead.scale.set(0.98, 1.04, 0.42);
  aftBulkhead.position.set(0, 0, -10.8);
  group.add(aftBulkhead);

  // Center wing-box carry-through keel & spars inside belly
  const centerBox = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.62, 3.2), mats.cfrpLight);
  centerBox.position.set(0, -1.02, 0.05);
  group.add(centerBox);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'fuselage' });
}
