import React, { memo, useEffect, useRef, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Code2, Link2, Trash2 } from 'lucide-react';
import type { HardwareFlowNode, HardwareType } from '../../types/architecture';
import { CATEGORY_STYLES } from '../../constants/hardware';
import { isMultiPortNodeData } from '../../utils/customModules';
import { HardwareIcon } from '../icons/HardwareIcons';
import { useCanvasView } from '../../context/CanvasViewContext';
import { useLanguage } from '../../context/LanguageContext';
import { CATEGORY_LABELS } from '../../i18n/translations';

export const MULTI_PORT_COUNT = 8;
export const MULTI_PORT_POSITIONS: number[] = Array.from(
  { length: MULTI_PORT_COUNT },
  (_, i) => Number((10 + (i * 80) / (MULTI_PORT_COUNT - 1)).toFixed(2)),
);

export function isMultiPortHardware(type: HardwareType): boolean {
  return type === 'breadboard' || type === 'gpio-breakout';
}

const HardwareNodeComponent: React.FC<NodeProps<HardwareFlowNode>> = ({
  id,
  data,
  selected,
}) => {
  const {
    viewMode,
    connectivityOnly,
    selectedNodeId,
    hoveredEdgeId,
    hoveredNodeId,
    activeHighlight,
    edgeRoutes,
    onHoverNode,
    onDeleteNode,
    onRenameNode,
  } = useCanvasView();
  const { lang, t } = useLanguage();

  const style = CATEGORY_STYLES[data.category];
  const categoryName = CATEGORY_LABELS[lang][data.category];
  const accentColor = data.customColor || style.accentColor;
  const isMultiPort = isMultiPortNodeData(data);
  const isBreadboard = data.hardwareType === 'breadboard';

  const [isEditing, setIsEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(data.label);
  const inputRef = useRef<HTMLInputElement>(null);

  const isSelected = selected || selectedNodeId === id;
  const isGlowTarget = Boolean(activeHighlight?.nodeIds.includes(id));
  const isHighlightSource = Boolean(activeHighlight?.sourceNodeId === id);

  // Check if this node is highlighted via hovered edge OR hovered node (self or directly connected neighbor)
  const hoveredEdgeRoute = hoveredEdgeId ? edgeRoutes[hoveredEdgeId] : undefined;
  const isHoveredEdgeEndpoint = Boolean(
    hoveredEdgeId &&
      hoveredEdgeRoute &&
      (hoveredEdgeRoute.sourceId === id || hoveredEdgeRoute.targetId === id),
  );

  const isHoveredNodeSelf = Boolean(!hoveredEdgeId && hoveredNodeId === id);
  const isConnectedToHoveredNode = Boolean(
    !hoveredEdgeId &&
      hoveredNodeId &&
      hoveredNodeId !== id &&
      Object.values(edgeRoutes).some(
        (route) =>
          (route.sourceId === hoveredNodeId && route.targetId === id) ||
          (route.targetId === hoveredNodeId && route.sourceId === id),
      ),
  );

  const isHoverHighlighted =
    isHoveredEdgeEndpoint || isHoveredNodeSelf || isConnectedToHoveredNode;

  const isDimmed = Boolean(
    (activeHighlight && !isGlowTarget && !isHighlightSource) ||
      (!activeHighlight && hoveredEdgeId && !isHoveredEdgeEndpoint) ||
      (!activeHighlight && !hoveredEdgeId && hoveredNodeId && !isHoverHighlighted),
  );
  const codeFileCount = data.codeFiles?.length ?? 0;

  useEffect(() => {
    setDraftLabel(data.label);
  }, [data.label]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const commitRename = () => {
    const trimmed = draftLabel.trim();
    if (trimmed && trimmed !== data.label) {
      onRenameNode(id, trimmed);
    } else {
      setDraftLabel(data.label);
    }
    setIsEditing(false);
  };

  return (
    <div
      onMouseEnter={() => onHoverNode(id)}
      onMouseLeave={() => {
        if (hoveredNodeId === id) onHoverNode(null);
      }}
      className={[
        'group relative rounded-xl bg-white border transition-all duration-200 select-none',
        isMultiPort ? 'w-[312px]' : connectivityOnly ? 'w-[148px]' : 'w-[184px]',
        isGlowTarget
          ? 'border-amber-400 hw-node-glow z-20 scale-[1.02]'
          : isHoverHighlighted
            ? 'border-indigo-500 shadow-lg ring-4 ring-indigo-500/25 z-20'
            : isSelected
              ? 'border-indigo-400 shadow-lg ring-4 ring-indigo-500/20'
              : 'border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:border-slate-300 hover:shadow-md',
        isDimmed ? 'opacity-35' : 'opacity-100',
      ].join(' ')}
    >
      {/* Floating Peer Reference Glow Badge */}
      {isGlowTarget && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold shadow-md flex items-center gap-1 z-30">
          <Link2 className="w-2.5 h-2.5" />
          {t.node.referencedBadge}
        </div>
      )}

      {/* Connection Handles: 8 Top + 8 Bottom (+ Left/Right) for Breadboard/Expander, 4-way for normal nodes */}
      {isMultiPort ? (
        <>
          {MULTI_PORT_POSITIONS.map((leftPct, idx) => {
            const portNum = idx + 1;
            const powerClass =
              isBreadboard && portNum === 1
                ? 'port-vcc'
                : isBreadboard && portNum === 2
                  ? 'port-gnd'
                  : '';
            const topTitle =
              isBreadboard && portNum === 1
                ? lang === 'en' ? 'Top Port 1 (+VCC)' : '상단 포트 1 (+VCC)'
                : isBreadboard && portNum === 2
                  ? lang === 'en' ? 'Top Port 2 (-GND)' : '상단 포트 2 (-GND)'
                  : lang === 'en' ? `Top Port T${portNum}` : `상단 포트 T${portNum}`;
            const bottomTitle =
              isBreadboard && portNum === 1
                ? lang === 'en' ? 'Bottom Port 1 (+VCC)' : '하단 포트 1 (+VCC)'
                : isBreadboard && portNum === 2
                  ? lang === 'en' ? 'Bottom Port 2 (-GND)' : '하단 포트 2 (-GND)'
                  : lang === 'en' ? `Bottom Port B${portNum}` : `하단 포트 B${portNum}`;

            return (
              <React.Fragment key={portNum}>
                <Handle
                  id={`top-${portNum}`}
                  type="source"
                  position={Position.Top}
                  style={{ left: `${leftPct}%` }}
                  title={topTitle}
                  className={`multi-port-handle !-top-[5px] ${powerClass}`}
                />
                <Handle
                  id={`bottom-${portNum}`}
                  type="source"
                  position={Position.Bottom}
                  style={{ left: `${leftPct}%` }}
                  title={bottomTitle}
                  className={`multi-port-handle !-bottom-[5px] ${powerClass}`}
                />
              </React.Fragment>
            );
          })}
          <Handle id="left" type="source" position={Position.Left} className="!-left-[6px]" />
          <Handle id="right" type="source" position={Position.Right} className="!-right-[6px]" />
        </>
      ) : (
        <>
          <Handle id="top" type="source" position={Position.Top} className="!-top-[6px]" />
          <Handle id="right" type="source" position={Position.Right} className="!-right-[6px]" />
          <Handle id="bottom" type="source" position={Position.Bottom} className="!-bottom-[6px]" />
          <Handle id="left" type="source" position={Position.Left} className="!-left-[6px]" />
        </>
      )}

      {/* Top Visual Hardware Illustration Header */}
      <div
        className={[
          'relative flex flex-col items-center justify-center rounded-t-[11px] border-b border-slate-100',
          isMultiPort ? 'px-3 pt-4 pb-2' : 'px-3 pt-3 pb-2.5',
          data.customColor ? '' : style.headerBg,
        ].join(' ')}
        style={
          data.customColor
            ? { backgroundColor: `${data.customColor}14` }
            : undefined
        }
      >
        {/* Top 8-Port Silkscreen Pin Index Strip for Multi-Port Boards */}
        {isMultiPort && (
          <div className="pointer-events-none absolute top-1 left-0 right-0 h-3">
            {MULTI_PORT_POSITIONS.map((leftPct, idx) => {
              const portNum = idx + 1;
              const isVcc = isBreadboard && portNum === 1;
              const isGnd = isBreadboard && portNum === 2;
              return (
                <span
                  key={portNum}
                  style={{ left: `${leftPct}%` }}
                  className={[
                    'absolute -translate-x-1/2 font-mono text-[8.5px] font-bold leading-none',
                    isVcc
                      ? 'text-red-500'
                      : isGnd
                        ? 'text-blue-600'
                        : 'text-slate-400',
                  ].join(' ')}
                >
                  {isVcc ? '+' : isGnd ? '−' : `T${portNum}`}
                </span>
              );
            })}
          </div>
        )}

        <span
          className={[
            'absolute left-2.5 h-2 w-2 rounded-full',
            isMultiPort ? 'top-5' : 'top-2',
          ].join(' ')}
          style={{ backgroundColor: accentColor }}
          title={categoryName}
        />

        {codeFileCount > 0 && (
          <span
            className={[
              'absolute bottom-1.5 right-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-slate-100 text-[9.5px] font-mono font-semibold shadow-xs transition-opacity duration-200',
              connectivityOnly ? 'opacity-0 pointer-events-none' : 'opacity-100',
            ].join(' ')}
            title={t.node.codeFilesTooltip(codeFileCount)}
          >
            <Code2 className="w-2.5 h-2.5 text-emerald-400" />
            {codeFileCount}
          </span>
        )}

        {viewMode === 'edit' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNode(id);
            }}
            title={t.node.deleteNodeTitle}
            className={[
              'nodrag nopan absolute right-1.5 p-1 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-white/90 hover:text-rose-600 transition-all cursor-pointer',
              isMultiPort ? 'top-4' : 'top-1.5',
            ].join(' ')}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        <HardwareIcon
          type={data.hardwareType}
          category={data.category}
          customColor={data.customColor}
          className={[
            'drop-shadow-[0_2px_4px_rgba(15,23,42,0.08)] transition-transform duration-200 group-hover:scale-[1.03]',
            isMultiPort
              ? 'w-[126px] h-[64px]'
              : connectivityOnly
                ? 'w-[66px] h-[46px]'
                : 'w-[82px] h-[56px]',
          ].join(' ')}
        />
      </div>

      {/* Bottom Hardware Title & Meta */}
      <div className={isMultiPort ? 'relative px-3 pt-2 pb-4 text-center' : 'px-3 py-2.5 text-center'}>
        {isEditing && viewMode === 'edit' ? (
          <input
            ref={inputRef}
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') {
                setDraftLabel(data.label);
                setIsEditing(false);
              }
            }}
            className="nodrag nopan w-full text-center text-[13px] font-semibold text-slate-900 bg-slate-50 border border-indigo-400 rounded px-1.5 py-0.5 outline-none"
          />
        ) : (
          <div
            onDoubleClick={(e) => {
              if (viewMode !== 'edit') return;
              e.stopPropagation();
              setIsEditing(true);
            }}
            title={
              viewMode === 'edit'
                ? t.node.titleHintEdit
                : t.node.titleHintView
            }
            className="text-[13.5px] font-semibold text-slate-900 truncate tracking-tight"
          >
            {data.label}
          </div>
        )}

        <div
          className={[
            'overflow-hidden transition-all duration-200 ease-out',
            connectivityOnly ? 'max-h-0 opacity-0' : 'max-h-6 opacity-100',
          ].join(' ')}
        >
          <div className="mt-0.5 text-[11px] text-slate-500 font-mono truncate">
            {data.ip?.trim()
              ? data.ip
              : isMultiPort && !(data.subtitle ?? '').includes('16-Port')
                ? `${data.subtitle ?? categoryName} · 16-Port`
                : (data.subtitle ?? categoryName)}
          </div>
        </div>

        {/* Bottom 8-Port Silkscreen Pin Index Strip for Multi-Port Boards */}
        {isMultiPort && (
          <div className="pointer-events-none absolute bottom-1 left-0 right-0 h-3">
            {MULTI_PORT_POSITIONS.map((leftPct, idx) => {
              const portNum = idx + 1;
              const isVcc = isBreadboard && portNum === 1;
              const isGnd = isBreadboard && portNum === 2;
              return (
                <span
                  key={portNum}
                  style={{ left: `${leftPct}%` }}
                  className={[
                    'absolute -translate-x-1/2 font-mono text-[8.5px] font-bold leading-none',
                    isVcc
                      ? 'text-red-500'
                      : isGnd
                        ? 'text-blue-600'
                        : 'text-slate-400',
                  ].join(' ')}
                >
                  {isVcc ? '+' : isGnd ? '−' : `B${portNum}`}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const HardwareNode = memo(HardwareNodeComponent);
