/**
 * Shared procedural PBR engineering material library for the Airbus A220 Digital Twin.
 * Zero external image/texture dependencies — brushed metal micro-relief via CanvasTexture.
 */

function createBrushedMetalTexture(THREE, seed = 1) {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let i = 0; i < 420; i++) {
    const y = rand() * size;
    const shade = 112 + Math.floor(rand() * 36);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1 + rand() * 1.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

const materialCache = new WeakMap();

export function getEngineeringMaterials(THREE) {
  if (materialCache.has(THREE)) return materialCache.get(THREE);

  const brushedBump = createBrushedMetalTexture(THREE, 7);

  const mats = {
    // Optical translucent glass airframe skins (depthWrite false for crisp internals)
    glassShell: new THREE.MeshPhysicalMaterial({
      color: 0xa5c0d8,
      metalness: 0.08,
      roughness: 0.14,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    }),
    glassWing: new THREE.MeshPhysicalMaterial({
      color: 0x9ab8d4,
      metalness: 0.1,
      roughness: 0.16,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    }),
    glassCockpit: new THREE.MeshPhysicalMaterial({
      color: 0x3b6084,
      metalness: 0.2,
      roughness: 0.08,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
    glassRadome: new THREE.MeshPhysicalMaterial({
      color: 0xc2d0dc,
      metalness: 0.02,
      roughness: 0.35,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    glassNacelle: new THREE.MeshPhysicalMaterial({
      color: 0xb6cadc,
      metalness: 0.12,
      roughness: 0.16,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),

    // Crisp CAD technical edge lines
    shellEdge: new THREE.LineBasicMaterial({
      color: 0x3d5c7c,
      transparent: true,
      opacity: 0.32,
    }),
    structEdge: new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.28,
    }),

    // Metallic & Structural Alloys (varied roughness & metalness for figure-ground contrast)
    aluminum: new THREE.MeshStandardMaterial({
      color: 0xbfc9d4,
      metalness: 0.72,
      roughness: 0.34,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      side: THREE.DoubleSide,
    }),
    aluminumDark: new THREE.MeshStandardMaterial({
      color: 0x8d9bab,
      metalness: 0.7,
      roughness: 0.4,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      side: THREE.DoubleSide,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x7c8694,
      metalness: 0.86,
      roughness: 0.26,
      bumpMap: brushedBump,
      bumpScale: 0.006,
      side: THREE.DoubleSide,
    }),
    titaniumForged: new THREE.MeshStandardMaterial({
      color: 0x626c7a,
      metalness: 0.88,
      roughness: 0.3,
      bumpMap: brushedBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    }),
    steelFastener: new THREE.MeshStandardMaterial({
      color: 0x3f4a5a,
      metalness: 0.9,
      roughness: 0.22,
    }),
    inconelHeatShield: new THREE.MeshStandardMaterial({
      color: 0x8c7b6a,
      metalness: 0.78,
      roughness: 0.36,
      bumpMap: brushedBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    }),
    cfrp: new THREE.MeshStandardMaterial({
      color: 0x3b4656,
      metalness: 0.22,
      roughness: 0.52,
      side: THREE.DoubleSide,
    }),
    cfrpLight: new THREE.MeshStandardMaterial({
      color: 0x556478,
      metalness: 0.18,
      roughness: 0.56,
      side: THREE.DoubleSide,
    }),
    elastomerSeal: new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      metalness: 0.05,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }),
    primerGreen: new THREE.MeshStandardMaterial({
      color: 0x6d8c7b,
      metalness: 0.12,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
    rubberTire: new THREE.MeshStandardMaterial({
      color: 0x22262d,
      metalness: 0.05,
      roughness: 0.92,
    }),

    // Color-coded aircraft systems
    sysFuel: new THREE.MeshStandardMaterial({
      color: 0x0b63a3,
      metalness: 0.35,
      roughness: 0.36,
    }),
    sysHydraulic: new THREE.MeshStandardMaterial({
      color: 0xb45309,
      metalness: 0.45,
      roughness: 0.34,
    }),
    sysPneumatic: new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      metalness: 0.82,
      roughness: 0.24,
    }),
    sysElectrical: new THREE.MeshStandardMaterial({
      color: 0x4338ca,
      metalness: 0.15,
      roughness: 0.62,
    }),
    sysControl: new THREE.MeshStandardMaterial({
      color: 0x15803d,
      metalness: 0.25,
      roughness: 0.48,
    }),
    engineCore: new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.82,
      roughness: 0.32,
    }),
    engineExhaust: new THREE.MeshStandardMaterial({
      color: 0x5c534c,
      metalness: 0.84,
      roughness: 0.38,
    }),
    engineFan: new THREE.MeshStandardMaterial({
      color: 0x2a3340,
      metalness: 0.45,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
  };

  materialCache.set(THREE, mats);
  return mats;
}

/**
 * Recursively tags a Three.js object subtree with its engineering component ID
 * so clicking any sub-mesh maps deterministically to the component database record.
 */
export function tagComponent(object, componentId, options = {}) {
  object.userData.componentId = componentId;
  if (options.isShell) object.userData.isShell = true;
  if (options.assemblyGroup) object.userData.assemblyGroup = options.assemblyGroup;
  object.traverse((child) => {
    child.userData.componentId = componentId;
    if (options.isShell) child.userData.isShell = true;
    if (options.assemblyGroup) child.userData.assemblyGroup = options.assemblyGroup;
    if (child.isMesh && !options.noShadow) {
      child.castShadow = !options.isShell;
      child.receiveShadow = !options.isShell;
    }
  });
  return object;
}

/**
 * Adds subtle technical edge outlines onto a mesh for sharp CAD readability.
 */
export function addCadEdges(THREE, mesh, edgeMaterial, thresholdAngle = 28) {
  if (!mesh?.geometry) return null;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, edgeMaterial);
  line.raycast = () => {}; // Never block raycasting on underlying solid
  mesh.add(line);
  return line;
}

/**
 * Builds an instanced row of fasteners/rivets between two 3D points.
 */
export function createRivetLine(THREE, start, end, count, radius, material) {
  const geo = new THREE.CylinderGeometry(radius, radius, radius * 1.4, 6);
  const inst = new THREE.InstancedMesh(geo, material, count);
  inst.name = 'FastenerRow';
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    dummy.position.set(
      start[0] + (end[0] - start[0]) * t,
      start[1] + (end[1] - start[1]) * t,
      start[2] + (end[2] - start[2]) * t
    );
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  inst.raycast = () => {};
  return inst;
}
