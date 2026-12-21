import type * as ThreeNS from 'three';
import type { EngineeringRecord } from './types';

/**
 * Builds 3D conceptual load-path arrows and structural relationship link curves
 * between connected components in the aircraft digital twin.
 */
export function buildRelationshipOverlay(
  THREE: typeof ThreeNS,
  selectedRecord: EngineeringRecord | undefined,
  componentCenters: Map<string, ThreeNS.Vector3>,
  showLoadPaths: boolean,
  showLinks: boolean
): ThreeNS.Group {
  const group = new THREE.Group();
  group.name = 'EngineeringRelationshipOverlay';

  if (showLinks && selectedRecord) {
    const src = componentCenters.get(selectedRecord.component_id);
    if (src) {
      const linkMat = new THREE.LineDashedMaterial({
        color: 0x0f3d6e,
        dashSize: 0.22,
        gapSize: 0.14,
        transparent: true,
        opacity: 0.85,
      });

      for (const conn of selectedRecord.connections || []) {
        const dst = componentCenters.get(conn.target_id);
        if (!dst || dst.distanceTo(src) < 0.05) continue;
        const mid = src.clone().add(dst).multiplyScalar(0.5);
        mid.y += 0.28;
        const curve = new THREE.QuadraticBezierCurve3(src.clone(), mid, dst.clone());
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
        const line = new THREE.Line(geo, linkMat);
        line.computeLineDistances();
        line.renderOrder = 30;
        group.add(line);

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x0f3d6e })
        );
        dot.position.copy(dst);
        dot.renderOrder = 31;
        group.add(dot);
      }
    }
  }

  if (showLoadPaths) {
    // Documented / Educational primary engine-to-wing load transfer vectors on Left Pylon
    const vectors: Array<{ pts: [number, number, number][]; color: number; label: string }> = [
      // Engine forward mount -> FEMB -> Torque Box -> R1 -> Wing Front Spar
      {
        pts: [
          [-5.6, -1.65, 2.60],
          [-5.6, -1.10, 2.60],
          [-5.6, -0.58, 1.95],
          [-5.6, -0.20, 1.23],
          [-5.6, 0.08, 1.23],
        ],
        color: 0xd97706, // Vertical / Pitch Load (amber)
        label: 'Forward Engine Load -> FEMB -> R1',
      },
      // Engine rear mount -> AEMF -> AEMB -> R3/R4 -> Wing Box
      {
        pts: [
          [-5.6, -1.95, 0.43],
          [-5.6, -1.42, 0.43],
          [-5.6, -0.82, 0.41],
          [-5.6, -0.10, 0.37],
          [-5.6, 0.14, 0.37],
        ],
        color: 0x0284c7, // Thrust / Aft Torque Load (cobalt)
        label: 'Aft Engine Thrust -> AEMF -> AEMB -> R3/R4',
      },
      // Wing Box root bending load path toward fuselage carry-through
      {
        pts: [
          [-5.6, -0.42, 0.4],
          [-3.6, -0.70, 0.15],
          [-1.6, -0.95, 0.05],
          [0.0, -0.98, 0.05],
        ],
        color: 0x0f766e, // Wing Root Bending
        label: 'Wing Root Bending Transfer',
      },
    ];

    for (const v of vectors) {
      const curve = new THREE.CatmullRomCurve3(v.pts.map((p) => new THREE.Vector3(...p)));
      const mat = new THREE.MeshBasicMaterial({
        color: v.color,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 8, false), mat);
      tube.renderOrder = 40;
      group.add(tube);

      const end = new THREE.Vector3(...v.pts[v.pts.length - 1]);
      const prev = new THREE.Vector3(...v.pts[v.pts.length - 2]);
      const dir = end.clone().sub(prev).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 12), mat);
      cone.position.copy(end);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      cone.renderOrder = 41;
      group.add(cone);
    }
  }

  return group;
}
