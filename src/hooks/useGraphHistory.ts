import { useCallback, useEffect, useRef, useState } from 'react';
import type { CommFlowEdge, HardwareFlowNode } from '../types/architecture';

interface Snapshot {
  nodes: HardwareFlowNode[];
  edges: CommFlowEdge[];
  sig: string;
}

const MAX_HISTORY = 100;
const COALESCE_MS = 350;

function buildSignature(nodes: HardwareFlowNode[], edges: CommFlowEdge[]): string {
  return JSON.stringify([
    nodes.map((n) => [n.id, Math.round(n.position.x), Math.round(n.position.y), n.data]),
    edges.map((e) => [e.id, e.source, e.target, e.sourceHandle, e.targetHandle, e.data]),
  ]);
}

function takeSnapshot(nodes: HardwareFlowNode[], edges: CommFlowEdge[]): Snapshot {
  return {
    nodes: nodes.map((n) => ({ ...n, selected: false, dragging: false })),
    edges: edges.map((e) => ({ ...e, selected: false })),
    sig: buildSignature(nodes, edges),
  };
}

/**
 * Lightweight undo/redo for the node/edge graph.
 * Semantic changes (position, data, connections) are coalesced for a short window so a
 * node drag or a burst of typing becomes a single undo step. Selection-only changes are ignored.
 */
export function useGraphHistory(
  nodes: HardwareFlowNode[],
  edges: CommFlowEdge[],
  setNodes: (nodes: HardwareFlowNode[]) => void,
  setEdges: (edges: CommFlowEdge[]) => void,
) {
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  const baselineRef = useRef<Snapshot | null>(null);
  if (baselineRef.current === null) {
    baselineRef.current = takeSnapshot(nodes, edges);
  }

  const pastRef = useRef<Snapshot[]>([]);
  const futureRef = useRef<Snapshot[]>([]);
  const [counts, setCounts] = useState({ past: 0, future: 0 });

  const syncCounts = useCallback(() => {
    setCounts({ past: pastRef.current.length, future: futureRef.current.length });
  }, []);

  useEffect(() => {
    const sig = buildSignature(nodes, edges);
    if (sig === baselineRef.current!.sig) return;
    // While a drag is in progress, wait: the whole gesture must become one undo step
    if (nodes.some((n) => n.dragging)) return;

    const timer = window.setTimeout(() => {
      const currentSig = buildSignature(nodesRef.current, edgesRef.current);
      const baseline = baselineRef.current!;
      if (currentSig === baseline.sig) return;

      pastRef.current.push(baseline);
      if (pastRef.current.length > MAX_HISTORY) pastRef.current.shift();
      futureRef.current = [];
      baselineRef.current = takeSnapshot(nodesRef.current, edgesRef.current);
      syncCounts();
    }, COALESCE_MS);

    return () => window.clearTimeout(timer);
  }, [nodes, edges, syncCounts]);

  const apply = useCallback(
    (snap: Snapshot) => {
      setNodes(snap.nodes.map((n) => ({ ...n })));
      setEdges(snap.edges.map((e) => ({ ...e })));
      baselineRef.current = snap;
    },
    [setEdges, setNodes],
  );

  const undo = useCallback((): boolean => {
    const baseline = baselineRef.current!;
    const current = takeSnapshot(nodesRef.current, edgesRef.current);

    let target: Snapshot | undefined;
    if (current.sig !== baseline.sig) {
      // A change is still inside the coalescing window: revert to the last settled state.
      target = baseline;
    } else {
      target = pastRef.current.pop();
    }
    if (!target) return false;

    futureRef.current.push(current);
    apply(target);
    syncCounts();
    return true;
  }, [apply, syncCounts]);

  const redo = useCallback((): boolean => {
    const target = futureRef.current.pop();
    if (!target) return false;
    pastRef.current.push(baselineRef.current!);
    apply(target);
    syncCounts();
    return true;
  }, [apply, syncCounts]);

  return {
    undo,
    redo,
    canUndo: counts.past > 0,
    canRedo: counts.future > 0,
  };
}
