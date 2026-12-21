import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection, PYLON_STATIONS } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FIT-R34';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Wing Attach Fittings R3 & R4';
  const mats = getEngineeringMaterials(THREE);

  const z = PYLON_STATIONS.AEMB_Z - 0.06;
  const sec = samplePylonSection(z);

  for (const side of [-1, 1]) {
    // Sculpted upper shoulder lug (R3 port / R4 starboard) matching Figure 5
    const lugShape = new THREE.Shape();
    lugShape.moveTo(-0.105, -0.04);
    lugShape.lineTo(0.105, -0.04);
    lugShape.lineTo(0.072, 0.19);
    lugShape.absarc(0, 0.19, 0.072, 0, Math.PI, false);
    lugShape.closePath();

    const bore = new THREE.Path();
    bore.absarc(0, 0.19, 0.032, 0, Math.PI * 2, true);
    lugShape.holes.push(bore);

    const geo = new THREE.ExtrudeGeometry(lugShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 18,
    });
    geo.translate(0, 0, -0.036);
    const lug = new THREE.Mesh(geo, mats.titanium);
    lug.position.set(side * 0.225, sec.yTop - 0.01, z);
    lug.rotation.y = Math.PI / 2;
    addCadEdges(THREE, lug, mats.structEdge, 28);
    group.add(lug);

    // Outer stepped shear bushing collar + Fuse Pin (Figure 5 callout)
    const pinY = sec.yTop + 0.18;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.095, 18), mats.titaniumForged);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(side * 0.225, pinY, z);
    group.add(collar);

    const fusePin = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.135, 18), mats.steelFastener);
    fusePin.rotation.z = Math.PI / 2;
    fusePin.position.set(side * 0.225, pinY, z);
    group.add(fusePin);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
