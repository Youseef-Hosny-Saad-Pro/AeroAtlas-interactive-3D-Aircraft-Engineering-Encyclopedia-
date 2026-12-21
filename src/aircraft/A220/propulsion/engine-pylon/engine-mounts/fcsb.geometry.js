import { getEngineeringMaterials, tagComponent, addCadEdges, createRivetLine } from "../../../materials.js";
import { PYLON_STATIONS } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-FCSB';

/**
 * Helper to orient a cylinder/strut accurately between two 3D points.
 */
function buildStrut(THREE, a, b, radius, radialSegs, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, radialSegs),
    material
  );
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Helper to build a lofted curved Thumbnail Fairing shell matching Figure 7.
 * Includes the subtle raised central teardrop crown blending into the FEMB arch.
 */
function buildThumbnailFairingGeo(THREE, zStart, zEnd, hwAt, yTopAt) {
  const zSegs = 22;
  const xSegs = 18;
  const positions = [];
  const indices = [];

  for (let iz = 0; iz <= zSegs; iz++) {
    const t = iz / zSegs; // 0 = aft (FEMB), 1 = forward (nose)
    const z = zStart + (zEnd - zStart) * t;
    const hw = hwAt(t) + 0.012;
    const yEdge = yTopAt(t);

    // Overall fairing arch height tapers from FEMB crown down onto nose crossbeam
    const baseArchH = 0.43 * Math.pow(1 - t, 0.85) + 0.032;

    // Signature central teardrop/thumbnail raised ridge (prominent across aft-mid 78%)
    const blisterLong = t < 0.82 ? Math.sin((t / 0.82) * Math.PI * 0.85 + 0.45) * Math.pow(1 - t / 0.82, 0.45) : 0;

    for (let ix = 0; ix <= xSegs; ix++) {
      const s = ix / xSegs; // 0..1 across port..starboard
      const u = s * 2 - 1;  // -1..+1
      const theta = Math.PI * s; // 0..PI
      const x = u * hw;

      const archProfile = Math.pow(Math.max(0, Math.sin(theta)), 0.6);
      const blisterWidth = Math.exp(-(u * u) / 0.22);
      const blisterH = Math.max(0, 0.048 * blisterLong * blisterWidth);

      const y = yEdge + baseArchH * archProfile + blisterH;
      positions.push(x, y, z);
    }
  }

  const stride = xSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let ix = 0; ix < xSegs; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Fan Cowling Support Beam (FCSB)';
  const mats = getEngineeringMaterials(THREE);

  const zStart = PYLON_STATIONS.FEMB_Z + 0.04; // 1.09 (flush forward of FEMB plate)
  const zEnd = PYLON_STATIONS.FCSB_TIP_Z;      // 2.72
  const len = zEnd - zStart;

  const hwAt = (t) => 0.252 + (0.212 - 0.252) * t;
  const yTopAt = (t) => -0.02 + (-0.12 - -0.02) * t;
  const yBotAt = (t) => -0.155 + (-0.215 - -0.155) * t;

  // 1. Twin tapered side hinge rails with upper flanged rivet lines & lower hinge lugs
  for (const side of [-1, 1]) {
    const railShape = new THREE.Shape();
    railShape.moveTo(zStart, yBotAt(0));
    railShape.lineTo(zEnd, yBotAt(1));
    railShape.lineTo(zEnd, yTopAt(1));
    railShape.lineTo(zStart, yTopAt(0));
    railShape.closePath();

    const railGeo = new THREE.ExtrudeGeometry(railShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    railGeo.translate(0, 0, -0.016);
    // Rotate so local X (+Z station) aligns with world +Z
    railGeo.rotateY(-Math.PI / 2);

    const rail = new THREE.Mesh(railGeo, mats.aluminum);
    const midHw = (hwAt(0) + hwAt(1)) / 2;
    const sweepAng = Math.atan2(hwAt(1) - hwAt(0), len);
    rail.position.set(side * midHw, 0, 0);
    rail.rotation.y = side * sweepAng;
    // Anchor so rail centerline tracks exact FEMB width at zStart and tapers to hwAt(1) at zEnd
    rail.position.x = side * (midHw - Math.sin(sweepAng) * ((zStart + zEnd) / 2));
    addCadEdges(THREE, rail, mats.structEdge, 28);
    group.add(rail);

    // Build cleanly placed rail top flange strip + rivet line in world-aligned frame
    const pAft = new THREE.Vector3(side * hwAt(0), yTopAt(0) + 0.004, zStart);
    const pFwd = new THREE.Vector3(side * hwAt(1), yTopAt(1) + 0.004, zEnd);
    const flangeMid = new THREE.Vector3().addVectors(pAft, pFwd).multiplyScalar(0.5);
    const flangeDir = new THREE.Vector3().subVectors(pFwd, pAft);
    const flangeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.016, flangeDir.length()), mats.aluminum);
    flangeStrip.position.copy(flangeMid);
    flangeStrip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), flangeDir.clone().normalize());
    addCadEdges(THREE, flangeStrip, mats.structEdge, 30);
    group.add(flangeStrip);

    // Fastener line along upper rail flange (Figure 7 perimeter holes/rivets)
    group.add(
      createRivetLine(
        THREE,
        [side * hwAt(0.04), yTopAt(0.04) + 0.014, zStart + len * 0.04],
        [side * hwAt(0.96), yTopAt(0.96) + 0.014, zStart + len * 0.96],
        14,
        0.0055,
        mats.steelFastener
      )
    );

    // Fan Cowling Hinge Fittings — 3 robust lower-outboard clevis lugs per side (Figure 7)
    for (const t of [0.18, 0.48, 0.78]) {
      const hz = zStart + t * len;
      const hx = side * (hwAt(t) + 0.022);
      const hy = yBotAt(t) - 0.018;

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.068, 0.088), mats.titanium);
      bracket.position.set(hx, hy, hz);
      addCadEdges(THREE, bracket, mats.structEdge, 28);
      group.add(bracket);

      const lugEar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.072, 14), mats.titaniumForged);
      lugEar.rotation.x = Math.PI / 2;
      lugEar.position.set(hx + side * 0.018, hy - 0.028, hz);
      addCadEdges(THREE, lugEar, mats.structEdge, 32);
      group.add(lugEar);

      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.096, 12), mats.steelFastener);
      hingePin.rotation.x = Math.PI / 2;
      hingePin.position.set(hx + side * 0.018, hy - 0.028, hz);
      group.add(hingePin);
    }
  }

  // 2. Internal transverse bulkhead frames with lightening holes (matching Figure 7 open bays)
  const frameStations = [
    { t: 0.02, thick: 0.036, mat: mats.titanium, holeR: 0.048, hasTieClevis: false },
    { t: 0.44, thick: 0.042, mat: mats.aluminumDark, holeR: 0.046, hasTieClevis: true },
    { t: 0.74, thick: 0.034, mat: mats.aluminumDark, holeR: 0.042, hasTieClevis: false },
    { t: 0.96, thick: 0.038, mat: mats.aluminum, holeR: 0.032, hasTieClevis: false },
  ];

  for (const st of frameStations) {
    const fz = zStart + st.t * len;
    const fhw = hwAt(st.t) - 0.01;
    const fyTop = yTopAt(st.t);
    const fyBot = yBotAt(st.t);
    const fCenterY = (fyTop + fyBot) / 2;
    const fHeight = fyTop - fyBot;

    const frameShape = new THREE.Shape();
    frameShape.moveTo(-fhw, -fHeight / 2);
    frameShape.lineTo(fhw, -fHeight / 2);
    frameShape.lineTo(fhw, fHeight / 2);
    // Subtle arched top matching Figure 7 internal rib profile
    frameShape.quadraticCurveTo(0, fHeight / 2 + 0.048, -fhw, fHeight / 2);
    frameShape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0, Math.min(st.holeR, fHeight * 0.36), 0, Math.PI * 2, true);
    frameShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: st.thick,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
      curveSegments: 16,
    });
    frameGeo.translate(0, 0, -st.thick / 2);
    const frameMesh = new THREE.Mesh(frameGeo, st.mat);
    frameMesh.position.set(0, fCenterY, fz);
    addCadEdges(THREE, frameMesh, mats.structEdge, 28);
    group.add(frameMesh);
  }

  // 3. Lower recessed structural floor tray with circular lightening cutouts (Figure 7)
  const floorLen = len * 0.94;
  const floorMidT = 0.49;
  const floorZ = zStart + floorMidT * len;
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-hwAt(0.02) + 0.012, -floorLen / 2);
  floorShape.lineTo(hwAt(0.02) - 0.012, -floorLen / 2);
  floorShape.lineTo(hwAt(0.96) - 0.012, floorLen / 2);
  floorShape.lineTo(-hwAt(0.96) + 0.012, floorLen / 2);
  floorShape.closePath();
  for (const hy of [-0.42, 0.0, 0.42]) {
    const hole = new THREE.Path();
    hole.absarc(0, hy, 0.078, 0, Math.PI * 2, true);
    floorShape.holes.push(hole);
  }
  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.014, bevelEnabled: false, curveSegments: 16 });
  const floorMesh = new THREE.Mesh(floorGeo, mats.aluminum);
  floorMesh.position.set(0, yBotAt(floorMidT) + 0.016, floorZ);
  floorMesh.rotation.x = Math.PI / 2 + Math.atan2(yBotAt(0) - yBotAt(1), len);
  addCadEdges(THREE, floorMesh, mats.structEdge, 30);
  group.add(floorMesh);

  // 4. Twin diagonal FCSB Tie Rods connecting FEMB upper lugs -> mid FCSB bulkhead clevises (Figure 7)
  const rodT = 0.44;
  const rodZ = zStart + rodT * len;
  for (const side of [-1, 1]) {
    // Exact aft pin coordinates match femb.geometry.js twin upper FCSB Tie Rod Attach Fittings
    const pAft = new THREE.Vector3(side * 0.175, 0.335, PYLON_STATIONS.FEMB_Z);
    const pFwd = new THREE.Vector3(side * 0.155, yTopAt(rodT) + 0.026, rodZ);

    // Lower forward clevis attach bracket on mid FCSB bulkhead
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.068, 0.062), mats.titanium);
    clevis.position.set(pFwd.x, pFwd.y - 0.018, pFwd.z);
    addCadEdges(THREE, clevis, mats.structEdge, 30);
    group.add(clevis);

    const clevisPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.062, 12), mats.steelFastener);
    clevisPin.rotation.z = Math.PI / 2;
    clevisPin.position.copy(pFwd);
    group.add(clevisPin);

    // Main tubular tie rod strut
    const rod = buildStrut(THREE, pAft, pFwd, 0.017, 14, mats.titaniumForged);
    addCadEdges(THREE, rod, mats.structEdge, 35);
    group.add(rod);

    // Threaded end turnbuckle collars near both clevis ends
    const dir = new THREE.Vector3().subVectors(pFwd, pAft);
    for (const frac of [0.12, 0.88]) {
      const collarA = pAft.clone().addScaledVector(dir, frac - 0.045);
      const collarB = pAft.clone().addScaledVector(dir, frac + 0.045);
      const collar = buildStrut(THREE, collarA, collarB, 0.024, 8, mats.steelFastener);
      group.add(collar);
    }
  }

  // 5. Inlet Cowling Sling Attach Point (Figure 7 — forward internal lift clevis lug & bushing)
  const slingT = 0.81;
  const slingZ = zStart + slingT * len;
  const slingX = -0.085;
  const slingBaseY = yBotAt(slingT) + 0.024;
  const slingPad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.12), mats.titanium);
  slingPad.position.set(slingX, slingBaseY, slingZ);
  addCadEdges(THREE, slingPad, mats.structEdge, 28);
  group.add(slingPad);

  const slingBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.036, 16), mats.titaniumForged);
  slingBoss.position.set(slingX, slingBaseY + 0.024, slingZ);
  addCadEdges(THREE, slingBoss, mats.structEdge, 32);
  group.add(slingBoss);

  const slingBore = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.042, 12), mats.elastomerSeal);
  slingBore.position.set(slingX, slingBaseY + 0.024, slingZ);
  group.add(slingBore);

  // 6. Thumbnail Fairing — removable aerodynamic upper shell (Figure 7)
  // Marked userData.isShell = true so it remains crisp see-through glass when FCSB is inspected,
  // closes solid in Solid mode, and hides cleanly in Internal cutaway mode.
  const fZ0 = PYLON_STATIONS.FEMB_Z;
  const fZ1 = zEnd - 0.02;
  const fairingGeo = buildThumbnailFairingGeo(THREE, fZ0, fZ1, hwAt, yTopAt);
  const fairingMesh = new THREE.Mesh(fairingGeo, mats.glassShell.clone());
  fairingMesh.name = 'Thumbnail Fairing';
  fairingMesh.userData.isShell = true;
  addCadEdges(THREE, fairingMesh, mats.shellEdge, 26);

  // Subtle CAD contour lines outlining the central thumbnail ridge and side shoulders
  for (const s of [0.22, 0.5, 0.78]) {
    const pts = [];
    const u = s * 2 - 1;
    const archProfile = Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.6);
    const blisterWidth = Math.exp(-(u * u) / 0.22);
    for (let iz = 0; iz <= 18; iz++) {
      const t = iz / 18;
      const z = fZ0 + (fZ1 - fZ0) * t;
      const hw = hwAt(t) + 0.012;
      const yEdge = yTopAt(t);
      const baseArchH = 0.43 * Math.pow(1 - t, 0.85) + 0.032;
      const blisterLong = t < 0.82 ? Math.sin((t / 0.82) * Math.PI * 0.85 + 0.45) * Math.pow(1 - t / 0.82, 0.45) : 0;
      const blisterH = Math.max(0, 0.048 * blisterLong * blisterWidth);
      pts.push(new THREE.Vector3(u * hw, yEdge + baseArchH * archProfile + blisterH + 0.002, z));
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(lineGeo, mats.shellEdge);
    line.raycast = () => {};
    fairingMesh.add(line);
  }
  group.add(fairingMesh);

  // Aft perimeter fastener row arching over the Thumbnail Fairing aft flange
  const aftArchPts = 11;
  const rivetGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.008, 6);
  const archRivets = new THREE.InstancedMesh(rivetGeo, mats.steelFastener.clone(), aftArchPts);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < aftArchPts; i++) {
    const s = i / (aftArchPts - 1);
    const u = s * 2 - 1;
    const x = u * (hwAt(0) + 0.01);
    const y = yTopAt(0) + 0.43 * Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.6);
    dummy.position.set(x, y, PYLON_STATIONS.FEMB_Z + 0.02);
    dummy.rotation.set(0, 0, -u * 0.6);
    dummy.updateMatrix();
    archRivets.setMatrixAt(i, dummy.matrix);
  }
  archRivets.instanceMatrix.needsUpdate = true;
  archRivets.raycast = () => {};
  archRivets.userData.isShell = true;
  group.add(archRivets);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'propulsion' });
}
