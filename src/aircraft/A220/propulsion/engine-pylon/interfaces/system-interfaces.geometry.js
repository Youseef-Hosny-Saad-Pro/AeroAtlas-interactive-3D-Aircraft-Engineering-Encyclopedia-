import { getEngineeringMaterials, tagComponent, addCadEdges } from "../../../materials.js";
import { PYLON_STATIONS, samplePylonSection } from '../pylonProfile.js';

export const COMPONENT_ID = 'PROP-PYLON-L-SYSIF';

/**
 * Helper to place a green directional arrow cone aligned along (from -> to)
 * matching Figure 9's "Fluid Drain Path" legend arrows.
 */
function addDrainArrow(THREE, group, pos, dir, mat) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 8), mat);
  cone.position.copy(pos);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  group.add(cone);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.055, 6), mat);
  stem.position.copy(pos).addScaledVector(dir.clone().normalize(), -0.05);
  stem.quaternion.copy(cone.quaternion);
  group.add(stem);
}

/**
 * Helper to build a double-walled cylindrical Fuel Line Shroud housing (Figure 9 inset).
 */
function buildFuelShroud(THREE, pos, axisRotZ, shroudMat, flangeMat, edgeMat) {
  const g = new THREE.Group();
  g.position.copy(pos);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.17, 16), shroudMat);
  body.rotation.x = Math.PI / 2;
  addCadEdges(THREE, body, edgeMat, 32);
  g.add(body);

  for (const dz of [-0.088, 0.088]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 16), flangeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = dz;
    g.add(collar);
  }

  // Bottom drain port boss
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 10), shroudMat);
  boss.position.set(0, -0.065, 0);
  g.add(boss);

  if (axisRotZ) g.rotation.z = axisRotZ;
  return g;
}

