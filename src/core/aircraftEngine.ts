import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AircraftManifest, CameraPresetId, EngineeringRecord, ManifestNode, VisualizationMode } from './types';
import { ComponentLoader } from './componentLoader';
import { flattenManifest } from './treeUtils';
import { buildRelationshipOverlay } from './relationshipManager';

export interface EngineCallbacks {
  onSelectComponent: (componentId: string | null) => void;
  onHoverComponent: (componentId: string | null) => void;
  onLoadedCount: (loaded: number, total: number) => void;
  onMeasureUpdate: (distanceMeters: number | null) => void;
  onContextLost?: () => void;
}

interface MeshStyleSnapshot {
  color: THREE.Color;
  emissive: THREE.Color;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
  wireframe: boolean;
  depthWrite: boolean;
  metalness?: number;
  roughness?: number;
}

// Reusable module-scope math helpers (zero per-frame GC allocations)
const _tmpVec = new THREE.Vector3();
const _tmpBox = new THREE.Box3();
const _tmpCenter = new THREE.Vector3();
const _tmpSize = new THREE.Vector3();

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [-28, 12.2, 31], target: [0.0, -0.4, -0.8] },
  'pylon-iso': { pos: [-10.6, -0.15, 4.9], target: [-5.6, -0.78, 1.25] },
  'pylon-torque-box': { pos: [-8.9, -0.25, 3.05], target: [-5.6, -0.72, 1.25] },
  'pylon-side': { pos: [-11.8, -0.75, 0.85], target: [-5.6, -0.78, 0.85] },
  'wing-top': { pos: [-5.5, 22, 1], target: [-4.5, -0.5, -1.5] },
  front: { pos: [0, 0.8, 34], target: [0, -0.6, 0] },
  side: { pos: [-36, 1.2, -0.5], target: [0, -0.4, -0.5] },
  aft: { pos: [-18, 9.0, -30], target: [0, 0.2, -2.5] },
};

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class AircraftEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;
  private clipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 100);

  private rootGroup = new THREE.Group();
  private mirroredGroup = new THREE.Group();
  private overlayGroup: THREE.Group | null = null;
  private measureGroup = new THREE.Group();
  private measurePoints: THREE.Vector3[] = [];
  private measureMode = false;

  private componentObjects = new Map<string, THREE.Group>();
  private componentNodes = new Map<string, ManifestNode>();
  private basePositions = new Map<string, THREE.Vector3>();
  private originalStyles = new Map<THREE.Mesh, MeshStyleSnapshot>();
  private componentCenters = new Map<string, THREE.Vector3>();
  private interactableMeshes: THREE.Object3D[] = [];
  private hiddenByUser = new Set<string>();

  private recordsMap = new Map<string, EngineeringRecord>();
  private selectedId: string | null = null;
  private vizMode: VisualizationMode = 'glass';
  private glassOpacity = 0.20;
  private explodeAmount = 0;
  private targetExplode = 0;
  private showLeftPylonSkin = false; // Default false matches Figure 4 cutaway for instant wow!
  private showLoadPaths = false;
  private showLinks = false;
  private sectionEnabled = false;
  private sectionX = 0;

  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastTickTime = 0;
  private lastHoverCast = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private disposed = false;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private resizeObserver: ResizeObserver;
  private loader = new ComponentLoader();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Cool light architectural CAD studio backdrop
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdfe6ee);
    this.scene.fog = new THREE.Fog(0xdfe6ee, 58, 130);

    // Studio environment reflections (RoomEnvironment) on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.08, 260);
    this.camera.position.set(...CAMERA_PRESETS.overview.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.overview.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 80;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.update();

    this.controls.addEventListener('change', () => this.requestRender());
    this.controls.addEventListener('start', () => {
      // Never fight manual user camera drag
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });

    this.setupLightingAndStudio();

    this.scene.add(this.rootGroup);
    this.mirroredGroup.scale.x = -1;
    this.scene.add(this.mirroredGroup);
    this.scene.add(this.measureGroup);

    // Events
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.requestRender();
  }

  private setupLightingAndStudio() {
    // Balanced warm/cool 3-point CAD studio rig
    const hemi = new THREE.HemisphereLight(0xf1f6fc, 0x9aa6b4, 0.95);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e6, 1.55);
    key.position.set(-18, 28, 22);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -22;
    key.shadow.camera.right = 22;
    key.shadow.camera.top = 22;
    key.shadow.camera.bottom = -22;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 75;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xcbe0f5, 0.72);
    rim.position.set(22, 12, -24);
    this.scene.add(rim);

    // Drafting studio floor plane sitting flush under landing gear (Y = -4.25m)
    const grid = new THREE.GridHelper(90, 45, 0xb0becf, 0xcbd5e1);
    grid.position.y = -4.26;
    grid.material.opacity = 0.55;
    grid.material.transparent = true;
    this.scene.add(grid);

    // Soft radial contact shadow beneath airframe (canvas procedural gradient, zero 404s)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
      grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.08)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 38),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -4.252;
    contactPlane.raycast = () => {};
    this.scene.add(contactPlane);
  }

  async loadAircraft(manifest: AircraftManifest, recordsMap: Map<string, EngineeringRecord>) {
    this.recordsMap = recordsMap;
    const nodes = flattenManifest(manifest.root).filter((n) => Boolean(n.geometry_key));
    const total = nodes.length;
    let loaded = 0;

    // Load all independent component modules dynamically
    for (const node of nodes) {
      const obj = await this.loader.buildComponentObject(THREE, node);
      if (obj) {
        this.componentObjects.set(node.id, obj);
        this.componentNodes.set(node.id, node);
        this.basePositions.set(node.id, obj.position.clone());
        this.snapshotMaterials(obj);
        this.rootGroup.add(obj);

        // Compute world bounding center for relationship vectors
        obj.updateMatrixWorld(true);
        _tmpBox.setFromObject(obj);
        if (!_tmpBox.isEmpty()) {
          _tmpBox.getCenter(_tmpCenter);
          this.componentCenters.set(node.id, _tmpCenter.clone());
        }

        // Track selectable meshes
        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            this.interactableMeshes.push(child);
          }
        });

        // Mirror symmetric wing/engine/pylon counterparts visually onto Starboard (+X)
        if (node.mirror_x || node.id.startsWith('PROP-PYLON-L')) {
          const mirrorObj = await this.loader.buildComponentObject(THREE, node);
          if (mirrorObj) {
            mirrorObj.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) {
                c.userData.isMirror = true;
                c.userData.componentId = node.id;
                const mesh = c as THREE.Mesh;
                const mat = mesh.material;
                if (Array.isArray(mat)) {
                  mesh.material = mat.map((m) => m.clone());
                } else if (mat) {
                  mesh.material = mat.clone();
                }
                if (node.is_shell && !Array.isArray(mesh.material)) {
                  // Already translucent glass
                }
              }
            });
            mirrorObj.userData.mirrorSourceId = node.id;
            this.snapshotMaterials(mirrorObj);
            this.mirroredGroup.add(mirrorObj);
          }
        }
      }
      loaded += 1;
      this.callbacks.onLoadedCount(loaded, total);
    }

    this.applyAllVisualStates();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.requestRender();
  }

  private snapshotMaterials(obj: THREE.Object3D) {
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Clone material per mesh only if needed so highlight/isolation changes never leak across unrelated parts
      if (mesh.material && !Array.isArray(mesh.material)) {
        mesh.material = mesh.material.clone();
        const m = mesh.material as THREE.MeshStandardMaterial;
        this.originalStyles.set(mesh, {
          color: m.color ? m.color.clone() : new THREE.Color(0xaaaaaa),
          emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: m.emissiveIntensity ?? 0,
          opacity: m.opacity ?? 1,
          transparent: m.transparent ?? false,
          wireframe: m.wireframe ?? false,
          depthWrite: m.depthWrite ?? true,
          metalness: m.metalness,
          roughness: m.roughness,
        });
      }
    });
  }

  setVisualizationMode(mode: VisualizationMode) {
    this.vizMode = mode;
    if (mode === 'exploded' && this.targetExplode < 0.15) {
      this.targetExplode = 0.65;
    } else if (mode !== 'exploded' && this.targetExplode > 0 && mode === 'glass') {
      // Keep user's explicit explode slider value untouched unless resetting
    }
    this.applyAllVisualStates();
    this.requestRender();
  }

  setGlassOpacity(val: number) {
    this.glassOpacity = Math.max(0.04, Math.min(1, val));
    this.applyAllVisualStates();
    this.requestRender();
  }

  setExplodeAmount(val: number) {
    this.targetExplode = Math.max(0, Math.min(1, val));
    this.requestRender();
  }

  setLeftPylonSkinVisible(visible: boolean) {
    this.showLeftPylonSkin = visible;
    this.applyAllVisualStates();
    this.requestRender();
  }

  setSectionClip(enabled: boolean, xValue: number) {
    this.sectionEnabled = enabled;
    this.sectionX = xValue;
    this.clipPlane.set(new THREE.Vector3(1, 0, 0), -xValue);
    this.applyAllVisualStates();
    this.requestRender();
  }

  setOverlays(showLoadPaths: boolean, showLinks: boolean) {
    this.showLoadPaths = showLoadPaths;
    this.showLinks = showLinks;
    this.rebuildOverlay();
    this.requestRender();
  }

  setMeasureMode(enabled: boolean) {
    this.measureMode = enabled;
    if (!enabled) {
      this.clearMeasure();
    }
    this.renderer.domElement.style.cursor = enabled ? 'crosshair' : 'default';
  }

  clearMeasure() {
    this.measurePoints = [];
    while (this.measureGroup.children.length > 0) {
      this.measureGroup.remove(this.measureGroup.children[0]);
    }
    this.callbacks.onMeasureUpdate(null);
    this.requestRender();
  }

  setHiddenIds(hidden: Set<string>) {
    this.hiddenByUser = new Set(hidden);
    this.applyAllVisualStates();
    this.requestRender();
  }

  selectComponent(id: string | null, shouldFocus = false) {
    this.selectedId = id;
    this.applyAllVisualStates();
    this.rebuildOverlay();
    if (shouldFocus && id) {
      this.focusComponent(id);
    }
    this.requestRender();
  }

  focusComponent(id: string) {
    // If selecting the pylon root or torque box, use our crisp reference camera framing
    if (id === 'PROP-PYLON-L') {
      this.setCameraPreset('pylon-iso');
      return;
    }
    if (id === 'PROP-PYLON-L-TBOX') {
      this.setCameraPreset('pylon-torque-box');
      return;
    }
    if (id === 'ACFT-A220') {
      this.setCameraPreset('overview');
      return;
    }

    const obj = this.componentObjects.get(id);
    if (!obj) return;
    obj.updateMatrixWorld(true);
    _tmpBox.setFromObject(obj);
    if (_tmpBox.isEmpty()) return;

    _tmpBox.getCenter(_tmpCenter);
    _tmpBox.getSize(_tmpSize);
    const maxDim = Math.max(_tmpSize.x, _tmpSize.y, _tmpSize.z, 0.75);
    const dist = Math.min(Math.max(maxDim * 2.55, 2.2), 36);

    if (id === 'PROP-PYLON-L-AEMF') {
      this.camGoalTarget = _tmpCenter.clone();
      this.camGoalPos = _tmpCenter.clone().add(new THREE.Vector3(-1.35, -0.55, 0.95));
      this.requestRender();
      return;
    }

    if (id === 'PROP-PYLON-L-FCSB') {
      this.camGoalTarget = _tmpCenter.clone().add(new THREE.Vector3(0, 0.04, 0.0));
      this.camGoalPos = _tmpCenter.clone().add(new THREE.Vector3(-1.95, 1.05, 1.65));
      this.requestRender();
      return;
    }

    if (id === 'PROP-PYLON-L-SYSIF') {
      this.camGoalTarget = _tmpCenter.clone().add(new THREE.Vector3(0, -0.05, -0.18));
      this.camGoalPos = _tmpCenter.clone().add(new THREE.Vector3(-4.1, 0.65, 0.85));
      this.requestRender();
      return;
    }

    this.camGoalTarget = _tmpCenter.clone();
    this.camGoalPos = _tmpCenter.clone().add(new THREE.Vector3(-dist * 0.78, dist * 0.36, dist * 0.62));
    this.requestRender();
  }

  setCameraPreset(preset: CameraPresetId) {
    const p = CAMERA_PRESETS[preset] || CAMERA_PRESETS.overview;
    this.camGoalPos = new THREE.Vector3(...p.pos);
    this.camGoalTarget = new THREE.Vector3(...p.target);
    this.requestRender();
  }

  private rebuildOverlay() {
    if (this.overlayGroup) {
      this.scene.remove(this.overlayGroup);
      this.overlayGroup = null;
    }
    if (!this.showLoadPaths && !this.showLinks) return;
    const rec = this.selectedId ? this.recordsMap.get(this.selectedId) : undefined;
    this.overlayGroup = buildRelationshipOverlay(
      THREE,
      rec,
      this.componentCenters,
      this.showLoadPaths,
      this.showLinks
    );
    this.scene.add(this.overlayGroup);
  }

  private applyAllVisualStates() {
    const activeClips = this.sectionEnabled ? [this.clipPlane] : [];
    const sel = this.selectedId;

    const applyToObj = (obj: THREE.Object3D, node: ManifestNode | undefined, isMirror: boolean) => {
      const id = node?.id || obj.userData.componentId || obj.userData.mirrorSourceId;
      const isShell = Boolean(node?.is_shell);
      const isLeftSkin = id === 'PROP-PYLON-L-SKIN-L' && !isMirror;
      const isSelected = Boolean(sel && id === sel && !isMirror);

      // Visibility rules
      let visible = !this.hiddenByUser.has(id);
      if (isLeftSkin && !this.showLeftPylonSkin && sel !== id) {
        visible = false;
      }
      if (this.vizMode === 'internal' && isShell) {
        visible = false;
      }
      if (this.vizMode === 'isolated' && sel && id !== sel && !this.isDescendant(id, sel)) {
        visible = false;
      }
      if (this.vizMode === 'assembly' && isMirror) {
        visible = false;
      }
      obj.visible = visible;

      obj.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const meshIsShell = isShell || Boolean(mesh.userData.isShell);
        mesh.visible = !(this.vizMode === 'internal' && meshIsShell);
        const snap = this.originalStyles.get(mesh);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!snap || !mat) return;

        mat.clippingPlanes = activeClips;
        if (mat.color && snap.color) {
          mat.color.copy(snap.color);
        }
        if (mat.emissive && snap.emissive) {
          mat.emissive.copy(snap.emissive);
          mat.emissiveIntensity = snap.emissiveIntensity;
        }
        if ('wireframe' in mat) {
          mat.wireframe = this.vizMode === 'wireframe';
        }
        mat.opacity = snap.opacity;
        mat.transparent = snap.transparent;
        mat.depthWrite = snap.depthWrite;

        if (this.vizMode === 'glass') {
          if (meshIsShell) {
            mat.transparent = true;
            mat.opacity = this.glassOpacity;
            mat.depthWrite = false;
          }
        } else if (this.vizMode === 'solid') {
          if (meshIsShell) {
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
            mat.color?.lerp(new THREE.Color(0xeef2f6), 0.55);
          }
        } else if (this.vizMode === 'xray') {
          mat.transparent = true;
          mat.depthWrite = false;
          mat.opacity = meshIsShell ? 0.08 : 0.34;
          mat.color?.lerp(new THREE.Color(0x1e40af), meshIsShell ? 0.25 : 0.15);
        } else if (this.vizMode === 'highlight' && sel && !isSelected) {
          mat.transparent = true;
          mat.opacity = meshIsShell ? 0.07 : 0.22;
          mat.depthWrite = false;
        } else if (this.vizMode === 'assembly') {
          const groupColor: Record<string, number> = {
            fuselage: 0x3b82f6,
            wings: 0x0f766e,
            empennage: 0x6366f1,
            propulsion: 0xd97706,
            'landing-gear': 0x475569,
            systems: 0xb91c1c,
          };
          const hex = groupColor[node?.assembly_group || 'propulsion'] || 0x64748b;
          mat.color?.lerp(new THREE.Color(hex), 0.55);
          if (meshIsShell) {
            mat.transparent = true;
            mat.opacity = 0.28;
          }
        }

        // Selection highlight ALWAYS pops cleanly in aerospace safety amber
        if (isSelected) {
          if (mat.emissive) {
            mat.emissive.setHex(0xd97706);
            mat.emissiveIntensity = meshIsShell ? 0.18 : 0.42;
          } else if (mat.color) {
            mat.color.setHex(0xd97706);
          }
          if (meshIsShell) {
            mat.transparent = true;
            mat.opacity = Math.min(Math.max(this.glassOpacity, 0.18), 0.28);
            mat.depthWrite = false;
          } else {
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
          }
        }

        mat.needsUpdate = true;
      });
    };

    for (const [id, obj] of this.componentObjects.entries()) {
      applyToObj(obj, this.componentNodes.get(id), false);
    }
    for (const child of this.mirroredGroup.children) {
      const id = child.userData.mirrorSourceId;
      applyToObj(child, this.componentNodes.get(id), true);
    }
  }

  private isDescendant(candidateId: string, ancestorId: string): boolean {
    let cur = this.componentNodes.get(candidateId);
    while (cur && cur.parent_id) {
      if (cur.parent_id === ancestorId) return true;
      cur = this.componentNodes.get(cur.parent_id);
    }
    return false;
  }

  private updateAnimatedState(dt: number): boolean {
    let moving = false;

    // Smooth camera transition via exponential damping
    if (this.camGoalPos && this.camGoalTarget) {
      const k = 7.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, k, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, k, dt);

      if (this.camera.position.distanceTo(this.camGoalPos) < 0.04 &&
          this.controls.target.distanceTo(this.camGoalTarget) < 0.04) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camGoalPos = null;
        this.camGoalTarget = null;
      } else {
        moving = true;
      }
    }

    // Smooth exploded view interpolation
    if (Math.abs(this.explodeAmount - this.targetExplode) > 0.002) {
      this.explodeAmount = THREE.MathUtils.damp(this.explodeAmount, this.targetExplode, 8.0, dt);
      moving = true;
      for (const [id, obj] of this.componentObjects.entries()) {
        const base = this.basePositions.get(id);
        const offset = this.componentNodes.get(id)?.explode_offset;
        if (base && offset) {
          obj.position.set(
            base.x + offset[0] * this.explodeAmount,
            base.y + offset[1] * this.explodeAmount,
            base.z + offset[2] * this.explodeAmount
          );
        }
      }
      for (const child of this.mirroredGroup.children) {
        const id = child.userData.mirrorSourceId;
        const base = this.basePositions.get(id);
        const offset = this.componentNodes.get(id)?.explode_offset;
        if (base && offset) {
          child.position.set(
            base.x + offset[0] * this.explodeAmount,
            base.y + offset[1] * this.explodeAmount,
            base.z + offset[2] * this.explodeAmount
          );
        }
      }
    } else if (this.explodeAmount !== this.targetExplode) {
      this.explodeAmount = this.targetExplode;
    }

    return moving;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  requestRender() {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame((now) => {
      if (this.disposed) return;
      this.renderDirty = false;
      const dt = this.lastTickTime ? Math.min(0.08, (now - this.lastTickTime) / 1000) : 0.016;
      this.lastTickTime = now;

      const moving = this.updateAnimatedState(dt);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || moving) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) this.afterDraw(done);
      else done();
    });
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  private pickObject(clientX: number, clientY: number): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const visibleTargets = this.interactableMeshes.filter((m) => {
      let cur: THREE.Object3D | null = m;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });

    const hits = this.raycaster.intersectObjects(visibleTargets, false);
    if (hits.length === 0) return null;

    // Prefer opaque internal members when clicking through translucent glass shells in Glass Mode
    const solidHit = hits.find((h) => !h.object.userData.isShell);
    return solidHit || hits[0];
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 5) return; // Dragged to orbit, not clicked

    const hit = this.pickObject(e.clientX, e.clientY);
    if (this.measureMode) {
      if (hit) this.addMeasurePoint(hit.point);
      return;
    }

    if (!hit) {
      this.callbacks.onSelectComponent(null);
      return;
    }
    const id = hit.object.userData.componentId;
    if (id) {
      this.callbacks.onSelectComponent(id);
    }
  };

  private addMeasurePoint(pt: THREE.Vector3) {
    if (this.measurePoints.length >= 2) this.clearMeasure();
    this.measurePoints.push(pt.clone());

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xd97706, depthTest: false })
    );
    marker.position.copy(pt);
    marker.renderOrder = 50;
    this.measureGroup.add(marker);

    if (this.measurePoints.length === 2) {
      const [a, b] = this.measurePoints;
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([a, b]),
        new THREE.LineBasicMaterial({ color: 0xd97706, depthTest: false })
      );
      line.renderOrder = 49;
      this.measureGroup.add(line);
      this.callbacks.onMeasureUpdate(a.distanceTo(b));
    }
    this.requestRender();
  }

  private onPointerMove = (e: PointerEvent) => {
    if (this.measureMode) return;
    const now = performance.now();
    if (now - this.lastHoverCast < 70) return;
    this.lastHoverCast = now;

    const hit = this.pickObject(e.clientX, e.clientY);
    const id = hit?.object?.userData?.componentId || null;
    this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    this.callbacks.onHoverComponent(id);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
