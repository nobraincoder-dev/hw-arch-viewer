import { Position } from '@xyflow/react';
import type { CommFlowEdge, HardwareFlowNode } from '../types/architecture';
import { isMultiPortNodeData } from './customModules';

export interface EdgeRouteGeometry {
  /** Custom obstacle-avoiding rounded orthogonal SVG path (used when computed) */
  path: string;
  labelX: number;
  labelY: number;
  /** Distributed endpoint coordinates (prevents multi-wire overlap on shared handles) */
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  /** Whether this edge took a bypass highway around intermediate nodes */
  isHighway: boolean;
  /** Endpoint IDs & labels for exact hover traceability */
  sourceId: string;
  targetId: string;
  sourceLabel: string;
  targetLabel: string;
}

interface Box {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

interface Pt {
  x: number;
  y: number;
}

const STANDARD_W = 184;
const MULTIPORT_W = 312;
const NODE_H_FULL = 136;
const NODE_H_COMPACT = 108;
const OBSTACLE_PAD = 18;
const CORNER_RADIUS = 12;

function getNodeBox(node: HardwareFlowNode, connectivityOnly: boolean): Box {
  const isMulti = isMultiPortNodeData(node.data);
  const w = node.measured?.width ?? (isMulti ? MULTIPORT_W : connectivityOnly ? 148 : STANDARD_W);
  const h = node.measured?.height ?? (connectivityOnly ? NODE_H_COMPACT : NODE_H_FULL);
  return {
    id: node.id,
    left: node.position.x,
    right: node.position.x + w,
    top: node.position.y,
    bottom: node.position.y + h,
    cx: node.position.x + w / 2,
    cy: node.position.y + h / 2,
    w,
    h,
  };
}

function parseHandleSide(handleId?: string | null): Position {
  if (!handleId) return Position.Right;
  if (handleId === 'left') return Position.Left;
  if (handleId === 'right') return Position.Right;
  if (handleId === 'top' || handleId.startsWith('top-')) return Position.Top;
  if (handleId === 'bottom' || handleId.startsWith('bottom-')) return Position.Bottom;
  return Position.Right;
}

function getMultiPortFraction(handleId?: string | null): number | null {
  const match = /^(?:top|bottom)-(\d+)$/.exec(handleId ?? '');
  if (!match) return null;
  const idx = Math.max(1, Math.min(8, Number(match[1]))) - 1;
  return (10 + (idx * 80) / 7) / 100;
}

function getHandleAnchor(
  box: Box,
  handleId: string | null | undefined,
  fallbackSide: Position,
  slotOffsetPx: number,
): { x: number; y: number; side: Position } {
  const side = handleId ? parseHandleSide(handleId) : fallbackSide;
  const multiFrac = getMultiPortFraction(handleId);

  if (side === Position.Left) {
    const clampedY = Math.max(box.top + 18, Math.min(box.bottom - 18, box.cy + slotOffsetPx));
    return { x: box.left, y: clampedY, side };
  }
  if (side === Position.Right) {
    const clampedY = Math.max(box.top + 18, Math.min(box.bottom - 18, box.cy + slotOffsetPx));
    return { x: box.right, y: clampedY, side };
  }
  if (side === Position.Top) {
    const baseX = multiFrac !== null ? box.left + box.w * multiFrac : box.cx + slotOffsetPx;
    const clampedX = Math.max(box.left + 16, Math.min(box.right - 16, baseX));
    return { x: clampedX, y: box.top, side };
  }
  const baseX = multiFrac !== null ? box.left + box.w * multiFrac : box.cx + slotOffsetPx;
  const clampedX = Math.max(box.left + 16, Math.min(box.right - 16, baseX));
  return { x: clampedX, y: box.bottom, side: Position.Bottom };
}

/**
 * Checks if an axis-aligned segment (a -> b) enters a padded box.
 */
function segmentIntersectsBox(a: Pt, b: Pt, box: Box, pad = OBSTACLE_PAD): boolean {
  const l = box.left - pad;
  const r = box.right + pad;
  const t = box.top - pad;
  const bt = box.bottom + pad;

  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);

  if (maxX <= l || minX >= r || maxY <= t || minY >= bt) return false;
  return true;
}

