import type { CommFlowEdge, HardwareFlowNode } from '../types/architecture';
import { MULTI_PORT_COUNT } from '../components/canvas/HardwareNode';
import { isMultiPortNodeData } from './customModules';

export interface EdgeRoutingMeta {
  laneIndex: number;
  laneCount: number;
  /** Offset from handle before turning (18px, 32px, 46px, ...) */
  stepOffset: number;
  /** Signed shift in px along the corridor axis so parallel lines never overlap */
  corridorShift: number;
  /** Signed nudge along the perpendicular axis for label separation */
  labelNudgeY: number;
  /** Z-order hint so crossing edges draw consistently */
  orderIndex: number;
}

const NODE_WIDTH_STANDARD = 184;
const NODE_WIDTH_MULTIPORT = 312;
const NODE_HEIGHT_APPROX = 132;

// Generous spacing requested: ~300px horizontal gap between columns, ~150px vertical gap between cards
const COLUMN_GAP_X = 300;
const NODE_GAP_Y = 150;
const SNAPPED_ROW_STRIDE = Math.round((NODE_HEIGHT_APPROX + NODE_GAP_Y) / 10) * 10; // 280px

function snap10(value: number): number {
  return Math.round(value / 10) * 10;
}

function getNodeWidth(node: HardwareFlowNode): number {
  return isMultiPortNodeData(node.data)
    ? NODE_WIDTH_MULTIPORT
    : NODE_WIDTH_STANDARD;
}

/**
 * Semantic data-flow role rank:
 * 0: Input sensors & external power
 * 1: Edge wiring (breadboard / GPIO breakout) & edge MCUs/SBCs
 * 2: Central brokers / servers / hubs
 * 3: Drivers, relays, output actuators, displays, mobile clients
 */
function getSemanticRank(node: HardwareFlowNode): number {
  const { category, hardwareType } = node.data;
  if (hardwareType === 'power-battery') return 0;
  if (category === 'sensor') return 0;
  if (hardwareType === 'breadboard' || hardwareType === 'gpio-breakout') return 1;
  if (category === 'board') return 1;
  if (hardwareType === 'net-mqtt' || hardwareType === 'net-server' || hardwareType === 'net-bluetooth') {
    return 2;
  }
  if (hardwareType === 'motor-driver-l298n' || hardwareType === 'relay-4ch') return 3;
  if (category === 'actuator') return 3;
  if (hardwareType === 'net-mobile') return 3;
  return 2;
}

/**
 * Sugiyama-style layered auto-layout with:
 * 1. Data-flow direction column layering (Sensors/Power -> Edge MCU/SBC -> Broker/Hub -> Sub/Actuators)
 * 2. Multi-pass Barycenter Y-ordering inside each column to minimize X-crossings
 * 3. Generous 300px column gaps & 150px vertical node gaps snapped to 10px grid
 * 4. Crossing-minimized handle assignment (including ordered multi-port breadboard ports)
 */
