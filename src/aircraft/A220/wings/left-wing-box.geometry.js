import { getEngineeringMaterials, tagComponent, addCadEdges } from "../materials.js";

export const COMPONENT_ID = 'WING-L-BOX';

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Left Wing Box (Spars, Ribs & Pylon Brackets)';
  const mats = getEngineeringMaterials(THREE);

  const rootX = -1.68;
  const tipX = -16.2;

  const frontZ = (t) => 1.55 - t * 3.85;
  const rearZ = (t) => -1.35 - t * 3.65;
  const centerY = (t) => -0.88 + t * 1.38;
  const boxH = (t) => 0.44 * (1 - t * 0.56);

  // Front Spar & Rear Spar beams
  for (const isFront of [true, false]) {
    const segs = 12;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pts.push(new THREE.Vector3(rootX + (tipX - rootX) * t, centerY(t), isFront ? frontZ(t) : rearZ(t)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const spar = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, isFront ? 0.085 : 0.078, 6, false), mats.cfrp);
    spar.scale.set(1.0, 2.1, 0.55);
    // Offset Y after scale compensation
    spar.position.y = centerY(0) * (1 - 2.1) + 0.05;
    group.add(spar);

    // Build crisp individual rectangular spar segments so scaling doesn't distort dihedral
    group.remove(spar);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) / 2;
      const p0 = new THREE.Vector3(rootX + (tipX - rootX) * t0, centerY(t0), isFront ? frontZ(t0) : rearZ(t0));
      const p1 = new THREE.Vector3(rootX + (tipX - rootX) * t1, centerY(t1), isFront ? frontZ(t1) : rearZ(t1));
      const len = p0.distanceTo(p1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, boxH(tm), 0.065), mats.cfrp);
      seg.position.copy(p0).add(p1).multiplyScalar(0.5);
      seg.lookAt(p1);
      seg.rotateY(Math.PI / 2);
      addCadEdges(THREE, seg, mats.structEdge, 35);
      group.add(seg);
    }
  }

  // 14 Internal Wing Ribs spanning between front & rear spar
  const ribCount = 14;
  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const x = rootX + (tipX - rootX) * t;
    const zF = frontZ(t);
    const zR = rearZ(t);
    const chord = zF - zR;
    const h = boxH(t) * 0.94;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.048, h, chord), mats.aluminumDark);
    rib.position.set(x, centerY(t), (zF + zR) / 2);
    addCadEdges(THREE, rib, mats.structEdge, 35);
    group.add(rib);
  }

  // Underwing Pylon Attach Brackets at X = -5.6 (aligned with wing front spar & pylon R1/R3-R4 stations)
  const pX = -5.6;
  const pT = (pX - rootX) / (tipX - rootX);
  const wingBotY = centerY(pT) - boxH(pT) * 0.5;
  const sparFrontAtPylon = frontZ(pT);
  for (const bz of [sparFrontAtPylon, sparFrontAtPylon - 0.62]) {
    const brkt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.28), mats.titaniumForged);
    brkt.position.set(pX, wingBotY - 0.08, bz);
    addCadEdges(THREE, brkt, mats.structEdge, 30);
    group.add(brkt);
  }

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'wings' });
}
