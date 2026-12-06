import React, { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import { ArrowLeftRight, ArrowRight, X, Zap } from 'lucide-react';
import type { CommFlowEdge, ProtocolType } from '../../types/architecture';
import { PROTOCOL_LIST, PROTOCOLS } from '../../constants/protocols';
import { useCanvasView } from '../../context/CanvasViewContext';
import { useLanguage } from '../../context/LanguageContext';

export function getMarkerId(
  protocol: ProtocolType,
  variant: 'normal' | 'active' | 'glow' = 'normal',
): string {
  const safeKey = protocol.replace(/[^a-zA-Z0-9]/g, '-');
  if (variant === 'glow') return `comm-arrow-glow-${safeKey}`;
  if (variant === 'active') return `comm-arrow-active-${safeKey}`;
  return `comm-arrow-${safeKey}`;
}

export const CommEdgeMarkers: React.FC = () => (
  <svg
    aria-hidden="true"
    style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
  >
    <defs>
      {PROTOCOL_LIST.map((proto) => (
        <React.Fragment key={proto.id}>
          {/* Bold crisp directional arrowhead (clearly visible even at zoomed-out overview) */}
          <marker
            id={getMarkerId(proto.id, 'normal')}
            viewBox="0 0 16 16"
            refX="13.5"
            refY="8"
            markerWidth="15"
            markerHeight="15"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M 1.5 2 L 14.5 8 L 1.5 14 L 4.6 8 Z"
              fill={proto.stroke}
              stroke="#F8FAFC"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </marker>

          {/* Larger emphasized arrowhead when edge or connected node is hovered/selected */}
          <marker
            id={getMarkerId(proto.id, 'active')}
            viewBox="0 0 16 16"
            refX="13.5"
            refY="8"
            markerWidth="18"
            markerHeight="18"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M 1.5 1.8 L 14.8 8 L 1.5 14.2 L 4.6 8 Z"
              fill={proto.stroke}
              stroke="#F8FAFC"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </marker>

          {/* Amber glow arrowhead for active code-topic reference */}
          <marker
            id={getMarkerId(proto.id, 'glow')}
            viewBox="0 0 16 16"
            refX="13.5"
            refY="8"
            markerWidth="18"
            markerHeight="18"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M 1.5 1.8 L 14.8 8 L 1.5 14.2 L 4.6 8 Z"
              fill="#F59E0B"
              stroke="#F8FAFC"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </marker>
        </React.Fragment>
      ))}
    </defs>
  </svg>
);

const CommEdgeComponent: React.FC<EdgeProps<CommFlowEdge>> = ({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}) => {
  const {
    viewMode,
    connectivityOnly,
    selectedEdgeId,
    hoveredEdgeId,
    hoveredNodeId,
    activeHighlight,
    edgeRoutes,
    onHoverEdge,
    onSelectEdge,
    onDeleteEdge,
  } = useCanvasView();
  const { t } = useLanguage();

  const protocol: ProtocolType = data?.protocol ?? 'MQTT';
  const direction = data?.direction ?? 'unidirectional';
  const topic = (data?.topic ?? '').trim();
  const animated = data?.animated ?? true;

  const protoMeta = PROTOCOLS[protocol];
  const isPowerLine = protocol === 'Power';
  const isSelected = selected || selectedEdgeId === id;
  const isHovered = hoveredEdgeId === id;
  const isConnectedToHoveredNode = Boolean(
    !activeHighlight && !hoveredEdgeId && hoveredNodeId && (source === hoveredNodeId || target === hoveredNodeId),
  );
  const isGlowing = Boolean(activeHighlight?.edgeIds.includes(id));

  // Interactive focus dimming: symmetrical for both edge hover and node hover
  let isDimmed = false;
  if (activeHighlight) {
    isDimmed = !isGlowing;
  } else if (hoveredEdgeId) {
    isDimmed = !isHovered;
  } else if (hoveredNodeId) {
    isDimmed = !isConnectedToHoveredNode;
  }

  // Hovering a node gives all its connected edges the exact same highlight treatment as hovering an edge
  const isHighlighted = isHovered || isConnectedToHoveredNode;
  const isSpotlit = isGlowing || isHighlighted;
  const showShortTopicLabel = !connectivityOnly && topic.length > 0;

  // Prefer precomputed obstacle-avoiding highway orthogonal route; fall back to SmoothStep
  const precomputed = edgeRoutes[id];
  let edgePath: string;
  let labelX: number;
  let labelY: number;

  if (precomputed && precomputed.path) {
    edgePath = precomputed.path;
    labelX = precomputed.labelX;
    labelY = precomputed.labelY;
  } else {
    const [fallbackPath, fbX, fbY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 12,
      offset: 20,
    });
    edgePath = fallbackPath;
    labelX = fbX;
    labelY = fbY;
  }

  const strokeColor = isGlowing ? '#F59E0B' : protoMeta.stroke;
  const markerVariant = isGlowing ? 'glow' : isHighlighted || isSelected ? 'active' : 'normal';
  const markerUrl = `url(#${getMarkerId(protocol, markerVariant)})`;

  return (
    <g
      onMouseEnter={() => onHoverEdge(id)}
      onMouseLeave={() => onHoverEdge(null)}
      style={{
        opacity: isDimmed ? 0.14 : 1,
        transition: 'opacity 160ms ease',
      }}
    >
      {/* Background-colored Halo / Gap stroke so crossing wires clearly show over/under layering */}
      <path
        d={edgePath}
        fill="none"
        stroke="#F8FAFC"
        strokeWidth={isSpotlit ? 12 : isPowerLine ? 10 : 8.5}
        strokeLinecap="butt"
        strokeLinejoin="round"
        style={{ pointerEvents: 'none' }}
      />

      {/* Vibrant Glow Aura when referenced by active code topic */}
      {isGlowing && (
        <path
          d={edgePath}
          fill="none"
          stroke="#F59E0B"
          strokeLinecap="round"
          className="comm-edge-glow-aura"
        />
      )}

      {/* Rich highlight halo when selected, hovered, or connected to hovered module */}
      {(isSelected || isHighlighted) && !isGlowing && (
        <path
          d={edgePath}
          fill="none"
          stroke={protoMeta.stroke}
          strokeOpacity={isHighlighted ? 0.3 : 0.2}
          strokeWidth={isHighlighted ? 11 : 8.5}
          strokeLinecap="round"
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Dual-tone Red + Black VCC/GND Outer Sleeve for Power Lines */}
      {isPowerLine && !isGlowing && (
        <path
          d={edgePath}
          fill="none"
          stroke="#0F172A"
          strokeWidth={isSelected || isHighlighted ? 5.2 : 4.4}
          strokeOpacity={0.85}
          strokeLinecap="round"
        />
      )}

      {/* Main orthogonal communication wire */}
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerUrl}
        markerStart={direction === 'bidirectional' ? markerUrl : undefined}
        interactionWidth={22}
        className={animated || isGlowing ? 'comm-edge-animated' : ''}
        style={{
          stroke: strokeColor,
          strokeWidth: isGlowing || isHighlighted ? 3.4 : isPowerLine ? 2.6 : isSelected ? 2.8 : 2.2,
          transition: 'stroke-width 150ms ease, stroke 150ms ease',
        }}
      />

      {/* Interactive Edge Label */}
      <EdgeLabelRenderer>
        <div
          onMouseEnter={() => onHoverEdge(id)}
          onMouseLeave={() => onHoverEdge(null)}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            opacity: isDimmed ? 0.16 : 1,
            transition: 'opacity 160ms ease',
          }}
          className={isSpotlit ? 'nodrag nopan z-30' : 'nodrag nopan z-10'}
        >
          <div className="group relative inline-flex flex-col items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (viewMode === 'edit') {
                  onSelectEdge(id);
                }
              }}
              className={[
                'text-left transition-all duration-150',
                viewMode === 'edit' ? 'cursor-pointer' : 'cursor-default',
                showShortTopicLabel
                  ? 'max-w-[172px] rounded-lg bg-white/96 backdrop-blur-sm border shadow-sm px-2 py-0.5 hover:shadow-md'
                  : 'rounded-full bg-white/95 backdrop-blur-sm border shadow-sm px-2 py-0.5 hover:shadow-md',
                isGlowing
                  ? 'ring-2 ring-amber-400 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                  : isHighlighted
                    ? 'ring-2 ring-indigo-500/80 border-indigo-400 shadow-md scale-[1.04]'
                    : isSelected
                      ? 'ring-2 ring-offset-1 ring-indigo-500 border-indigo-400'
                      : isPowerLine
                        ? 'border-slate-700 hover:border-red-500'
                        : 'border-slate-200 hover:border-slate-300',
              ].join(' ')}
            >
              {/* Protocol Badge + Bold Direction Arrow (→ / ↔) */}
              <div className="flex items-center justify-center gap-1">
                <span
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-tight leading-none border"
                  style={{
                    backgroundColor: protoMeta.badgeBg,
                    color: protoMeta.badgeText,
                    borderColor: protoMeta.badgeBorder,
                  }}
                >
                  {isPowerLine && <Zap className="w-2.5 h-2.5 text-red-400 shrink-0" />}
                  {protoMeta.shortLabel}
                </span>

                <span
                  className="inline-flex items-center text-[11px] font-bold"
                  style={{ color: strokeColor }}
                  title={
                    direction === 'bidirectional'
                      ? t.edgePanel.dirBidirectionalTitle
                      : t.edgePanel.dirUnidirectionalTitle
                  }
                >
                  {direction === 'bidirectional' ? (
                    <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={2.6} />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.6} />
                  )}
                </span>
              </div>

              {/* Single-line Short Topic / Pin Label (Hidden in Connectivity-Only Mode) */}
              {showShortTopicLabel && (
                <div className="mt-0.5 pt-0.5 border-t border-slate-100 font-mono text-[9.5px] font-medium text-slate-600 truncate text-center leading-tight">
                  {topic}
                </div>
              )}
            </button>

            {/* Instant Hover Endpoint Breadcrumb (shows Source -> Target clearly!) */}
            {isHovered && precomputed && (
              <div className="pointer-events-none mt-1 whitespace-nowrap px-2 py-0.5 rounded-md bg-slate-900/92 text-white text-[10px] font-medium shadow-md">
                {precomputed.sourceLabel} {direction === 'bidirectional' ? '↔' : '→'}{' '}
                {precomputed.targetLabel}
              </div>
            )}

            {/* Quick Hover Delete Button for Fast Wiring Edits */}
            {viewMode === 'edit' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteEdge(id);
                }}
                title={t.edgePanel.hoverDeleteEdge}
                className="nodrag nopan absolute -top-2 -right-2 w-4.5 h-4.5 rounded-full bg-white border border-slate-300 text-slate-400 hover:bg-rose-500 hover:border-rose-600 hover:text-white shadow-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </g>
  );
};

export const CommEdge = memo(CommEdgeComponent);
