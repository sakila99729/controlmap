/**
 * Organization Tree Building Utilities
 * File: src/components/organizations/utils/tree-builder.ts
 *
 * Pure algorithmic functions for building, traversing, and filtering
 * hierarchical organization tree structures.
 */

import type {
  Organization,
  OrganizationLevel,
  OrganizationTreeNode,
} from '@/types/organization';

/**
 * Builds a hierarchical tree from a flat list of organizations and levels.
 *
 * Requirements & Features:
 * 1. Groups root nodes (parent_id === null | undefined | '' | points to nonexistent node).
 * 2. Recursively associates children with parent (child.parent_id === parent.id).
 * 3. Calculates depth (0 for roots, 1 for direct children, etc.).
 * 4. Maps level_id to the corresponding OrganizationLevel entity.
 * 5. Handles orphaned nodes gracefully (orphans become roots so no data is lost).
 * 6. Detects and breaks cyclic parent-child references safely.
 * 7. Deterministically sorts nodes by level rank_order ascending, then name ascending.
 *
 * @param organizations Flat array of Organization entities
 * @param levels Optional flat array of OrganizationLevel entities
 * @returns Hierarchical array of root OrganizationTreeNode objects with nested children
 */
export function buildOrganizationTree(
  organizations: Organization[] = [],
  levels: OrganizationLevel[] = []
): OrganizationTreeNode[] {
  if (!organizations || organizations.length === 0) {
    return [];
  }

  // 1. Build lookup map for OrganizationLevel by id
  const levelMap = new Map<number, OrganizationLevel>();
  if (levels && levels.length > 0) {
    for (const lvl of levels) {
      levelMap.set(Number(lvl.id), lvl);
    }
  }

  // 2. Clone and initialize all organizations as tree nodes
  const nodeMap = new Map<string, OrganizationTreeNode>();
  for (const org of organizations) {
    const idStr = String(org.id);
    nodeMap.set(idStr, {
      ...org,
      id: idStr,
      parent_id: org.parent_id ? String(org.parent_id) : null,
      level_id: Number(org.level_id),
      children: [],
      level: levelMap.get(Number(org.level_id)),
      depth: 0,
    });
  }

  // 3. Cycle detection and resolution:
  // Walk parent chain for each node. If a cycle is detected, break the cycle
  // by detaching the node (setting parent_id = null) so it becomes a root.
  for (const [id, node] of nodeMap.entries()) {
    if (!node.parent_id) continue;

    let currId: string | null = node.parent_id;
    const visited = new Set<string>([id]);

    while (currId && nodeMap.has(currId)) {
      if (visited.has(currId)) {
        // Cycle detected! Break cycle by detaching current node to root
        node.parent_id = null;
        break;
      }
      visited.add(currId);
      const parentNode = nodeMap.get(currId);
      currId = parentNode?.parent_id ? String(parentNode.parent_id) : null;
    }
  }

  // 4. Group into roots and attach children to parents
  const roots: OrganizationTreeNode[] = [];

  for (const node of nodeMap.values()) {
    const parentId = node.parent_id;

    // A node is a root if:
    // - parent_id is missing, empty, or null
    // - parent_id points to itself (self-reference)
    // - parent_id points to a nonexistent node in nodeMap (orphaned node)
    if (!parentId || parentId.trim() === '' || parentId === node.id || !nodeMap.has(parentId)) {
      roots.push(node);
    } else {
      const parent = nodeMap.get(parentId)!;
      parent.children.push(node);
    }
  }

  // 5. Recursively assign depth (0 for root, depth + 1 for children)
  function assignDepth(nodes: OrganizationTreeNode[], depth: number): void {
    for (const n of nodes) {
      n.depth = depth;
      if (n.children && n.children.length > 0) {
        assignDepth(n.children, depth + 1);
      }
    }
  }
  assignDepth(roots, 0);

  // 6. Deterministically sort nodes at each level:
  // Sort by level rank_order ascending (Rank 1 before Rank 2), then by name ascending
  function sortNodes(nodes: OrganizationTreeNode[]): void {
    nodes.sort((a, b) => {
      const rankA = a.level?.rank_order ?? 999999;
      const rankB = b.level?.rank_order ?? 999999;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

    for (const n of nodes) {
      if (n.children && n.children.length > 0) {
        sortNodes(n.children);
      }
    }
  }
  sortNodes(roots);

  return roots;
}

/**
 * Returns a Set of all recursive descendant IDs of a given organization ID.
 * Used during Organization Edit modal to prevent selecting self or any descendant
 * as the parent organization (which would create circular hierarchy loops).
 *
 * @param orgId The target organization ID whose descendants to find
 * @param organizations Flat array of all Organization entities
 * @returns Set<string> of all direct and indirect child IDs
 */
export function getDescendantIds(
  orgId: string | number,
  organizations: Organization[] = []
): Set<string> {
  const descendants = new Set<string>();
  const targetIdStr = String(orgId).trim();

  if (!targetIdStr || !organizations || organizations.length === 0) {
    return descendants;
  }

  // Map parent_id -> array of child IDs
  const childrenMap = new Map<string, string[]>();
  for (const org of organizations) {
    if (org.parent_id !== null && org.parent_id !== undefined) {
      const pIdStr = String(org.parent_id).trim();
      if (pIdStr) {
        if (!childrenMap.has(pIdStr)) {
          childrenMap.set(pIdStr, []);
        }
        childrenMap.get(pIdStr)!.push(String(org.id));
      }
    }
  }

  // Traverse descendants breadth-first
  const queue: string[] = [...(childrenMap.get(targetIdStr) || [])];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (!descendants.has(currentId)) {
      descendants.add(currentId);
      const childIds = childrenMap.get(currentId) || [];
      for (const childId of childIds) {
        if (!descendants.has(childId)) {
          queue.push(childId);
        }
      }
    }
  }

  return descendants;
}

/**
 * Collects all node IDs in a tree (useful for Expand All).
 */
export function getAllNodeIds(nodes: OrganizationTreeNode[]): Set<string> {
  const ids = new Set<string>();
  function traverse(items: OrganizationTreeNode[]): void {
    for (const item of items) {
      ids.add(item.id);
      if (item.children && item.children.length > 0) {
        traverse(item.children);
      }
    }
  }
  traverse(nodes);
  return ids;
}

/**
 * Finds all ancestor IDs for a given set of target IDs within the flat organization list.
 * Used to automatically expand ancestor nodes of search/filter matches so they are visible.
 */
export function getAncestorIds(
  targetIds: Set<string>,
  organizations: Organization[] = []
): Set<string> {
  const ancestorIds = new Set<string>();
  if (!targetIds || targetIds.size === 0 || !organizations || organizations.length === 0) {
    return ancestorIds;
  }

  const parentMap = new Map<string, string>();
  for (const org of organizations) {
    if (org.parent_id) {
      parentMap.set(String(org.id), String(org.parent_id));
    }
  }

  for (const targetId of targetIds) {
    let currParent = parentMap.get(targetId);
    const visited = new Set<string>();
    while (currParent && !visited.has(currParent)) {
      visited.add(currParent);
      ancestorIds.add(currParent);
      currParent = parentMap.get(currParent);
    }
  }

  return ancestorIds;
}

/**
 * Filters a hierarchical tree based on search query, status, and level.
 * Preserves ancestor chain so that matching items remain nested under their parents,
 * and preserves children of matching items so full sub-branches can be explored.
 */
export function filterOrganizationTree(
  rootNodes: OrganizationTreeNode[],
  query: string = '',
  statusFilter: string = 'All',
  levelFilter: number | 'All' = 'All'
): { filteredTree: OrganizationTreeNode[]; matchingAncestorIds: Set<string>; matchCount: number } {
  const cleanQuery = query.trim().toLowerCase();
  const hasQuery = cleanQuery.length > 0;
  const hasStatus = statusFilter && statusFilter !== 'All';
  const hasLevel = levelFilter !== 'All' && levelFilter !== undefined && levelFilter !== null;

  // If no filters applied, return full tree
  if (!hasQuery && !hasStatus && !hasLevel) {
    return {
      filteredTree: rootNodes,
      matchingAncestorIds: new Set<string>(),
      matchCount: countTotalNodes(rootNodes),
    };
  }

  const matchingAncestorIds = new Set<string>();
  let matchCount = 0;

  function matchesSelf(node: OrganizationTreeNode): boolean {
    if (hasQuery) {
      const nameMatch = node.name.toLowerCase().includes(cleanQuery);
      const codeMatch = node.code.toLowerCase().includes(cleanQuery);
      const urlMatch = node.url_connection_name?.toLowerCase().includes(cleanQuery) ?? false;
      if (!nameMatch && !codeMatch && !urlMatch) return false;
    }
    if (hasStatus) {
      if (node.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
    }
    if (hasLevel) {
      if (Number(node.level_id) !== Number(levelFilter)) return false;
    }
    return true;
  }

  function filterNode(node: OrganizationTreeNode, ancestorPath: string[]): OrganizationTreeNode | null {
    const isSelfMatch = matchesSelf(node);
    if (isSelfMatch) {
      matchCount++;
      for (const ancId of ancestorPath) {
        matchingAncestorIds.add(ancId);
      }
    }

    const currentPath = [...ancestorPath, node.id];
    const filteredChildren: OrganizationTreeNode[] = [];

    for (const child of node.children) {
      const filteredChild = filterNode(child, currentPath);
      if (filteredChild !== null) {
        filteredChildren.push(filteredChild);
      }
    }

    // Include this node if:
    // 1. It matches the filter criteria directly, OR
    // 2. Any of its descendants match the filter criteria
    if (isSelfMatch || filteredChildren.length > 0) {
      return {
        ...node,
        children: filteredChildren,
      };
    }

    return null;
  }

  const filteredTree: OrganizationTreeNode[] = [];
  for (const root of rootNodes) {
    const filtered = filterNode(root, []);
    if (filtered !== null) {
      filteredTree.push(filtered);
    }
  }

  return { filteredTree, matchingAncestorIds, matchCount };
}

function countTotalNodes(nodes: OrganizationTreeNode[]): number {
  let count = 0;
  for (const n of nodes) {
    count += 1 + countTotalNodes(n.children);
  }
  return count;
}
