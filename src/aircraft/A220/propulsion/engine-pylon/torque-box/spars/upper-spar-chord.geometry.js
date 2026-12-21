import { getEngineeringMaterials, tagComponent, createRivetLine } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-USCHORD';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Upper Spar Chord';
  const mats = getEngineeringMaterials(THREE);

  const zStations = [1.05, 0.56, 0.08, -0.40, -0.78, -1.14, -1.62];

  // Left and Right machined L-section corner chords along top edges of torque box
  for (const side of [-1, 1]) {
    const pts = zStations.map((z) => {
      const s = samplePylonSection(z);
      return new THREE.Vector3(side * (s.hw - 0.012), s.yTop - 0.012, z);
    });
    const curve = new THREE.CatmullRomCurve3(pts);

    // Primary flange bar
    const barGeo = new THREE.TubeGeometry(curve, 24, 0.022, 6, false);
    const bar = new THREE.Mesh(barGeo, mats.titanium);
    group.add(bar);

    // Vertical drop leg plate between stations
    for (let i = 0; i < zStations.length - 1; i++) {
      const a = samplePylonSection(zStations[i]);
      const b = samplePylonSection(zStations[i + 1]);
      const len = Math.hypot(b.z - a.z, b.yTop - a.yTop);
      const angle = Math.atan2(b.yTop - a.yTop, a.z - b.z);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, len + 0.01), mats.titaniumForged);
      leg.position.set(
        side * ((a.hw + b.hw) / 2 - 0.008),
        (a.yTop + b.yTop) / 2 - 0.03,
        (a.z + b.z) / 2
      );
      leg.rotation.x = angle;
      group.add(leg);

      // Instanced fastener row along chord flange (Figure 4 detail!)
      const rivets = createRivetLine(
        THREE,
        [side * (a.hw - 0.012), a.yTop + 0.006, a.z - 0.04],
        [side * (b.hw - 0.012), b.yTop + 0.006, b.z + 0.04],
        7,
        0.0055,
        mats.steelFastener
      );
      group.add(rivets);
    }
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
