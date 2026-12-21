import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../materials.js";
import { PYLON_STATIONS } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-HEATSHIELD';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Heat Shield Panel';
  const mats = getEngineeringMaterials(THREE);

  // Tapered triangular aft pylon tailcone / heat shield fairing matching Figure 3
  const shape = new THREE.Shape();
  shape.moveTo(PYLON_STATIONS.AEMB_Z, -0.30);
  shape.lineTo(PYLON_STATIONS.AEMB_Z, 0.50);
  shape.lineTo(PYLON_STATIONS.TAIL_TIP_Z, 0.84);
  shape.lineTo(PYLON_STATIONS.TAIL_TIP_Z, 0.62);
  shape.quadraticCurveTo(-2.15, -0.10, PYLON_STATIONS.AEMB_Z, -0.30);
  shape.closePath();

  // Thin vertical side panels on left & right representing heat shield walls
  for (const side of [-1, 1]) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -0.012);
    const mesh = new THREE.Mesh(geo, mats.inconelHeatShield);
    // ExtrudeGeometry shape XY maps X->z, Y->y via rotateY
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.x = side * 0.255;
    addCadEdges(THREE, mesh, mats.structEdge, 26);
    group.add(mesh);

    // 4 vertical stiffener ribs exposed on the aft heat shield bay (Figure 3 signature detail!)
    for (let i = 0; i < 4; i++) {
      const rz = -1.38 - i * 0.36;
      const ribH = 0.72 - i * 0.14;
      const ry = 0.12 + i * 0.15;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.032, ribH, 0.035), mats.titanium);
      rib.position.set(side * 0.262, ry, rz);
      group.add(rib);
    }
  }

  // Curved lower exhaust shield trough built from sloped plate segments (no Y-scale distortion)
  const troughStations = [
    { z: -1.16, y: -0.29, w: 0.49 },
    { z: -1.62, y: -0.14, w: 0.48 },
    { z: -2.18, y: 0.16, w: 0.38 },
    { z: -2.72, y: 0.44, w: 0.22 },
    { z: PYLON_STATIONS.TAIL_TIP_Z, y: 0.62, w: 0.10 },
  ];
  for (let i = 0; i < troughStations.length - 1; i++) {
    const a = troughStations[i];
    const b = troughStations[i + 1];
    const len = Math.hypot(b.z - a.z, b.y - a.y);
    const angle = Math.atan2(b.y - a.y, a.z - b.z);
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry((a.w + b.w) * 0.5, 0.028, len + 0.02),
      mats.inconelHeatShield
    );
    seg.position.set(0, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
    seg.rotation.x = angle;
    addCadEdges(THREE, seg, mats.structEdge, 32);
    group.add(seg);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
