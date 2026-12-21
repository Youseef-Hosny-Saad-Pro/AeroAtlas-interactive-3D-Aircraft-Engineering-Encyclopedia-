import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../materials.js";
import { samplePylonSection } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FFAS';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Forward Fairing Attach Structure';
  const mats = getEngineeringMaterials(THREE);

  // Curved arch lattice ribs arching above the forward torque box (Figure 3 signature shape!)
  const archStations = [0.95, 0.56, 0.16, -0.24, -0.58];
  for (let i = 0; i < archStations.length; i++) {
    const z = archStations[i];
    const sec = samplePylonSection(z);
    const archH = 0.19 + i * 0.048;
    const hw = sec.hw + 0.015;

    const pts = [];
    const segs = 12;
    for (let s = 0; s <= segs; s++) {
      const ang = Math.PI * (s / segs);
      pts.push(new THREE.Vector3(Math.cos(ang) * hw, sec.yTop + Math.sin(ang) * archH, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.019, 6, false), mats.aluminum);
    addCadEdges(THREE, rib, mats.structEdge, 45);
    group.add(rib);
  }

  // Longitudinal upper crown stringer connecting arches
  const spinePts = archStations.map((z, i) => {
    const sec = samplePylonSection(z);
    return new THREE.Vector3(0, sec.yTop + 0.19 + i * 0.048, z);
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 16, 0.016, 6, false), mats.aluminumDark));

  // Side tie stringers
  for (const side of [-1, 1]) {
    const sidePts = archStations.map((z, i) => {
      const sec = samplePylonSection(z);
      return new THREE.Vector3(side * (sec.hw + 0.012) * 0.72, sec.yTop + (0.19 + i * 0.048) * 0.70, z);
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 16, 0.013, 6, false), mats.aluminumDark));
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
