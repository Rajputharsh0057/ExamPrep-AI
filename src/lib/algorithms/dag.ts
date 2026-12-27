export interface DagNode {
  id: number;
  name: string;
  mastery: number;
}

export interface DagEdge {
  id: number;
  prerequisite_id: number;
  concept_id: number;
  weight: number;
}

/**
 * Checks whether adding edge (prerequisiteId -> conceptId) would introduce a cycle.
 * Equivalent to checking if prerequisiteId is already reachable from conceptId.
 */
export function wouldCreateCycle(edges: Pick<DagEdge, "prerequisite_id" | "concept_id">[], prerequisiteId: number, conceptId: number): boolean {
  if (prerequisiteId === conceptId) return true;
  const adj = new Map<number, number[]>();
  for (const e of edges) {
    const list = adj.get(e.prerequisite_id) ?? [];
    list.push(e.concept_id);
    adj.set(e.prerequisite_id, list);
  }
  const visited = new Set<number>();
  const stack = [conceptId];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node === prerequisiteId) return true;
    if (visited.has(node)) continue;
    visited.add(node);
    const nexts = adj.get(node);
    if (nexts) {
      for (const n of nexts) stack.push(n);
    }
  }
  return false;
}

/**
 * Kahn's topological sort with layer depth computation for clean DAG layout.
 */
export function computeTopologicalLayers(
  nodeIds: number[],
  edges: Pick<DagEdge, "prerequisite_id" | "concept_id">[]
): { order: number[]; depthById: Map<number, number>; hasCycle: boolean } {
  const inDegree = new Map<number, number>();
  const adj = new Map<number, number[]>();
  const depthById = new Map<number, number>();

  for (const id of nodeIds) {
    inDegree.set(id, 0);
    adj.set(id, []);
    depthById.set(id, 0);
  }

  for (const e of edges) {
    if (!inDegree.has(e.prerequisite_id) || !inDegree.has(e.concept_id)) continue;
    adj.get(e.prerequisite_id)!.push(e.concept_id);
    inDegree.set(e.concept_id, (inDegree.get(e.concept_id) ?? 0) + 1);
  }

  const queue: number[] = [];
  for (const id of nodeIds) {
    if ((inDegree.get(id) ?? 0) === 0) queue.push(id);
  }

  const order: number[] = [];
  while (queue.length > 0) {
    const u = queue.shift()!;
    order.push(u);
    const d = depthById.get(u) ?? 0;
    for (const v of adj.get(u) ?? []) {
      const nextDepth = Math.max(depthById.get(v) ?? 0, d + 1);
      depthById.set(v, nextDepth);
      const deg = (inDegree.get(v) ?? 1) - 1;
      inDegree.set(v, deg);
      if (deg === 0) queue.push(v);
    }
  }

  return {
    order,
    depthById,
    hasCycle: order.length !== nodeIds.length,
  };
}

/**
 * Walks prerequisites backwards to diagnose weak foundational root causes.
 */
export function findWeakPrerequisites(
  conceptId: number,
  nodesById: Map<number, DagNode>,
  edges: Pick<DagEdge, "prerequisite_id" | "concept_id">[],
  threshold = 0.6
): Array<{ id: number; name: string; mastery: number; distance: number }> {
  const parents = new Map<number, number[]>();
  for (const e of edges) {
    const list = parents.get(e.concept_id) ?? [];
    list.push(e.prerequisite_id);
    parents.set(e.concept_id, list);
  }

  const weak: Array<{ id: number; name: string; mastery: number; distance: number }> = [];
  const seen = new Set<number>([conceptId]);
  const queue: Array<{ id: number; dist: number }> = [{ id: conceptId, dist: 0 }];

  while (queue.length > 0) {
    const { id, dist } = queue.shift()!;
    for (const pid of parents.get(id) ?? []) {
      if (seen.has(pid)) continue;
      seen.add(pid);
      const node = nodesById.get(pid);
      if (!node) continue;
      if (node.mastery < threshold) {
        weak.push({ id: node.id, name: node.name, mastery: node.mastery, distance: dist + 1 });
      }
      queue.push({ id: pid, dist: dist + 1 });
    }
  }

  return weak.sort((a, b) => a.mastery - b.mastery || b.distance - a.distance);
}
