import type { ManifestNode } from './types';

/**
 * Pure hierarchical utility functions for the Aircraft Engineering Encyclopedia.
 * Decoupled from DOM/Three.js so they can be verified deterministically with node:test.
 */

export function flattenManifest(root: ManifestNode): ManifestNode[] {
  const result: ManifestNode[] = [];
  const visit = (node: ManifestNode) => {
    result.push(node);
    if (node.children) {
      for (const child of node.children) visit(child);
    }
  };
  visit(root);
  return result;
}

export function findNodeById(root: ManifestNode, id: string): ManifestNode | null {
  if (root.id === id) return root;
  if (!root.children) return null;
  for (const child of root.children) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
}

export function getAncestorIds(root: ManifestNode, targetId: string): string[] {
  const path: string[] = [];
  const dfs = (node: ManifestNode): boolean => {
    path.push(node.id);
    if (node.id === targetId) return true;
    if (node.children) {
      for (const child of node.children) {
        if (dfs(child)) return true;
      }
    }
    path.pop();
    return false;
  };
  return dfs(root) ? path.slice(0, -1) : [];
}

export function getSubtreeIds(root: ManifestNode, nodeId: string): string[] {
  const target = findNodeById(root, nodeId);
  if (!target) return [];
  return flattenManifest(target).map((n) => n.id);
}

export function validateComponentPairs(
  nodes: ManifestNode[],
  geometryKeys: Set<string>,
  dataKeys: Set<string>
): { valid: boolean; missingGeometry: string[]; missingData: string[]; duplicateIds: string[] } {
  const seen = new Set<string>();
  const duplicateIds: string[] = [];
  const missingGeometry: string[] = [];
  const missingData: string[] = [];

  for (const n of nodes) {
    if (seen.has(n.id)) duplicateIds.push(n.id);
    seen.add(n.id);
    if (n.geometry_key && !geometryKeys.has(n.geometry_key)) {
      missingGeometry.push(`${n.id}:${n.geometry_key}`);
    }
    if (n.data_key && !dataKeys.has(n.data_key)) {
      missingData.push(`${n.id}:${n.data_key}`);
    }
  }

  return {
    valid: duplicateIds.length === 0 && missingGeometry.length === 0 && missingData.length === 0,
    missingGeometry,
    missingData,
    duplicateIds,
  };
}

export function countGeometryComponents(root: ManifestNode): number {
  return flattenManifest(root).filter((n) => Boolean(n.geometry_key)).length;
}