export function createComponent(THREE) {
  const group = new THREE.Group();
  group.name = 'Pylon System Interfaces & Drainage';
  const mats = getEngineeringMaterials(THREE);

  // Dedicated Figure 9 accent materials (cloned/local so shared library stays untouched)
  const shroudRed = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    metalness: 0.35,
    roughness: 0.38,
  });
  const drainGreen = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    metalness: 0.25,
    roughness: 0.42,
  });
  const wetBayMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b63a3,
    metalness: 0.05,
    roughness: 0.28,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // ── 1. Existing Multi-System Trunk Lines (stopping cleanly at FEMB firewall z=1.04) ──
  // Engine Feed Fuel Line (Cobalt Blue — ATA 28, extending aft from wing spar into pylon)
  const fuelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, 0.66, -2.25),
    new THREE.Vector3(-0.11, 0.56, -1.65),
    new THREE.Vector3(-0.11, 0.44, -0.75),
    new THREE.Vector3(-0.11, 0.28, 0.25),
    new THREE.Vector3(-0.10, 0.14, 1.04),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(fuelCurve, 28, 0.028, 10, false), mats.sysFuel));

  // Motive Flow Fuel Line (parallel secondary fuel line, stainless/steel class, Figure 9)
  const motiveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.63, -2.18),
    new THREE.Vector3(-0.02, 0.51, -1.52),
    new THREE.Vector3(-0.02, 0.38, -0.78),
    new THREE.Vector3(-0.03, 0.24, 0.10),
    new THREE.Vector3(-0.03, 0.13, 1.04),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(motiveCurve, 26, 0.017, 8, false), mats.titanium));

  // Hydraulic supply & return lines (Amber/Copper — ATA 29)
  for (const offset of [-0.03, 0.03]) {
    const hydCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11 + offset, 0.54, -1.60),
      new THREE.Vector3(0.11 + offset, 0.42, -0.68),
      new THREE.Vector3(0.11 + offset, 0.27, 0.25),
      new THREE.Vector3(0.10 + offset, 0.12, 1.04),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(hydCurve, 22, 0.015, 8, false), mats.sysHydraulic));
  }

  // Pneumatic bleed air duct (Stainless Steel — ATA 36)
  const bleedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.62, -1.75),
    new THREE.Vector3(0.0, 0.48, -0.78),
    new THREE.Vector3(0.0, 0.34, 0.18),
    new THREE.Vector3(0.0, 0.16, 1.04),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(bleedCurve, 24, 0.042, 12, false), mats.sysPneumatic));

  // FADEC / Electrical harnesses (Indigo — ATA 24 / 73)
  const elecCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 0.49, -1.45),
    new THREE.Vector3(-0.16, 0.38, -0.55),
    new THREE.Vector3(-0.16, 0.24, 0.35),
    new THREE.Vector3(-0.15, 0.11, 1.04),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(elecCurve, 20, 0.018, 8, false), mats.sysElectrical));

  // ── 2. Wet Bay Sealed Sump Zone between Frame 2 (z=0.08) and Frame 3 (z=-0.40) (Figure 9) ──
  const wbZ0 = PYLON_STATIONS.FRAME_3_Z; // -0.40
  const wbZ1 = PYLON_STATIONS.FRAME_2_Z; // 0.08
  const wbMidZ = (wbZ0 + wbZ1) * 0.5;
  const wbLen = wbZ1 - wbZ0;
  const wbSec = samplePylonSection(wbMidZ);

  const wetBayFloor = new THREE.Mesh(
    new THREE.BoxGeometry(wbSec.hw * 1.88, 0.042, wbLen - 0.04),
    wetBayMat
  );
  wetBayFloor.position.set(0, wbSec.yBot + 0.045, wbMidZ);
  wetBayFloor.userData.isShell = true;
  group.add(wetBayFloor);

  // Subtle side lip rails marking the Wet Bay perimeter
  const wbRim = new THREE.Mesh(
    new THREE.BoxGeometry(wbSec.hw * 1.94, 0.018, wbLen - 0.04),
    mats.sysFuel
  );
  wbRim.position.set(0, wbSec.yBot + 0.016, wbMidZ);
  addCadEdges(THREE, wbRim, mats.structEdge, 32);
  group.add(wbRim);

  // ── 3. Red Fuel Line Shrouds & Shroud Drain Lines (Figure 9 Aft Pylon Section) ──
  const shroud1Pos = new THREE.Vector3(-0.11, 0.45, -1.28);
  const shroud2Pos = new THREE.Vector3(-0.02, 0.37, -1.43);
  group.add(buildFuelShroud(THREE, shroud1Pos, 0, shroudRed, mats.steelFastener, mats.structEdge));
  group.add(buildFuelShroud(THREE, shroud2Pos, 0, shroudRed, mats.steelFastener, mats.structEdge));

  // T-Fitting manifold in the aft pylon bay merging Wet Bay Drain + both Fuel Line Shroud drains
  const teePos = new THREE.Vector3(-0.14, 0.03, -1.62);
  const teeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.095, 12), mats.steelFastener);
  teeBody.rotation.x = Math.PI / 2;
  teeBody.position.copy(teePos);
  addCadEdges(THREE, teeBody, mats.structEdge, 30);
  group.add(teeBody);

  const teeBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.068, 12), mats.titaniumForged);
  teeBranch.position.set(teePos.x, teePos.y + 0.036, teePos.z);
  group.add(teeBranch);

  // Red drain lines from both shrouds down into the T-Fitting
  for (const sp of [shroud1Pos, shroud2Pos]) {
    const drainRedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sp.x, sp.y - 0.072, sp.z),
      new THREE.Vector3(sp.x - 0.03, sp.y - 0.21, sp.z - 0.06),
      new THREE.Vector3(teePos.x, teePos.y + 0.06, teePos.z),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(drainRedCurve, 16, 0.011, 8, false), shroudRed));
  }

  // ── 4. Wet Bay Drain Line (Blue) running from Frame 2–3 sump -> aft T-Fitting ──
  const wetBayPort = new THREE.Vector3(-0.16, wbSec.yBot + 0.01, wbMidZ);
  const wetDrainKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.048, 12), mats.sysFuel);
  wetDrainKnob.position.set(wetBayPort.x, wetBayPort.y - 0.018, wetBayPort.z);
  group.add(wetDrainKnob);

  const wetDrainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(wetBayPort.x, wetBayPort.y - 0.032, wetBayPort.z),
    new THREE.Vector3(-0.34, -0.34, -0.45),
    new THREE.Vector3(-0.35, -0.22, -0.85),
    new THREE.Vector3(-0.33, -0.06, -1.26),
    new THREE.Vector3(teePos.x - 0.02, teePos.y, teePos.z + 0.045),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(wetDrainCurve, 26, 0.014, 8, false), mats.sysFuel));

  // ── 5. Aft Drain Line, Flame Arrestor & Overboard Drain Mast (Figure 9) ──
  const aftEnd = new THREE.Vector3(-0.06, 0.62, -2.98);
  const aftDrainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(teePos.x, teePos.y, teePos.z - 0.045),
    new THREE.Vector3(-0.12, 0.22, -2.08),
    new THREE.Vector3(-0.09, 0.44, -2.56),
    aftEnd,
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(aftDrainCurve, 22, 0.015, 8, false), mats.sysFuel));

  // Flame Arrestor inline cylinder just forward of Overboard Drain
  const arrestorPos = aftDrainCurve.getPoint(0.72);
  const arrestorTan = aftDrainCurve.getTangent(0.72);
  const arrestor = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.145, 14), mats.titaniumForged);
  arrestor.position.copy(arrestorPos);
  arrestor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arrestorTan);
  addCadEdges(THREE, arrestor, mats.structEdge, 30);
  group.add(arrestor);

  for (const offset of [-0.075, 0.075]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.022, 6), mats.steelFastener);
    cap.position.copy(arrestorPos).addScaledVector(arrestorTan, offset);
    cap.quaternion.copy(arrestor.quaternion);
    group.add(cap);
  }

  // Overboard Drain exit stub at far aft fairing edge
  const exitStub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.12, 10), mats.steelFastener);
  exitStub.position.set(aftEnd.x - 0.01, aftEnd.y - 0.04, aftEnd.z - 0.04);
  exitStub.rotation.x = Math.PI * 0.62;
  group.add(exitStub);

  // ── 6. Torque Box Condensation Overboard Drain (Both Sides) & Green Fluid Drain Path Arrows ──
  for (const side of [-1, 1]) {
    const scupperPos = new THREE.Vector3(side * 0.305, -0.49, -1.16);
    const scupper = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.11, 10), mats.titaniumForged);
    scupper.position.set(scupperPos.x, scupperPos.y - 0.05, scupperPos.z);
    scupper.rotation.x = -0.35;
    addCadEdges(THREE, scupper, mats.structEdge, 32);
    group.add(scupper);
  }

  // Green directional arrows tracing the Torque Box lower floor "Fluid Drain Path" (port outboard visible)
  const arrowStations = [0.72, 0.32, -0.08, -0.48, -0.88];
  for (const az of arrowStations) {
    const sec = samplePylonSection(az);
    const nextSec = samplePylonSection(az - 0.18);
    const p = new THREE.Vector3(-sec.hw - 0.032, sec.yBot + 0.025, az);
    const dir = new THREE.Vector3(0, nextSec.yBot - sec.yBot, -0.18);
    addDrainArrow(THREE, group, p, dir, drainGreen);
  }
  // Final downward exit arrow at Torque Box Condensation Overboard Drain
  addDrainArrow(THREE, group, new THREE.Vector3(-0.335, -0.57, -1.21), new THREE.Vector3(0, -1, -0.45), drainGreen);

  return tagComponent(group, COMPONENT_ID, { assemblyGroup: 'systems' });
}
