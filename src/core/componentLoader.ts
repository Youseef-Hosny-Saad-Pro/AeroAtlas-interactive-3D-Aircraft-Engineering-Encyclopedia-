import type * as ThreeNS from 'three';
import type { EngineeringRecord, ManifestNode } from './types';

type GeometryModule = {
  COMPONENT_ID?: string;
  createComponent: (THREE: typeof ThreeNS, options?: Record<string, unknown>) => ThreeNS.Group;
};

// Dynamic Vite glob maps guarantee lazy-loaded modular imports with zero manual switch statements.
const geometryModules = import.meta.glob('../aircraft/A220/**/*.geometry.js') as Record<
  string,
  () => Promise<GeometryModule>
>;

const dataModules = import.meta.glob('../aircraft/A220/**/*.data.json', {
  import: 'default',
}) as Record<string, () => Promise<EngineeringRecord>>;

function toGeometryPath(key: string): string {
  return `../aircraft/A220/${key}.geometry.js`;
}

function toDataPath(key: string): string {
  return `../aircraft/A220/${key}.data.json`;
}

export class ComponentLoader {
  private geometryCache = new Map<string, GeometryModule>();
  private dataCache = new Map<string, EngineeringRecord>();

  async loadData(node: ManifestNode): Promise<EngineeringRecord | null> {
    if (!node.data_key) return null;
    if (this.dataCache.has(node.id)) return this.dataCache.get(node.id)!;

    const loader = dataModules[toDataPath(node.data_key)];
    if (!loader) {
      console.warn(`Missing engineering data module: ${node.data_key}`);
      return null;
    }
    const record = await loader();
    this.dataCache.set(node.id, record);
    return record;
  }

  async loadAllData(nodes: ManifestNode[]): Promise<Map<string, EngineeringRecord>> {
    const map = new Map<string, EngineeringRecord>();
    await Promise.all(
      nodes.map(async (node) => {
        if (!node.data_key) return;
        const rec = await this.loadData(node);
        if (rec) map.set(node.id, rec);
      })
    );
    return map;
  }

  async buildComponentObject(
    THREE: typeof ThreeNS,
    node: ManifestNode
  ): Promise<ThreeNS.Group | null> {
    if (!node.geometry_key) return null;
    const key = node.geometry_key;
    let mod = this.geometryCache.get(key);
    if (!mod) {
      const loader = geometryModules[toGeometryPath(key)];
      if (!loader) {
        console.warn(`Missing geometry module: ${key}`);
        return null;
      }
      mod = await loader();
      this.geometryCache.set(key, mod);
    }

    const group = mod.createComponent(THREE, { node });
    group.userData.componentId = node.id;
    group.userData.isShell = Boolean(node.is_shell);
    group.userData.assemblyGroup = node.assembly_group || 'propulsion';
    if (node.mount_position) {
      group.position.set(...node.mount_position);
    }
    if (node.mount_rotation) {
      group.rotation.set(...node.mount_rotation);
    }
    return group;
  }
}
