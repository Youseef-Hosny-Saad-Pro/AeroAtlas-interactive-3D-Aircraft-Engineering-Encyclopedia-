import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../../materials.js";
import { samplePylonSection } from '../../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FIT-R1';

/**
 * Builds the articulated dogbone link matching Figure 5 (R1 Fitting Link)
 * spanning from the forward Fuse Pin to the aft Non-Fuse Pin.
 */
function buildDogboneLink(THREE, length, endRadius, thickness, webHeight, mat, edgeMat) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -endRadius);
  shape.lineTo(length * 0.25, -webHeight * 0.52);
  shape.lineTo(length * 0.75, -webHeight * 0.52);
  shape.lineTo(length, -endRadius);
  shape.absarc(length, 0, endRadius, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(length * 0.75, webHeight * 0.52);
  shape.lineTo(length * 0.25, webHeight * 0.52);
  shape.lineTo(0, endRadius);
  shape.absarc(0, 0, endRadius, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.closePath();

  const boreA = new THREE.Path();
  boreA.absarc(0, 0, endRadius * 0.44, 0, Math.PI * 2, true);
  shape.holes.push(boreA);

  const boreB = new THREE.Path();
  boreB.absarc(length, 0, endRadius * 0.44, 0, Math.PI * 2, true);
  shape.holes.push(boreB);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, mat);
  addCadEdges(THREE, mesh, edgeMat, 28);
  return mesh;
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Wing Attach Fitting R1 & Link';
  const mats = getEngineeringMaterials(THREE);

  // Sculpted R1 Fitting bolted along the upper spar web deck (Figure 5)
  const zFwd = -0.10;
  const zAft = -0.68;
  const secMid = samplePylonSection((zFwd + zAft) * 0.5);
  const secFwd = samplePylonSection(zFwd);
  const slope = Math.atan2(
    samplePylonSection(zAft).yTop - secFwd.yTop,
    zFwd - zAft
  );

  // Tapered long deck base pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.052, 0.86), mats.titaniumForged);
  pad.position.set(0, secMid.yTop + 0.02, -0.32);
  pad.rotation.x = slope;
  addCadEdges(THREE, pad, mats.structEdge, 28);
  group.add(pad);

  // Forward clevis lug ears holding the R1 Fuse Pin
  const lugY = secFwd.yTop + 0.055;
  for (const side of [-1, 1]) {
    const earShape = new THREE.Shape();
    earShape.moveTo(-0.08, 0);
    earShape.lineTo(0.08, 0);
    earShape.lineTo(0.068, 0.14);
    earShape.absarc(0, 0.14, 0.068, 0, Math.PI, false);
    earShape.closePath();
    const bore = new THREE.Path();
    bore.absarc(0, 0.14, 0.028, 0, Math.PI * 2, true);
    earShape.holes.push(bore);

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
      curveSegments: 16,
    });
    earGeo.translate(0, 0, -0.018);
    const ear = new THREE.Mesh(earGeo, mats.titanium);
    ear.position.set(side * 0.055, lugY, zFwd);
    ear.rotation.y = Math.PI / 2;
    addCadEdges(THREE, ear, mats.structEdge, 28);
    group.add(ear);
  }

  // R1 Fuse Pin (forward link pivot)
  const fusePinPos = new THREE.Vector3(0, lugY + 0.14, zFwd);
  const fusePin = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.165, 18), mats.steelFastener);
  fusePin.rotation.z = Math.PI / 2;
  fusePin.position.copy(fusePinPos);
  group.add(fusePin);

  // Articulated R1 Fitting Link sweeping aft & slightly up to the wing Non-Fuse Pin
  const nonFusePos = new THREE.Vector3(0, lugY + 0.25, zAft);
  const linkLen = fusePinPos.distanceTo(nonFusePos);
  const linkPitch = Math.atan2(nonFusePos.y - fusePinPos.y, fusePinPos.z - nonFusePos.z);
  const link = buildDogboneLink(THREE, linkLen, 0.066, 0.064, 0.095, mats.titanium, mats.structEdge);
  link.position.copy(fusePinPos);
  // Local +X -> -Z (aft) and tilted upward by linkPitch
  link.rotation.y = Math.PI / 2;
  link.rotation.z = linkPitch;
  group.add(link);

  // Non-Fuse Pin (aft wing-side spherical bearing pivot)
  const nonFusePin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 18), mats.steelFastener);
  nonFusePin.rotation.z = Math.PI / 2;
  nonFusePin.position.copy(nonFusePos);
  group.add(nonFusePin);

  // Flanged bushing collar ring on Non-Fuse Pin (visible signature detail in Figure 5)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.115, 18), mats.titaniumForged);
  collar.rotation.z = Math.PI / 2;
  collar.position.copy(nonFusePos);
  group.add(collar);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
