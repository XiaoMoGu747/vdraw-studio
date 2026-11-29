import type { SceneObject, VDrawDocument } from '../../types/document';
import { allObjects, expandSelection, getLayerOfObject } from '../scene';

/** 与键端点命中保持同一量级：过松会把相邻但独立的结构误并成一个连通体。 */
const CONNECT_TOLERANCE = 2.5;

export interface ChemistryTreeNode {
  id: string;
  object: SceneObject;
  children: ChemistryTreeNode[];
  /** 编组里的非化学子对象只展示，不随化学连通体一起选中。 */
  selectable: boolean;
}

export interface ChemistryComponent {
  id: string;
  /** 点击任意成员时应选中的对象 id（键、原子、化学编组）。 */
  ids: string[];
  /** 对象列表用的包含树：首个键/编组包含后续连接的键、原子或官能团。 */
  root: ChemistryTreeNode;
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function interactive(doc: VDrawDocument, object: SceneObject): boolean {
  if (!object.visible || object.locked) return false;
  const layer = getLayerOfObject(doc, object.id);
  return Boolean(layer?.visible && !layer.locked);
}

/** 化学编组至少要含一个键/原子，避免把纯图形编组卷进结构树。 */
function isChemistryGroup(
  byId: Map<string, SceneObject>,
  group: Extract<SceneObject, { type: 'group' }>
): boolean {
  return group.childIds.some((id) => {
    const child = byId.get(id);
    return Boolean(child && (child.type === 'bond' || child.type === 'atom'));
  });
}

/**
 * 按几何连接关系构建化学连通体。VDraw 的键不存 atomId，连接性由重合端点决定；
 * 显式编组（环、取代基）也作为一条连接边，保证点击编组子元素能选中整组。
 */
export function buildChemistryComponents(doc: VDrawDocument): ChemistryComponent[] {
  const all = allObjects(doc);
  const byId = new Map(all.map((object) => [object.id, object]));
  const order = new Map(all.map((object, index) => [object.id, index]));
  const candidates = all.filter(
    (object) =>
      interactive(doc, object) &&
      (object.type === 'bond' ||
        object.type === 'atom' ||
        (object.type === 'group' && isChemistryGroup(byId, object)))
  );
  const candidateIds = new Set(candidates.map((object) => object.id));

  const adjacency = new Map<string, Set<string>>();
  for (const object of candidates) adjacency.set(object.id, new Set());
  const connect = (a: string, b: string) => {
    if (a === b || !adjacency.has(a) || !adjacency.has(b)) return;
    adjacency.get(a)!.add(b);
    adjacency.get(b)!.add(a);
  };

  const bonds = candidates.filter(
    (object): object is Extract<SceneObject, { type: 'bond' }> => object.type === 'bond'
  );
  const atoms = candidates.filter(
    (object): object is Extract<SceneObject, { type: 'atom' }> => object.type === 'atom'
  );

  for (let i = 0; i < bonds.length; i += 1) {
    for (let j = i + 1; j < bonds.length; j += 1) {
      const a = bonds[i];
      const b = bonds[j];
      const touching =
        distance(a.start, b.start) <= CONNECT_TOLERANCE ||
        distance(a.start, b.end) <= CONNECT_TOLERANCE ||
        distance(a.end, b.start) <= CONNECT_TOLERANCE ||
        distance(a.end, b.end) <= CONNECT_TOLERANCE;
      if (touching) connect(a.id, b.id);
    }
  }
  for (const atom of atoms) {
    for (const bond of bonds) {
      if (
        distance(atom.position, bond.start) <= CONNECT_TOLERANCE ||
        distance(atom.position, bond.end) <= CONNECT_TOLERANCE
      ) {
        connect(atom.id, bond.id);
      }
    }
  }
  for (const object of candidates) {
    if (object.type !== 'group') continue;
    for (const childId of object.childIds) {
      if (candidateIds.has(childId)) connect(object.id, childId);
    }
  }

  const componentIdsFor = (id: string): string[] => {
    const queue = [id];
    const seen = new Set<string>([id]);
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of adjacency.get(current) ?? []) {
        if (seen.has(neighbor)) continue;
        seen.add(neighbor);
        queue.push(neighbor);
      }
    }
    return [...seen].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  };

  const makeNode = (id: string): ChemistryTreeNode => ({
    id,
    object: byId.get(id)!,
    children: [],
    selectable: true
  });

  const components: ChemistryComponent[] = [];
  const visited = new Set<string>();
  for (const object of candidates) {
    if (visited.has(object.id)) continue;
    const ids = componentIdsFor(object.id);
    ids.forEach((id) => visited.add(id));

    // 首个编组优先作为容器根节点；其次是文档里最早出现的键。
    const rootId =
      ids.find((id) => byId.get(id)?.type === 'group') ??
      ids.find((id) => byId.get(id)?.type === 'bond') ??
      ids[0];
    const root = makeNode(rootId);
    const treeSeen = new Set<string>([rootId]);
    const queue: ChemistryTreeNode[] = [root];
    while (queue.length > 0) {
      const node = queue.shift()!;
      const parentId = node.object.parentId && ids.includes(node.object.parentId)
        ? node.object.parentId
        : null;
      const neighbors = [...(adjacency.get(node.id) ?? [])].sort((a, b) => {
        if (a === parentId) return -1;
        if (b === parentId) return 1;
        return (order.get(a) ?? 0) - (order.get(b) ?? 0);
      });
      for (const neighbor of neighbors) {
        if (treeSeen.has(neighbor)) continue;
        treeSeen.add(neighbor);
        const child = makeNode(neighbor);
        node.children.push(child);
        queue.push(child);
      }
    }

    // 编组中的非化学子对象仍显示在原位置，但不随结构一起选中。
    const appendDisplayChildren = (node: ChemistryTreeNode) => {
      if (node.object.type !== 'group') return;
      for (const childId of node.object.childIds) {
        if (treeSeen.has(childId)) continue;
        const child = byId.get(childId);
        if (!child || !interactive(doc, child)) continue;
        treeSeen.add(childId);
        node.children.push({ id: childId, object: child, children: [], selectable: false });
      }
      for (const child of node.children) appendDisplayChildren(child);
    };
    appendDisplayChildren(root);

    components.push({ id: rootId, ids, root });
  }
  return components;
}

/** 点击任意化学成员时，把选择扩展到它所在的完整连通体。 */
export function selectConnectedObjectIds(doc: VDrawDocument, seedIds: string[]): string[] {
  const components = buildChemistryComponents(doc);
  const componentByObject = new Map<string, ChemistryComponent>();
  for (const component of components) {
    for (const id of component.ids) componentByObject.set(id, component);
  }

  const result = new Set<string>();
  const seeds = new Set(seedIds);
  for (const component of components) {
    if (component.ids.some((id) => seeds.has(id))) {
      component.ids.forEach((id) => result.add(id));
    }
  }
  for (const id of seeds) {
    if (!componentByObject.has(id)) result.add(id);
  }
  return expandSelection(doc, [...result]);
}