export function autoLayoutArchitecture(
  nodes: HardwareFlowNode[],
  edges: CommFlowEdge[],
): { nodes: HardwareFlowNode[]; edges: CommFlowEdge[] } {
  if (nodes.length === 0) return { nodes, edges };

  const nodeById = new Map<string, HardwareFlowNode>();
  nodes.forEach((n) => nodeById.set(n.id, n));

  // Build directed & undirected adjacency lists (ignoring self-loops & invalid refs)
  const outNeighbors = new Map<string, string[]>();
  const inNeighbors = new Map<string, string[]>();
  const allNeighbors = new Map<string, string[]>();

  for (const n of nodes) {
    outNeighbors.set(n.id, []);
    inNeighbors.set(n.id, []);
    allNeighbors.set(n.id, []);
  }

  for (const e of edges) {
    if (e.source === e.target) continue;
    if (!nodeById.has(e.source) || !nodeById.has(e.target)) continue;

    // Preserve authored source -> target data-flow direction (including bidirectional edges
    // like Mosquitto Broker <-> Pi C Central) so central hubs stay in their natural column.
    const dirSrc = e.source;
    const dirTgt = e.target;

    if (!outNeighbors.get(dirSrc)!.includes(dirTgt)) {
      outNeighbors.get(dirSrc)!.push(dirTgt);
      inNeighbors.get(dirTgt)!.push(dirSrc);
    }
    if (!allNeighbors.get(e.source)!.includes(e.target)) {
      allNeighbors.get(e.source)!.push(e.target);
    }
    if (!allNeighbors.get(e.target)!.includes(e.source)) {
      allNeighbors.get(e.target)!.push(e.source);
    }
  }

  // Step 1: Assign columns via longest-path topological layering guided by semantic flow roles
  const colMap = new Map<string, number>();

  // Break any directed cycles safely using DFS color marking before longest-path relaxation
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  for (const n of nodes) {
    dagOut.set(n.id, []);
    dagIn.set(n.id, []);
  }

  const visitState = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const sortedByRole = [...nodes].sort((a, b) => getSemanticRank(a) - getSemanticRank(b));

  const dfsBreakCycles = (u: string) => {
    visitState.set(u, 1);
    for (const v of outNeighbors.get(u) ?? []) {
      const st = visitState.get(v) ?? 0;
      if (st === 1) {
        // Back-edge forms a cycle; skip from DAG layering
        continue;
      }
      dagOut.get(u)!.push(v);
      dagIn.get(v)!.push(u);
      if (st === 0) dfsBreakCycles(v);
    }
    visitState.set(u, 2);
  };

  for (const n of sortedByRole) {
    if ((visitState.get(n.id) ?? 0) === 0) {
      dfsBreakCycles(n.id);
    }
  }

  // Topological sort (Kahn's algorithm) on the cycle-free DAG
  const inDeg = new Map<string, number>();
  const queue: string[] = [];
  for (const n of sortedByRole) {
    const d = dagIn.get(n.id)!.length;
    inDeg.set(n.id, d);
    if (d === 0) queue.push(n.id);
  }

  const topoOrder: string[] = [];
  while (queue.length > 0) {
    const u = queue.shift()!;
    topoOrder.push(u);
    for (const v of dagOut.get(u) ?? []) {
      const nextDeg = (inDeg.get(v) ?? 1) - 1;
      inDeg.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }
  for (const n of sortedByRole) {
    if (!topoOrder.includes(n.id)) topoOrder.push(n.id);
  }

  // Compute column index: start from semantic baseline for roots, then advance downstream
  for (const id of topoOrder) {
    const node = nodeById.get(id)!;
    const parents = dagIn.get(id) ?? [];
    const semRank = getSemanticRank(node);

    if (parents.length === 0) {
      // Isolated or root nodes start at 0 if sensors/power, or semantic rank if hubs/actuators
      const hasAnyOut = (dagOut.get(id) ?? []).length > 0;
      colMap.set(id, hasAnyOut ? (semRank === 0 ? 0 : Math.min(semRank, 1)) : semRank);
    } else {
      const maxParentCol = Math.max(...parents.map((p) => colMap.get(p) ?? 0));
      let nextCol = maxParentCol + 1;

      // Keep pure brokers/servers at least at col 2 when fed by boards
      if ((node.data.hardwareType === 'net-mqtt' || node.data.hardwareType === 'net-server') && nextCol < 2) {
        nextCol = maxParentCol + 1;
      }
      colMap.set(id, nextCol);
    }
  }

  // Pull root nodes forward if all of their children are > 1 column away (keeps wires short!)
  for (const id of topoOrder) {
    const parents = dagIn.get(id) ?? [];
    const children = dagOut.get(id) ?? [];
    if (parents.length === 0 && children.length > 0) {
      const minChildCol = Math.min(...children.map((c) => colMap.get(c) ?? 1));
      if (minChildCol > (colMap.get(id) ?? 0) + 1) {
        colMap.set(id, minChildCol - 1);
      }
    }
  }

  // Normalize columns to contiguous 0..K-1
  const uniqueCols = Array.from(new Set(colMap.values())).sort((a, b) => a - b);
  const colIndexRemap = new Map<number, number>();
  uniqueCols.forEach((rawCol, idx) => colIndexRemap.set(rawCol, idx));

  const columns: HardwareFlowNode[][] = uniqueCols.map(() => []);
  for (const n of nodes) {
    const normalizedCol = colIndexRemap.get(colMap.get(n.id) ?? 0) ?? 0;
    colMap.set(n.id, normalizedCol);
    columns[normalizedCol].push(n);
  }

  // Initial column ordering: preserve current relative Y (or semantic rank if all Y equal)
  for (const colNodes of columns) {
    colNodes.sort((a, b) => {
      if (Math.abs(a.position.y - b.position.y) > 5) return a.position.y - b.position.y;
      return getSemanticRank(a) - getSemanticRank(b);
    });
  }

  // Step 2: Barycenter Crossing-Minimization Sweeps (4 alternating forward & backward passes)
  const rowIndexMap = new Map<string, number>();
  const refreshRowIndices = () => {
    columns.forEach((colNodes) => {
      colNodes.forEach((n, idx) => rowIndexMap.set(n.id, idx));
    });
  };
  refreshRowIndices();

  const sortColumnByBarycenter = (colIdx: number, neighborColFilter: (nCol: number) => boolean) => {
    const colNodes = columns[colIdx];
    if (colNodes.length <= 1) return;

    const scored = colNodes.map((node, currentIdx) => {
      const neighbors = (allNeighbors.get(node.id) ?? []).filter((nid) =>
        neighborColFilter(colMap.get(nid) ?? -1),
      );

      if (neighbors.length === 0) {
        return { node, score: currentIdx, degree: 0 };
      }

      // Weighted average of connected neighbor row positions (normalized to [0..1] per neighbor column)
      let sum = 0;
      for (const nid of neighbors) {
        const nCol = colMap.get(nid) ?? 0;
        const nColLen = Math.max(columns[nCol]?.length ?? 1, 1);
        const nRow = rowIndexMap.get(nid) ?? 0;
        // Center-normalized vertical coordinate so columns with different heights align smoothly
        const normalizedPos = nColLen === 1 ? 0.5 : nRow / (nColLen - 1);
        sum += normalizedPos;
      }

      return {
        node,
        score: sum / neighbors.length,
        degree: neighbors.length,
      };
    });

    scored.sort((a, b) => {
      if (Math.abs(a.score - b.score) > 1e-4) return a.score - b.score;
      return b.degree - a.degree;
    });

    columns[colIdx] = scored.map((s) => s.node);
    refreshRowIndices();
  };

  for (let pass = 0; pass < 4; pass++) {
    // Forward sweep (left -> right)
    for (let c = 1; c < columns.length; c++) {
      sortColumnByBarycenter(c, (nCol) => nCol < c);
    }
    // Backward sweep (right -> left)
    for (let c = columns.length - 2; c >= 0; c--) {
      sortColumnByBarycenter(c, (nCol) => nCol > c);
    }
  }

  // Step 3: Compute clean X & barycenter-aligned Y coordinates with generous gaps
  const colX: number[] = [];
  let cursorX = 80;
  for (let c = 0; c < columns.length; c++) {
    colX.push(snap10(cursorX));
    const maxW = Math.max(...columns[c].map(getNodeWidth), NODE_WIDTH_STANDARD);
    cursorX += maxW + COLUMN_GAP_X;
  }

  const maxRows = Math.max(...columns.map((col) => col.length), 1);
  const totalHeight = (maxRows - 1) * SNAPPED_ROW_STRIDE;

  // Initial vertically centered Y coordinates per column
  const nodeY = new Map<string, number>();
  columns.forEach((colNodes) => {
    const colHeight = (colNodes.length - 1) * SNAPPED_ROW_STRIDE;
    const startY = 100 + Math.round((totalHeight - colHeight) / 2);
    colNodes.forEach((node, rIdx) => {
      nodeY.set(node.id, snap10(startY + rIdx * SNAPPED_ROW_STRIDE));
    });
  });

  // Gentle vertical relaxation: align single/few-node columns with the mean Y of their neighbors
  // while strictly preserving row order and >= SNAPPED_ROW_STRIDE separation
  for (let iter = 0; iter < 2; iter++) {
    for (let c = 0; c < columns.length; c++) {
      const colNodes = columns[c];
      if (colNodes.length === maxRows) continue;

      const desiredYs = colNodes.map((node) => {
        const neighbors = (allNeighbors.get(node.id) ?? []).filter(
          (nid) => colMap.get(nid) !== c,
        );
        if (neighbors.length === 0) return nodeY.get(node.id) ?? 100;
        const avgY =
          neighbors.reduce((acc, nid) => acc + (nodeY.get(nid) ?? 100), 0) /
          neighbors.length;
        return snap10(avgY);
      });

      // Enforce minimum vertical spacing from top to bottom
      for (let i = 1; i < desiredYs.length; i++) {
        if (desiredYs[i] < desiredYs[i - 1] + SNAPPED_ROW_STRIDE) {
          desiredYs[i] = desiredYs[i - 1] + SNAPPED_ROW_STRIDE;
        }
      }

      colNodes.forEach((node, i) => nodeY.set(node.id, snap10(desiredYs[i])));
    }
  }

  // Shift entire graph so minimum Y starts cleanly at 100px
  const minY = Math.min(...Array.from(nodeY.values()), 100);
  const yShift = snap10(100 - minY);

  const positionedNodes: HardwareFlowNode[] = [];
  const posMeta = new Map<
    string,
    { x: number; y: number; w: number; cx: number; cy: number; col: number; multiPort: boolean }
  >();

  columns.forEach((colNodes, cIdx) => {
    const x = colX[cIdx];
    const maxColW = Math.max(...colNodes.map(getNodeWidth), NODE_WIDTH_STANDARD);

    colNodes.forEach((node) => {
      const w = getNodeWidth(node);
      // Center narrower cards within a column that also contains a wide 312px breadboard
      const centeredX = snap10(x + (maxColW - w) / 2);
      const y = snap10((nodeY.get(node.id) ?? 100) + yShift);
      const multiPort = isMultiPortNodeData(node.data);

      positionedNodes.push({
        ...node,
        position: { x: centeredX, y },
      });

      posMeta.set(node.id, {
        x: centeredX,
        y,
        w,
        cx: centeredX + w / 2,
        cy: y + NODE_HEIGHT_APPROX / 2,
        col: cIdx,
        multiPort,
      });
    });
  });

  // Step 4: Assign crossing-minimized handles (multi-port breadboard ports ordered by neighbor X/Y)
  const usedMultiPorts = new Map<string, Set<string>>();
  const reserveMultiPort = (
    nodeId: string,
    side: 'top' | 'bottom',
    preferPower: boolean,
    preferredPortIdx: number,
  ): string => {
    if (!usedMultiPorts.has(nodeId)) usedMultiPorts.set(nodeId, new Set());
    const used = usedMultiPorts.get(nodeId)!;

    if (preferPower) {
      for (const p of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const id = `${side}-${p}`;
        if (!used.has(id)) {
          used.add(id);
          return id;
        }
      }
    }

    const clamped = Math.max(3, Math.min(MULTI_PORT_COUNT, preferredPortIdx));
    const exactId = `${side}-${clamped}`;
    if (!used.has(exactId)) {
      used.add(exactId);
      return exactId;
    }

    for (let dist = 1; dist <= MULTI_PORT_COUNT; dist++) {
      for (const candidate of [clamped + dist, clamped - dist]) {
        if (candidate >= 1 && candidate <= MULTI_PORT_COUNT) {
          const cid = `${side}-${candidate}`;
          if (!used.has(cid)) {
            used.add(cid);
            return cid;
          }
        }
      }
    }

    return `${side}-4`;
  };

  // Sort edges by neighbor Y so multi-port assignment aligns monotonically without crossing
  const edgeOrder = [...edges].sort((a, b) => {
    const sa = posMeta.get(a.source);
    const sb = posMeta.get(b.source);
    const ta = posMeta.get(a.target);
    const tb = posMeta.get(b.target);
    const ya = ((sa?.cy ?? 0) + (ta?.cy ?? 0)) / 2;
    const yb = ((sb?.cy ?? 0) + (tb?.cy ?? 0)) / 2;
    return ya - yb;
  });

  const assignedHandles = new Map<
    string,
    { sourceHandle?: string | null; targetHandle?: string | null }
  >();

  for (const edge of edgeOrder) {
    const src = posMeta.get(edge.source);
    const tgt = posMeta.get(edge.target);
    if (!src || !tgt) continue;

    const isPower = edge.data?.protocol === 'Power';
    const dx = tgt.cx - src.cx;
    const dy = tgt.cy - src.cy;

    let sourceHandle: string | undefined;
    let targetHandle: string | undefined;

    if (src.col === tgt.col) {
      // Same column vertical wire
      sourceHandle = src.multiPort
        ? reserveMultiPort(edge.source, dy >= 0 ? 'bottom' : 'top', isPower, 4)
        : dy >= 0
          ? 'bottom'
          : 'top';
      targetHandle = tgt.multiPort
        ? reserveMultiPort(edge.target, dy >= 0 ? 'top' : 'bottom', isPower, 4)
        : dy >= 0
          ? 'top'
          : 'bottom';
    } else {
      // Cross-column horizontal flow: use right->left cleanly, or ordered top/bottom on multi-port boards
      if (src.multiPort) {
        if (Math.abs(dy) > 80) {
          const side = dy > 0 ? 'bottom' : 'top';
          const portIdx = dx >= 0 ? 7 : 3;
          sourceHandle = reserveMultiPort(edge.source, side, isPower, portIdx);
        } else {
          sourceHandle = dx >= 0 ? 'right' : 'left';
        }
      } else {
        sourceHandle = dx >= 0 ? 'right' : 'left';
      }

      if (tgt.multiPort) {
        if (Math.abs(dy) > 80) {
          const side = dy > 0 ? 'top' : 'bottom';
          const portIdx = dx >= 0 ? 3 : 7;
          targetHandle = reserveMultiPort(edge.target, side, isPower, portIdx);
        } else {
          targetHandle = dx >= 0 ? 'left' : 'right';
        }
      } else {
        targetHandle = dx >= 0 ? 'left' : 'right';
      }
    }

    assignedHandles.set(edge.id, { sourceHandle, targetHandle });
  }

  const positionedEdges: CommFlowEdge[] = edges.map((edge) => {
    const handles = assignedHandles.get(edge.id);
    if (!handles) return edge;
    return {
      ...edge,
      sourceHandle: handles.sourceHandle ?? edge.sourceHandle,
      targetHandle: handles.targetHandle ?? edge.targetHandle,
    };
  });

  return { nodes: positionedNodes, edges: positionedEdges };
}

/**
 * Computes deterministic parallel corridor lanes & step offsets (18px, 32px, 46px, ...)
 * for every edge currently on the canvas so parallel wires behave like clean subway lines
 * and never stack into a single overlapping line.
 */
export function computeEdgeRoutingMap(
  nodes: HardwareFlowNode[],
  edges: CommFlowEdge[],
): Record<string, EdgeRoutingMeta> {
  const nodePos = new Map<string, { cx: number; cy: number }>();
  for (const n of nodes) {
    const w = getNodeWidth(n);
    nodePos.set(n.id, {
      cx: n.position.x + w / 2,
      cy: n.position.y + NODE_HEIGHT_APPROX / 2,
    });
  }

  // Group edges sharing a corridor (either same source handle, same target handle, or same horizontal band)
  const sourceGroups = new Map<string, CommFlowEdge[]>();
  const targetGroups = new Map<string, CommFlowEdge[]>();

  for (const e of edges) {
    const sKey = `${e.source}::${e.sourceHandle ?? 'right'}`;
    const tKey = `${e.target}::${e.targetHandle ?? 'left'}`;
    if (!sourceGroups.has(sKey)) sourceGroups.set(sKey, []);
    if (!targetGroups.has(tKey)) targetGroups.set(tKey, []);
    sourceGroups.get(sKey)!.push(e);
    targetGroups.get(tKey)!.push(e);
  }

  // Sort each group monotonically by the opposite endpoint's perpendicular coordinate
  const sortGroupByOtherCoord = (group: CommFlowEdge[], useTarget: boolean) => {
    group.sort((a, b) => {
      const pa = nodePos.get(useTarget ? a.target : a.source);
      const pb = nodePos.get(useTarget ? b.target : b.source);
      const dy = (pa?.cy ?? 0) - (pb?.cy ?? 0);
      if (Math.abs(dy) > 4) return dy;
      return (pa?.cx ?? 0) - (pb?.cx ?? 0);
    });
  };

  sourceGroups.forEach((g) => sortGroupByOtherCoord(g, true));
  targetGroups.forEach((g) => sortGroupByOtherCoord(g, false));

  // Also detect multi-edge corridors between the exact same X-column pairs
  const corridorGroups = new Map<string, CommFlowEdge[]>();
  for (const e of edges) {
    const sp = nodePos.get(e.source);
    const tp = nodePos.get(e.target);
    if (!sp || !tp) continue;
    const minColBucket = Math.round(Math.min(sp.cx, tp.cx) / 200);
    const maxColBucket = Math.round(Math.max(sp.cx, tp.cx) / 200);
    const cKey = `${minColBucket}-${maxColBucket}`;
    if (!corridorGroups.has(cKey)) corridorGroups.set(cKey, []);
    corridorGroups.get(cKey)!.push(e);
  }
  corridorGroups.forEach((g) => {
    g.sort((a, b) => {
      const sa = nodePos.get(a.source);
      const ta = nodePos.get(a.target);
      const sb = nodePos.get(b.source);
      const tb = nodePos.get(b.target);
      const ya = ((sa?.cy ?? 0) + (ta?.cy ?? 0)) / 2;
      const yb = ((sb?.cy ?? 0) + (tb?.cy ?? 0)) / 2;
      return ya - yb;
    });
  });

  const result: Record<string, EdgeRoutingMeta> = {};

  edges.forEach((edge, orderIndex) => {
    const sKey = `${edge.source}::${edge.sourceHandle ?? 'right'}`;
    const tKey = `${edge.target}::${edge.targetHandle ?? 'left'}`;
    const sGroup = sourceGroups.get(sKey) ?? [edge];
    const tGroup = targetGroups.get(tKey) ?? [edge];

    const sp = nodePos.get(edge.source);
    const tp = nodePos.get(edge.target);
    const cKey =
      sp && tp
        ? `${Math.round(Math.min(sp.cx, tp.cx) / 200)}-${Math.round(Math.max(sp.cx, tp.cx) / 200)}`
        : '';
    const cGroup = (cKey ? corridorGroups.get(cKey) : undefined) ?? [edge];

    // Pick the most crowded group governing this edge's track separation
    let activeGroup = cGroup;
    if (sGroup.length >= activeGroup.length && sGroup.length > 1) activeGroup = sGroup;
    if (tGroup.length >= activeGroup.length && tGroup.length > 1) activeGroup = tGroup;

    const laneIndex = Math.max(0, activeGroup.findIndex((e) => e.id === edge.id));
    const laneCount = activeGroup.length;

    // Extract breadboard multi-port index if connected to top-N / bottom-N
    const portMatch =
      /^(?:top|bottom)-(\d+)$/.exec(edge.targetHandle ?? '') ??
      /^(?:top|bottom)-(\d+)$/.exec(edge.sourceHandle ?? '');
    const portIdx = portMatch ? Number(portMatch[1]) - 1 : null;

    // Discrete parallel offsets: 18px, 32px, 46px, 60px, 74px
    const offsetSlot = portIdx !== null ? portIdx % 5 : laneIndex % 5;
    const stepOffset = 18 + offsetSlot * 14;

    // Centered parallel track shift (e.g., for 2 lanes: -14, +14; for 3 lanes: -28, 0, +28)
    const centeredSlot = laneIndex - (laneCount - 1) / 2;
    const corridorShift = laneCount > 1 ? Math.round(centeredSlot * 24) : 0;

    // Subtle label separation when multiple edges converge into the same handle
    const tIdx = Math.max(0, tGroup.findIndex((e) => e.id === edge.id));
    const labelNudgeY =
      tGroup.length > 1 ? Math.round((tIdx - (tGroup.length - 1) / 2) * 16) : 0;

    result[edge.id] = {
      laneIndex,
      laneCount,
      stepOffset,
      corridorShift,
      labelNudgeY,
      orderIndex,
    };
  });

  return result;
}