function polylineHitsAnyObstacle(pts: Pt[], obstacles: Box[], ignoreIds: Set<string>): boolean {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1) continue;
    for (const box of obstacles) {
      if (ignoreIds.has(box.id)) continue;
      if (segmentIntersectsBox(a, b, box)) return true;
    }
  }
  return false;
}

function simplifyPolyline(pts: Pt[]): Pt[] {
  const dedup: Pt[] = [];
  for (const p of pts) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5) {
      dedup.push(p);
    }
  }
  if (dedup.length <= 2) return dedup;

  const out: Pt[] = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1];
    const b = dedup[i];
    const c = dedup[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

/**
 * Converts an orthogonal polyline into a smooth SVG path with rounded quadratic corners.
 */
function buildRoundedOrthogonalPath(rawPts: Pt[], radius = CORNER_RADIUS): string {
  const pts = simplifyPolyline(rawPts);
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  const parts: string[] = [`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`];

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r < 1) {
      parts.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }

    const p1x = curr.x - (v1x / len1) * r;
    const p1y = curr.y - (v1y / len1) * r;
    const p2x = curr.x + (v2x / len2) * r;
    const p2y = curr.y + (v2y / len2) * r;

    parts.push(`L ${p1x.toFixed(1)} ${p1y.toFixed(1)}`);
    parts.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`);
  }

  const last = pts[pts.length - 1];
  parts.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return parts.join(' ');
}

function getStubPoint(pt: Pt, side: Position, len: number): Pt {
  switch (side) {
    case Position.Right:
      return { x: pt.x + len, y: pt.y };
    case Position.Left:
      return { x: pt.x - len, y: pt.y };
    case Position.Top:
      return { x: pt.x, y: pt.y - len };
    case Position.Bottom:
      return { x: pt.x, y: pt.y + len };
  }
}

/**
 * Picks the cleanest candidate label point along the longest horizontal (or vertical) segment
 * of a polyline that does not overlap any node or already-placed badge.
 */
function pickCleanLabelPosition(
  pts: Pt[],
  allNodeBoxes: Box[],
  placedBadges: { left: number; right: number; top: number; bottom: number }[],
  connectivityOnly: boolean,
): { x: number; y: number } {
  const simplified = simplifyPolyline(pts);
  const badgeW = connectivityOnly ? 84 : 182;
  const badgeH = connectivityOnly ? 30 : 50;

  interface Candidate {
    x: number;
    y: number;
    segLen: number;
    isHoriz: boolean;
  }

  const candidates: Candidate[] = [];
  for (let i = 0; i < simplified.length - 1; i++) {
    const a = simplified[i];
    const b = simplified[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 36) continue;
    const isHoriz = Math.abs(a.y - b.y) < 1;

    // Sample several fractions along long segments (center first, then shifted)
    const fracs =
      len > 360
        ? [0.5, 0.32, 0.68, 0.2, 0.8, 0.42, 0.58]
        : len > 200
          ? [0.5, 0.34, 0.66, 0.24, 0.76]
          : [0.5, 0.35, 0.65];
    for (const f of fracs) {
      candidates.push({
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        segLen: len,
        isHoriz,
      });
    }
  }

  // Prefer horizontal long segments near center
  candidates.sort((a, b) => {
    if (a.isHoriz !== b.isHoriz) return a.isHoriz ? -1 : 1;
    return b.segLen - a.segLen;
  });

  const scorePoint = (x: number, y: number): number => {
    const l = x - badgeW / 2;
    const r = x + badgeW / 2;
    const t = y - badgeH / 2;
    const bt = y + badgeH / 2;
    let penalty = 0;

    for (const nb of allNodeBoxes) {
      if (r > nb.left - 8 && l < nb.right + 8 && bt > nb.top - 8 && t < nb.bottom + 8) {
        penalty += 1000;
      }
    }
    for (const pb of placedBadges) {
      if (r > pb.left - 6 && l < pb.right + 6 && bt > pb.top - 6 && t < pb.bottom + 6) {
        penalty += 400;
      }
    }
    return penalty;
  };

  let best: Pt = candidates[0] ?? {
    x: (simplified[0].x + simplified[simplified.length - 1].x) / 2,
    y: (simplified[0].y + simplified[simplified.length - 1].y) / 2,
  };
  let bestPenalty = scorePoint(best.x, best.y);

  for (const cand of candidates) {
    const pen = scorePoint(cand.x, cand.y);
    if (pen < bestPenalty) {
      bestPenalty = pen;
      best = cand;
      if (pen === 0) break;
    }
  }

  // If still colliding with a badge, try subtle perpendicular nudges
  if (bestPenalty > 0) {
    for (const dy of [-26, 26, -48, 48]) {
      const pen = scorePoint(best.x, best.y + dy);
      if (pen < bestPenalty) {
        bestPenalty = pen;
        best = { x: best.x, y: best.y + dy };
        if (pen === 0) break;
      }
    }
  }

  placedBadges.push({
    left: best.x - badgeW / 2,
    right: best.x + badgeW / 2,
    top: best.y - badgeH / 2,
    bottom: best.y + badgeH / 2,
  });

  return { x: best.x, y: best.y };
}

/**
 * Computes obstacle-avoiding orthogonal subway-style routes, distributed fan-in/fan-out
 * endpoint offsets, dedicated top/bottom/mid bypass highways for skip-column wires,
 * and collision-free badge placements for every visible edge on the canvas.
 */
export function computeAllEdgeRoutes(
  nodes: HardwareFlowNode[],
  edges: CommFlowEdge[],
  connectivityOnly: boolean,
): Record<string, EdgeRouteGeometry> {
  const boxes = nodes.map((n) => getNodeBox(n, connectivityOnly));
  const boxById = new Map<string, Box>();
  const labelById = new Map<string, string>();
  nodes.forEach((n, idx) => {
    boxById.set(n.id, boxes[idx]);
    labelById.set(n.id, n.data.label);
  });

  // Global canvas vertical bounds for top/bottom bypass highways
  const globalMinY = boxes.length > 0 ? Math.min(...boxes.map((b) => b.top)) : 0;
  const globalMaxY = boxes.length > 0 ? Math.max(...boxes.map((b) => b.bottom)) : 600;

  // Group edges sharing the exact same (node, handleSide) so we fan out their arrival/departure Y cleanly
  const sourcePortGroups = new Map<string, CommFlowEdge[]>();
  const targetPortGroups = new Map<string, CommFlowEdge[]>();

  for (const e of edges) {
    const sb = boxById.get(e.source);
    const tb = boxById.get(e.target);
    if (!sb || !tb) continue;

    const sSide = e.sourceHandle
      ? parseHandleSide(e.sourceHandle)
      : Math.abs(tb.cx - sb.cx) >= Math.abs(tb.cy - sb.cy)
        ? tb.cx >= sb.cx
          ? Position.Right
          : Position.Left
        : tb.cy >= sb.cy
          ? Position.Bottom
          : Position.Top;

    const tSide = e.targetHandle
      ? parseHandleSide(e.targetHandle)
      : Math.abs(tb.cx - sb.cx) >= Math.abs(tb.cy - sb.cy)
        ? tb.cx >= sb.cx
          ? Position.Left
          : Position.Right
        : tb.cy >= sb.cy
          ? Position.Top
          : Position.Bottom;

    // Only group standard single handles (multi-port breadboard top-1..8 already have distinct ports)
    const sKey = `${e.source}::${e.sourceHandle ?? sSide}`;
    const tKey = `${e.target}::${e.targetHandle ?? tSide}`;

    if (!sourcePortGroups.has(sKey)) sourcePortGroups.set(sKey, []);
    if (!targetPortGroups.has(tKey)) targetPortGroups.set(tKey, []);
    sourcePortGroups.get(sKey)!.push(e);
    targetPortGroups.get(tKey)!.push(e);
  }

  // Sort each shared port group monotonically by the opposite node's Y (or X for top/bottom) to avoid stub crossings
  sourcePortGroups.forEach((group, key) => {
    const isVert = key.endsWith('top') || key.endsWith('bottom');
    group.sort((a, b) => {
      const pa = boxById.get(a.target);
      const pb = boxById.get(b.target);
      if (!pa || !pb) return 0;
      return isVert ? pa.cx - pb.cx : pa.cy - pb.cy;
    });
  });

  targetPortGroups.forEach((group, key) => {
    const isVert = key.endsWith('top') || key.endsWith('bottom');
    group.sort((a, b) => {
      const pa = boxById.get(a.source);
      const pb = boxById.get(b.source);
      if (!pa || !pb) return 0;
      return isVert ? pa.cx - pb.cx : pa.cy - pb.cy;
    });
  });

  // Track occupied vertical corridors (x) and highway lanes (top/bottom) so parallel lines never merge
  const verticalLaneUsage = new Map<number, number>(); // bucketX -> count
  let topHighwayCount = 0;
  let bottomHighwayCount = 0;
  const usedMidHighways = new Map<number, number>(); // bucketY -> count

  const allocateVerticalX = (preferredX: number, minX: number, maxX: number): number => {
    const bucket = Math.round(preferredX / 40);
    const slot = verticalLaneUsage.get(bucket) ?? 0;
    verticalLaneUsage.set(bucket, slot + 1);
    const offsets = [0, -18, 18, -36, 36, -54, 54, -72, 72];
    const delta = offsets[slot % offsets.length];
    return Math.max(minX, Math.min(maxX, preferredX + delta));
  };

  /**
   * Finds open horizontal gaps between rows in the X span [minX, maxX]
   */
  const findOpenMidHighwayY = (minX: number, maxX: number, preferredY: number, ignoreIds: Set<string>): number | null => {
    const inSpan = boxes.filter(
      (b) => !ignoreIds.has(b.id) && b.right + OBSTACLE_PAD > minX && b.left - OBSTACLE_PAD < maxX,
    );
    if (inSpan.length === 0) return preferredY;

    // Collect blocked vertical intervals
    const intervals = inSpan
      .map((b) => ({ top: b.top - OBSTACLE_PAD - 8, bottom: b.bottom + OBSTACLE_PAD + 8 }))
      .sort((a, b) => a.top - b.top);

    const merged: { top: number; bottom: number }[] = [];
    for (const iv of intervals) {
      const prev = merged[merged.length - 1];
      if (!prev || iv.top > prev.bottom) {
        merged.push({ ...iv });
      } else {
        prev.bottom = Math.max(prev.bottom, iv.bottom);
      }
    }

    // Open gaps strictly between merged blocked intervals
    const openGaps: { top: number; bottom: number; mid: number; height: number }[] = [];
    for (let i = 0; i < merged.length - 1; i++) {
      const gTop = merged[i].bottom;
      const gBot = merged[i + 1].top;
      if (gBot - gTop >= 36) {
        openGaps.push({ top: gTop, bottom: gBot, mid: (gTop + gBot) / 2, height: gBot - gTop });
      }
    }

    if (openGaps.length === 0) return null;

    // Pick open gap closest to preferredY
    openGaps.sort((a, b) => Math.abs(a.mid - preferredY) - Math.abs(b.mid - preferredY));
    const chosen = openGaps[0];
    const bucket = Math.round(chosen.mid / 30);
    const usedCount = usedMidHighways.get(bucket) ?? 0;
    usedMidHighways.set(bucket, usedCount + 1);
    const laneShifts = [0, -16, 16, -32, 32];
    const y = chosen.mid + laneShifts[usedCount % laneShifts.length];
    if (y >= chosen.top + 8 && y <= chosen.bottom - 8) {
      return y;
    }
    return null;
  };

  // Sort edges: shorter local edges first, longer skip-column express edges second so express highways stay clean
  const sortedEdges = [...edges].sort((a, b) => {
    const sa = boxById.get(a.source);
    const ta = boxById.get(a.target);
    const sb = boxById.get(b.source);
    const tb = boxById.get(b.target);
    const distA = sa && ta ? Math.abs(ta.cx - sa.cx) + Math.abs(ta.cy - sa.cy) * 0.3 : 0;
    const distB = sb && tb ? Math.abs(tb.cx - sb.cx) + Math.abs(tb.cy - sb.cy) * 0.3 : 0;
    return distA - distB;
  });

  const placedBadges: { left: number; right: number; top: number; bottom: number }[] = [];
  const routes: Record<string, EdgeRouteGeometry> = {};

  for (const edge of sortedEdges) {
    const sb = boxById.get(edge.source);
    const tb = boxById.get(edge.target);
    if (!sb || !tb) continue;

    const fallbackSrcSide =
      Math.abs(tb.cx - sb.cx) >= Math.abs(tb.cy - sb.cy)
        ? tb.cx >= sb.cx
          ? Position.Right
          : Position.Left
        : tb.cy >= sb.cy
          ? Position.Bottom
          : Position.Top;

    const fallbackTgtSide =
      Math.abs(tb.cx - sb.cx) >= Math.abs(tb.cy - sb.cy)
        ? tb.cx >= sb.cx
          ? Position.Left
          : Position.Right
        : tb.cy >= sb.cy
          ? Position.Top
          : Position.Bottom;

    const sKey = `${edge.source}::${edge.sourceHandle ?? fallbackSrcSide}`;
    const tKey = `${edge.target}::${edge.targetHandle ?? fallbackTgtSide}`;
    const sGroup = sourcePortGroups.get(sKey) ?? [edge];
    const tGroup = targetPortGroups.get(tKey) ?? [edge];

    const sIdx = Math.max(0, sGroup.findIndex((e) => e.id === edge.id));
    const tIdx = Math.max(0, tGroup.findIndex((e) => e.id === edge.id));

    // Spread multiple wires arriving at / departing from the same node edge by 16px per lane!
    const isSrcMultiPort = getMultiPortFraction(edge.sourceHandle) !== null;
    const isTgtMultiPort = getMultiPortFraction(edge.targetHandle) !== null;

    const srcSpreadStep = sGroup.length > 3 ? 14 : 18;
    const tgtSpreadStep = tGroup.length > 3 ? 14 : 18;

    const srcSlotOffset =
      !isSrcMultiPort && sGroup.length > 1
        ? Math.round((sIdx - (sGroup.length - 1) / 2) * srcSpreadStep)
        : 0;
    const tgtSlotOffset =
      !isTgtMultiPort && tGroup.length > 1
        ? Math.round((tIdx - (tGroup.length - 1) / 2) * tgtSpreadStep)
        : 0;

    const start = getHandleAnchor(sb, edge.sourceHandle, fallbackSrcSide, srcSlotOffset);
    const end = getHandleAnchor(tb, edge.targetHandle, fallbackTgtSide, tgtSlotOffset);

    const ignoreIds = new Set<string>([edge.source, edge.target]);
    const stubExitLen = 20 + (sIdx % 4) * 12;
    const stubEntryLen = 20 + (tIdx % 4) * 12;

    const pOut = getStubPoint(start, start.side, stubExitLen);
    const pIn = getStubPoint(end, end.side, stubEntryLen);

    const isHorizSrc = start.side === Position.Left || start.side === Position.Right;
    const isHorizTgt = end.side === Position.Left || end.side === Position.Right;

    // 1. Try direct clean 3-segment orthogonal path first
    let directPts: Pt[] = [];
    if (isHorizSrc && isHorizTgt) {
      const isForward =
        (start.side === Position.Right && end.side === Position.Left && pOut.x <= pIn.x) ||
        (start.side === Position.Left && end.side === Position.Right && pOut.x >= pIn.x);

      if (isForward) {
        if (Math.abs(start.y - end.y) < 2) {
          directPts = [start, end];
        } else {
          const midX = allocateVerticalX(
            (pOut.x + pIn.x) / 2,
            Math.min(pOut.x, pIn.x),
            Math.max(pOut.x, pIn.x),
          );
          directPts = [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
        }
      }
    } else if (!isHorizSrc && !isHorizTgt) {
      const isForward =
        (start.side === Position.Bottom && end.side === Position.Top && pOut.y <= pIn.y) ||
        (start.side === Position.Top && end.side === Position.Bottom && pOut.y >= pIn.y);
      if (isForward) {
        if (Math.abs(start.x - end.x) < 2) {
          directPts = [start, end];
        } else {
          const midY = (pOut.y + pIn.y) / 2 + ((sIdx - (sGroup.length - 1) / 2) * 14);
          directPts = [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
        }
      }
    } else if (isHorizSrc && !isHorizTgt) {
      // Horizontal exit -> vertical entry (L-shape or Z-shape)
      directPts = [start, pOut, { x: pOut.x, y: pIn.y }, pIn, end];
    } else {
      // Vertical exit -> horizontal entry
      directPts = [start, pOut, { x: pIn.x, y: pOut.y }, pIn, end];
    }

    let chosenPts: Pt[] = directPts;
    let isHighway = false;

    const directBlocked =
      directPts.length === 0 || polylineHitsAnyObstacle(directPts, boxes, ignoreIds);

    // 2. If blocked by any intermediate node (or backward loop), route cleanly onto an unobstructed bypass!
    if (directBlocked) {
      isHighway = true;

      if (!isHorizSrc && !isHorizTgt) {
        // Vertical same-column wire blocked by an intermediate node -> route cleanly around left/right side
        const spanMinY = Math.min(start.y, end.y);
        const spanMaxY = Math.max(start.y, end.y);
        const blocking = boxes.filter(
          (b) => !ignoreIds.has(b.id) && b.bottom > spanMinY && b.top < spanMaxY,
        );
        const minLeft = blocking.length > 0 ? Math.min(...blocking.map((b) => b.left), sb.left, tb.left) : sb.left;
        const maxRight = blocking.length > 0 ? Math.max(...blocking.map((b) => b.right), sb.right, tb.right) : sb.right;
        const rightBypassX = allocateVerticalX(maxRight + 42, maxRight + 28, maxRight + 140);
        const leftBypassX = allocateVerticalX(minLeft - 42, minLeft - 140, minLeft - 28);
        const bypassX =
          Math.abs(rightBypassX - start.x) <= Math.abs(leftBypassX - start.x)
            ? rightBypassX
            : leftBypassX;

        chosenPts = [
          start,
          pOut,
          { x: bypassX, y: pOut.y },
          { x: bypassX, y: pIn.y },
          pIn,
          end,
        ];
      } else {
        const spanMinX = Math.min(pOut.x, pIn.x);
        const spanMaxX = Math.max(pOut.x, pIn.x);
        const avgY = (start.y + end.y) / 2;

        // Try an open horizontal gutter between rows first (shortest detour)
        let highwayY = findOpenMidHighwayY(spanMinX, spanMaxX, avgY, ignoreIds);

        // If no open mid-gutter exists, route cleanly onto Top or Bottom outer highway
        if (highwayY === null) {
          const distToTop = Math.abs(avgY - globalMinY);
          const distToBottom = Math.abs(avgY - globalMaxY);
          if (distToTop <= distToBottom) {
            topHighwayCount += 1;
            highwayY = globalMinY - 46 - (topHighwayCount - 1) * 24;
          } else {
            bottomHighwayCount += 1;
            highwayY = globalMaxY + 46 + (bottomHighwayCount - 1) * 24;
          }
        }

        // Build clean 5-segment obstacle-free orthogonal route via highwayY
        const exitX = isHorizSrc ? pOut.x : start.x;
        const entryX = isHorizTgt ? pIn.x : end.x;

        const candidatePts: Pt[] = [
          start,
          pOut,
          { x: exitX, y: highwayY },
          { x: entryX, y: highwayY },
          pIn,
          end,
        ];

        // Safety fallback if even vertical drop hits a node: use outer highway
        if (polylineHitsAnyObstacle(candidatePts, boxes, ignoreIds)) {
          const distToTop = Math.abs(avgY - globalMinY);
          const distToBottom = Math.abs(avgY - globalMaxY);
          const outerY =
            distToTop <= distToBottom
              ? globalMinY - 46 - topHighwayCount++ * 24
              : globalMaxY + 46 + bottomHighwayCount++ * 24;

          chosenPts = [
            start,
            pOut,
            { x: exitX, y: outerY },
            { x: entryX, y: outerY },
            pIn,
            end,
          ];
        } else {
          chosenPts = candidatePts;
        }
      }
    }

    const svgPath = buildRoundedOrthogonalPath(chosenPts, CORNER_RADIUS);
    const labelPos = pickCleanLabelPosition(chosenPts, boxes, placedBadges, connectivityOnly);

    routes[edge.id] = {
      path: svgPath,
      labelX: labelPos.x,
      labelY: labelPos.y,
      startX: start.x,
      startY: start.y,
      endX: end.x,
      endY: end.y,
      isHighway,
      sourceId: edge.source,
      targetId: edge.target,
      sourceLabel: labelById.get(edge.source) ?? edge.source,
      targetLabel: labelById.get(edge.target) ?? edge.target,
    };
  }

  return routes;
}
