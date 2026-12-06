import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  ArrowRightLeft,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  CommDirection,
  CommEdgeData,
  CommFlowEdge,
  ProtocolType,
} from '../../types/architecture';
import { PROTOCOL_LIST, PROTOCOLS } from '../../constants/protocols';
import { useLanguage } from '../../context/LanguageContext';
import { PROTOCOL_LABELS } from '../../i18n/translations';

interface EdgeConfigPanelProps {
  edge: CommFlowEdge;
  sourceLabel: string;
  targetLabel: string;
  onUpdateEdge: (edgeId: string, patch: Partial<CommEdgeData>) => void;
  onReverseEdge: (edgeId: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onClose: () => void;
}

export const EdgeConfigPanel: React.FC<EdgeConfigPanelProps> = ({
  edge,
  sourceLabel,
  targetLabel,
  onUpdateEdge,
  onReverseEdge,
  onDeleteEdge,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const data: CommEdgeData = {
    direction: edge.data?.direction ?? 'unidirectional',
    protocol: edge.data?.protocol ?? 'MQTT',
    topic: edge.data?.topic ?? '',
    animated: edge.data?.animated ?? true,
  };

  const handleProtocolChange = (nextProtocol: ProtocolType) => {
    const prevMeta = PROTOCOLS[data.protocol];
    const nextMeta = PROTOCOLS[nextProtocol];

    const patch: Partial<CommEdgeData> = { protocol: nextProtocol };
    if (!data.topic.trim() || data.topic === prevMeta.defaultTopic) {
      patch.topic = nextMeta.defaultTopic;
    }

    onUpdateEdge(edge.id, patch);
  };

  const handleDirectionChange = (direction: CommDirection) => {
    onUpdateEdge(edge.id, { direction });
  };

  return (
    <aside className="absolute top-4 right-4 w-[320px] max-h-[calc(100%-32px)] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col z-30 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-slate-900">{t.edgePanel.title}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-600 truncate">
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-800 truncate max-w-[105px]">
              {sourceLabel}
            </span>
            {data.direction === 'bidirectional' ? (
              <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-800 truncate max-w-[105px]">
              {targetLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title={t.edgePanel.closeTitle}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-4 space-y-4">
        {/* 1. Direction */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11.5px] font-bold text-slate-700">
              {t.edgePanel.directionLabel}
            </label>
            {data.direction === 'unidirectional' && (
              <button
                type="button"
                onClick={() => onReverseEdge(edge.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <ArrowRightLeft className="w-3 h-3" />
                {t.edgePanel.flipDirection}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDirectionChange('unidirectional')}
              className={[
                'flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-[12px] font-semibold transition-all cursor-pointer',
                data.direction === 'unidirectional'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
              ].join(' ')}
            >
              <ArrowRight className="w-3.5 h-3.5" />
              {t.edgePanel.unidirectional}
            </button>

            <button
              type="button"
              onClick={() => handleDirectionChange('bidirectional')}
              className={[
                'flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-[12px] font-semibold transition-all cursor-pointer',
                data.direction === 'bidirectional'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
              ].join(' ')}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {t.edgePanel.bidirectional}
            </button>
          </div>
        </div>

        {/* 2. Protocol Selector */}
        <div>
          <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
            {t.edgePanel.protocolLabel}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {PROTOCOL_LIST.map((proto) => {
              const active = data.protocol === proto.id;
              const isPower = proto.id === 'Power';
              const localizedLabel = PROTOCOL_LABELS[lang][proto.id].label;
              return (
                <button
                  key={proto.id}
                  type="button"
                  onClick={() => handleProtocolChange(proto.id)}
                  className={[
                    'flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer',
                    isPower ? 'col-span-2' : '',
                    active
                      ? 'shadow-xs ring-2 ring-offset-1'
                      : isPower
                        ? 'border-slate-300 bg-slate-900/5 hover:bg-slate-900/10'
                        : 'border-slate-200 bg-white hover:bg-slate-50',
                  ].join(' ')}
                  style={
                    active
                      ? {
                          backgroundColor: proto.badgeBg,
                          borderColor: proto.stroke,
                          color: proto.badgeText,
                          ['--tw-ring-color' as string]: `${proto.stroke}40`,
                        }
                      : undefined
                  }
                >
                  {isPower ? (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-900 text-red-400 shrink-0">
                      <Zap className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: proto.stroke }}
                    />
                  )}
                  <span className="text-[12px] font-semibold truncate">
                    {localizedLabel}
                  </span>
                  {isPower && (
                    <span className="ml-auto text-[10px] font-mono opacity-75">
                      +5V / +12V / GND
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Short Topic / Pin Label (Single Line) */}
        <div>
          <label
            htmlFor="edge-topic-input"
            className="block text-[11.5px] font-bold text-slate-700 mb-1.5"
          >
            {t.edgePanel.topicLabel}
          </label>
          <input
            id="edge-topic-input"
            type="text"
            value={data.topic}
            onChange={(e) => onUpdateEdge(edge.id, { topic: e.target.value })}
            placeholder={t.edgePanel.topicPlaceholder}
            className="w-full font-mono text-[12px] text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 transition-all"
          />
          <p className="mt-1 text-[10.5px] text-slate-400">
            <strong>{t.edgePanel.topicHintPrefix}</strong>
            {t.edgePanel.topicHintSuffix}
          </p>
        </div>

        {/* 4. Flow Animation Toggle */}
        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-slate-500" />
            <div>
              <div className="text-[12px] font-semibold text-slate-800">
                {t.edgePanel.animationTitle}
              </div>
              <div className="text-[10.5px] text-slate-500">
                {t.edgePanel.animationSub}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={data.animated}
            onClick={() => onUpdateEdge(edge.id, { animated: !data.animated })}
            className={[
              'relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0',
              data.animated ? 'bg-indigo-600' : 'bg-slate-300',
            ].join(' ')}
          >
            <span
              className={[
                'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform',
                data.animated ? 'translate-x-[18px]' : 'translate-x-[3px]',
              ].join(' ')}
            />
          </button>
        </div>
      </div>

      {/* Footer: Delete Edge */}
      <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50">
        <button
          type="button"
          onClick={() => onDeleteEdge(edge.id)}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-semibold text-rose-600 bg-rose-50/70 hover:bg-rose-100/90 border border-rose-200/70 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t.edgePanel.deleteEdge}
        </button>
      </div>
    </aside>
  );
};
