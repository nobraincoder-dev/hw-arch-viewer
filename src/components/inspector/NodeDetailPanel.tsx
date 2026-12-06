import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Eye,
  FileCode2,
  Link2,
  Pencil,
  Plus,
  Radio,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveHighlight,
  CodeFile,
  CommFlowEdge,
  HardwareFlowNode,
  HardwareNodeData,
  ViewMode,
} from '../../types/architecture';
import { CATEGORY_STYLES } from '../../constants/hardware';
import { PROTOCOLS } from '../../constants/protocols';
import { HardwareIcon } from '../icons/HardwareIcons';
import {
  collectCanvasTopics,
  collectFileReferencedTopics,
  findPeerCodeMatches,
  splitLineByTopics,
} from '../../utils/codeReferences';
import { useLanguage } from '../../context/LanguageContext';
import { CATEGORY_LABELS } from '../../i18n/translations';

interface NodeDetailPanelProps {
  node: HardwareFlowNode;
  allNodes: HardwareFlowNode[];
  allEdges: CommFlowEdge[];
  viewMode: ViewMode;
  connectivityOnly: boolean;
  activeFileId: string | null;
  activeHighlight: ActiveHighlight | null;
  onSelectFile: (fileId: string | null) => void;
  onSelectNode: (nodeId: string) => void;
  onUpdateNodeData: (nodeId: string, patch: Partial<HardwareNodeData>) => void;
  onHighlightTopic: (topic: string, sourceNodeId: string) => void;
  onClearHighlight: () => void;
  onJumpToPeerCode: (nodeId: string, fileId: string, topic: string) => void;
  onEditEdge: (edgeId: string) => void;
  onClose: () => void;
}

export const NodeDetailPanel: React.FC<NodeDetailPanelProps> = ({
  node,
  allNodes,
  allEdges,
  viewMode,
  connectivityOnly,
  activeFileId,
  activeHighlight,
  onSelectFile,
  onSelectNode,
  onUpdateNodeData,
  onHighlightTopic,
  onClearHighlight,
  onJumpToPeerCode,
  onEditEdge,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const style = CATEGORY_STYLES[node.data.category];
  const categoryName = CATEGORY_LABELS[lang][node.data.category];
  const codeFiles = node.data.codeFiles ?? [];

  const [isEditingCode, setIsEditingCode] = useState(false);
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [newFilename, setNewFilename] = useState('');
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [customTopicInput, setCustomTopicInput] = useState('');

  const isReadOnly = viewMode === 'view';

  // Keep activeFile synced to an existing file on this node
  const activeFile: CodeFile | null = useMemo(() => {
    if (codeFiles.length === 0) return null;
    if (activeFileId) {
      const found = codeFiles.find((f) => f.id === activeFileId);
      if (found) return found;
    }
    return codeFiles[0];
  }, [codeFiles, activeFileId]);

  useEffect(() => {
    if (isReadOnly) {
      setIsEditingCode(false);
      setIsAddingFile(false);
      setShowTopicPicker(false);
    }
  }, [isReadOnly]);

  // Reset adding/picker state when switching to a different node
  useEffect(() => {
    setIsAddingFile(false);
    setShowTopicPicker(false);
    setNewFilename('');
    setCustomTopicInput('');
  }, [node.id]);

  // Connected edges for this node
  const connectedEdges = useMemo(() => {
    return allEdges
      .filter((e) => e.source === node.id || e.target === node.id)
      .map((edge) => {
        const isOutgoing = edge.source === node.id;
        const peerId = isOutgoing ? edge.target : edge.source;
        const peerNode = allNodes.find((n) => n.id === peerId);
        return {
          edge,
          isOutgoing,
          peerId,
          peerNode,
          peerLabel: peerNode?.data.label ?? 'Unknown',
        };
      });
  }, [allEdges, allNodes, node.id]);

  const canvasTopics = useMemo(() => collectCanvasTopics(allEdges), [allEdges]);

  // All topics referenced by the active file (explicit linkedTopics + matched in code text)
  const fileTopics = useMemo(() => {
    if (!activeFile) return [];
    return collectFileReferencedTopics(activeFile, canvasTopics);
  }, [activeFile, canvasTopics]);

  // Highlightable tokens inside the dark code viewer (file's linked topics + all canvas topics)
  const highlightableTopics = useMemo(() => {
    const set = new Set<string>(canvasTopics);
    if (activeFile) {
      activeFile.linkedTopics.forEach((t) => {
        if (t.trim()) set.add(t.trim());
      });
    }
    if (activeHighlight?.topic) {
      set.add(activeHighlight.topic);
    }
    return Array.from(set);
  }, [activeFile, activeHighlight?.topic, canvasTopics]);

  // Peer code matches for either the actively highlighted topic or all topics in active file
  const peerMatches = useMemo(() => {
    if (activeHighlight?.topic) {
      return findPeerCodeMatches(activeHighlight.topic, node.id, allNodes, allEdges);
    }
    if (fileTopics.length === 0) return [];
    const seen = new Set<string>();
    const combined = [];
    for (const topic of fileTopics) {
      for (const m of findPeerCodeMatches(topic, node.id, allNodes, allEdges)) {
        const key = `${m.nodeId}:${m.fileId}:${m.matchedTopic}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(m);
        }
      }
    }
    return combined;
  }, [activeHighlight?.topic, allEdges, allNodes, fileTopics, node.id]);

  const handleAddFile = () => {
    const trimmed = newFilename.trim() || `script_${codeFiles.length + 1}.py`;
    const newFile: CodeFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      filename: trimmed,
      content: `# ${trimmed} (${node.data.label})\n`,
      linkedTopics: [],
    };
    onUpdateNodeData(node.id, { codeFiles: [...codeFiles, newFile] });
    onSelectFile(newFile.id);
    setNewFilename('');
    setIsAddingFile(false);
    setIsEditingCode(true);
  };

  const handleDeleteFile = (fileId: string) => {
    const nextFiles = codeFiles.filter((f) => f.id !== fileId);
    onUpdateNodeData(node.id, { codeFiles: nextFiles });
    if (activeFile?.id === fileId) {
      onSelectFile(nextFiles[0]?.id ?? null);
    }
  };

  const handleUpdateFileContent = (content: string) => {
    if (!activeFile) return;
    const nextFiles = codeFiles.map((f) =>
      f.id === activeFile.id ? { ...f, content } : f,
    );
    onUpdateNodeData(node.id, { codeFiles: nextFiles });
  };

  const handleToggleLinkedTopic = (topic: string) => {
    if (!activeFile) return;
    const trimmed = topic.trim();
    if (!trimmed) return;
    const exists = activeFile.linkedTopics.includes(trimmed);
    const nextTopics = exists
      ? activeFile.linkedTopics.filter((t) => t !== trimmed)
      : [...activeFile.linkedTopics, trimmed];

    const nextFiles = codeFiles.map((f) =>
      f.id === activeFile.id ? { ...f, linkedTopics: nextTopics } : f,
    );
    onUpdateNodeData(node.id, { codeFiles: nextFiles });
    if (!exists) {
      onHighlightTopic(trimmed, node.id);
    }
  };

  const handleAddCustomTopic = () => {
    const trimmed = customTopicInput.trim();
    if (!trimmed || !activeFile) return;
    if (!activeFile.linkedTopics.includes(trimmed)) {
      handleToggleLinkedTopic(trimmed);
    } else {
      onHighlightTopic(trimmed, node.id);
    }
    setCustomTopicInput('');
    setShowTopicPicker(false);
  };

  const codeLines = useMemo(
    () => (activeFile ? activeFile.content.split('\n') : []),
    [activeFile],
  );

  // Lightweight Connectivity-Only Summary Panel (No Code Editor)
  if (connectivityOnly) {
    return (
      <aside className="w-[330px] max-w-[90vw] shrink-0 h-full bg-white border-l border-slate-200 shadow-xl flex flex-col z-30">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/80 flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className={[
                'w-12 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                style.headerBg,
                style.borderColor,
              ].join(' ')}
            >
              <HardwareIcon
                type={node.data.hardwareType}
                category={node.data.category}
                customColor={node.data.customColor}
                className="w-10 h-7"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={[
                    'text-[10px] font-bold px-1.5 py-0.5 rounded-md',
                    style.badgeBg,
                    style.badgeText,
                  ].join(' ')}
                >
                  {categoryName}
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                  {t.nodePanel.connectivityBadge}
                </span>
              </div>

              <h2 className="mt-1 text-[15px] font-bold text-slate-900 truncate">
                {node.data.label}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title={t.nodePanel.closeTitle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Role Summary + Connected Devices List */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-4 space-y-4">
          {/* Role Summary */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              {t.nodePanel.roleSummary}
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 text-[12.5px] text-slate-700 leading-relaxed">
              {node.data.role?.trim()
                ? node.data.role
                : (node.data.subtitle ?? t.nodePanel.noRoleSummary)}
            </div>
          </div>

          {/* Connected Devices List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {t.nodePanel.connectedDevices(connectedEdges.length)}
              </span>
            </div>

            {connectedEdges.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-5 text-center text-[12px] text-slate-400">
                {t.nodePanel.noConnectedDevices}
              </div>
            ) : (
              <div className="space-y-2">
                {connectedEdges.map(({ edge, isOutgoing, peerId, peerNode, peerLabel }) => {
                  const proto = PROTOCOLS[edge.data?.protocol ?? 'MQTT'];
                  const isBidi = edge.data?.direction === 'bidirectional';
                  const peerStyle = peerNode
                    ? CATEGORY_STYLES[peerNode.data.category]
                    : CATEGORY_STYLES.board;

                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => onSelectNode(peerId)}
                      className="group w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80 transition-all text-left cursor-pointer"
                    >
                      {peerNode && (
                        <div
                          className={[
                            'w-10 h-8 rounded-lg flex items-center justify-center shrink-0 border border-slate-100',
                            peerStyle.headerBg,
                          ].join(' ')}
                        >
                          <HardwareIcon
                            type={peerNode.data.hardwareType}
                            category={peerNode.data.category}
                            customColor={peerNode.data.customColor}
                            className="w-8 h-6"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12.5px] font-bold text-slate-800 truncate">
                            {peerLabel}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border leading-none"
                            style={{
                              backgroundColor: proto.badgeBg,
                              color: proto.badgeText,
                              borderColor: proto.badgeBorder,
                            }}
                          >
                            {proto.shortLabel}
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500"
                            style={{ color: proto.stroke }}
                          >
                            {isBidi ? (
                              <>
                                <ArrowLeftRight className="w-3 h-3" />
                                <span className="text-[10.5px]">{t.nodePanel.dirBidi}</span>
                              </>
                            ) : isOutgoing ? (
                              <>
                                <ArrowRight className="w-3 h-3" />
                                <span className="text-[10.5px]">{t.nodePanel.dirOut}</span>
                              </>
                            ) : (
                              <>
                                <ArrowRight className="w-3 h-3 rotate-180" />
                                <span className="text-[10.5px]">{t.nodePanel.dirIn}</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-[400px] max-w-[92vw] shrink-0 h-full bg-white border-l border-slate-200 shadow-xl flex flex-col z-30">
      {/* Section 1: Header & Device Info */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/80">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className={[
                'w-12 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                style.headerBg,
                style.borderColor,
              ].join(' ')}
            >
              <HardwareIcon
                type={node.data.hardwareType}
                category={node.data.category}
                customColor={node.data.customColor}
                className="w-10 h-7"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={[
                    'text-[10px] font-bold px-1.5 py-0.5 rounded-md',
                    style.badgeBg,
                    style.badgeText,
                  ].join(' ')}
                >
                  {categoryName}
                </span>
                {isReadOnly && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-200 text-slate-600">
                    {t.nodePanel.readOnlyBadge}
                  </span>
                )}
              </div>

              {isReadOnly ? (
                <h2 className="mt-0.5 text-[15px] font-bold text-slate-900 truncate">
                  {node.data.label}
                </h2>
              ) : (
                <input
                  type="text"
                  value={node.data.label}
                  onChange={(e) => onUpdateNodeData(node.id, { label: e.target.value })}
                  aria-label={t.nodePanel.deviceNameAria}
                  className="mt-0.5 w-full text-[15px] font-bold text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent focus:border-indigo-400 rounded-md px-1.5 -ml-1.5 py-0.5 outline-none transition-colors"
                />
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title={t.nodePanel.closeTitle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* IP & Role Memo */}
        <div className="mt-3 grid grid-cols-12 gap-2">
          <div className="col-span-5">
            <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
              {t.nodePanel.ipLabel}
            </label>
            {isReadOnly ? (
              <div className="font-mono text-[11.5px] text-slate-700 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5 truncate">
                {node.data.ip?.trim() || t.nodePanel.ipUnset}
              </div>
            ) : (
              <input
                type="text"
                value={node.data.ip ?? ''}
                onChange={(e) => onUpdateNodeData(node.id, { ip: e.target.value })}
                placeholder="192.168.10.10"
                className="w-full font-mono text-[11.5px] text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15"
              />
            )}
          </div>

          <div className="col-span-7">
            <label className="block text-[10.5px] font-semibold text-slate-500 mb-1">
              {t.nodePanel.roleLabel}
            </label>
            {isReadOnly ? (
              <div className="text-[11.5px] text-slate-700 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5 truncate">
                {node.data.role?.trim() || t.nodePanel.noRoleMemo}
              </div>
            ) : (
              <textarea
                rows={2}
                value={node.data.role ?? ''}
                onChange={(e) => onUpdateNodeData(node.id, { role: e.target.value })}
                placeholder={t.nodePanel.rolePlaceholder}
                className="w-full resize-none text-[11.5px] leading-snug text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15"
              />
            )}
          </div>
        </div>

        {/* Connected Communication Edges Summary */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-semibold text-slate-500">
              {t.nodePanel.connectedLinks(connectedEdges.length)}
            </span>
            {connectedEdges.length > 0 && (
              <span className="text-[10px] text-slate-400">
                {t.nodePanel.clickHighlightHint}
              </span>
            )}
          </div>

          {connectedEdges.length === 0 ? (
            <div className="text-[11px] text-slate-400 bg-white/70 border border-dashed border-slate-200 rounded-lg px-2.5 py-1.5">
              {t.nodePanel.noConnectedLinks}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-[72px] overflow-y-auto thin-scrollbar">
              {connectedEdges.map(({ edge, isOutgoing, peerLabel }) => {
                const proto = PROTOCOLS[edge.data?.protocol ?? 'MQTT'];
                const topic = edge.data?.topic?.trim() ?? '';
                const isHighlighted = Boolean(
                  activeHighlight && topic && activeHighlight.topic === topic,
                );
                const isBidi = edge.data?.direction === 'bidirectional';

                return (
                  <div
                    key={edge.id}
                    className={[
                      'inline-flex items-center gap-1 rounded-lg border pl-2 pr-1 py-1 text-[11px] transition-all',
                      isHighlighted
                        ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-300'
                        : 'bg-white border-slate-200 hover:border-slate-300',
                    ].join(' ')}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (topic) {
                          if (isHighlighted) {
                            onClearHighlight();
                          } else {
                            onHighlightTopic(topic, node.id);
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 cursor-pointer text-left"
                      title={
                        topic
                          ? lang === 'en'
                            ? `Highlight topic "${topic}"`
                            : `토픽 "${topic}" 하이라이트`
                          : lang === 'en'
                            ? 'No topic assigned'
                            : '토픽 미지정'
                      }
                    >
                      <span
                        className="font-bold text-[10px] px-1 py-0.2 rounded"
                        style={{
                          backgroundColor: proto.badgeBg,
                          color: proto.badgeText,
                        }}
                      >
                        {proto.shortLabel}
                      </span>
                      {isBidi ? (
                        <ArrowLeftRight className="w-3 h-3 text-slate-400" />
                      ) : (
                        <ArrowRight
                          className={[
                            'w-3 h-3 text-slate-400',
                            !isOutgoing ? 'rotate-180' : '',
                          ].join(' ')}
                        />
                      )}
                      <span className="font-semibold text-slate-700 max-w-[76px] truncate">
                        {peerLabel}
                      </span>
                      {topic && (
                        <span className="font-mono text-[10px] text-slate-500 max-w-[100px] truncate">
                          · {topic}
                        </span>
                      )}
                    </button>

                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => onEditEdge(edge.id)}
                        title={t.nodePanel.openEdgeSettings}
                        className="p-0.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Settings2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Internal Code Files Tabs & Dark Viewer/Editor */}
      <div className="flex-1 min-h-0 flex flex-col bg-slate-950 text-slate-100">
        {/* File Tab Bar */}
        <div className="px-3 pt-2.5 pb-2 bg-slate-900 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto dark-scrollbar">
          {codeFiles.map((file) => {
            const isActive = activeFile?.id === file.id;
            return (
              <div
                key={file.id}
                className={[
                  'group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-mono transition-all shrink-0 border',
                  isActive
                    ? 'bg-slate-800 text-white border-slate-700 shadow-xs'
                    : 'bg-transparent text-slate-400 border-transparent hover:bg-slate-800/60 hover:text-slate-200',
                ].join(' ')}
              >
                <button
                  type="button"
                  onClick={() => onSelectFile(file.id)}
                  className="inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileCode2
                    className={[
                      'w-3.5 h-3.5',
                      isActive ? 'text-emerald-400' : 'text-slate-500',
                    ].join(' ')}
                  />
                  <span>{file.filename}</span>
                </button>

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(file.id);
                    }}
                    title={t.nodePanel.deleteFileTitle}
                    className="p-0.5 rounded text-slate-500 opacity-0 group-hover:opacity-100 hover:text-rose-400 hover:bg-slate-700/70 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {!isReadOnly && !isAddingFile && (
            <button
              type="button"
              onClick={() => setIsAddingFile(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title={t.nodePanel.addFileTitle}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.nodePanel.addFileBtn}</span>
            </button>
          )}

          {!isReadOnly && isAddingFile && (
            <div className="inline-flex items-center gap-1 bg-slate-800 border border-indigo-500/70 rounded-lg px-2 py-1 shrink-0">
              <input
                type="text"
                autoFocus
                value={newFilename}
                onChange={(e) => setNewFilename(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddFile();
                  if (e.key === 'Escape') {
                    setIsAddingFile(false);
                    setNewFilename('');
                  }
                }}
                placeholder="main.py"
                className="w-28 bg-transparent font-mono text-[11.5px] text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={handleAddFile}
                className="px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-[10.5px] font-semibold text-white cursor-pointer"
              >
                {t.nodePanel.addBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingFile(false);
                  setNewFilename('');
                }}
                className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Active Code File Body */}
        {!activeFile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
              <Code2 className="w-5 h-5 text-slate-400" />
            </div>
            <div className="text-[13px] font-semibold text-slate-200">
              {t.nodePanel.noFilesTitle}
            </div>
            <p className="mt-1 text-[11.5px] text-slate-400 max-w-[260px] leading-relaxed">
              {isReadOnly
                ? t.nodePanel.noFilesSubReadOnly
                : t.nodePanel.noFilesSubEdit}
            </p>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => setIsAddingFile(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-[12px] font-semibold text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.nodePanel.addFirstFileBtn}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Code Sub-Toolbar: Linked Topics + View/Edit Toggle */}
            <div className="px-3 py-2 bg-slate-900/70 border-b border-slate-800/90 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 min-w-0">
                  <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="whitespace-nowrap font-medium text-slate-300">
                    {t.nodePanel.refTopicsLabel}
                  </span>
                  <span className="text-slate-600 shrink-0">·</span>
                  <span className="text-[10.5px] text-slate-500 truncate">
                    {t.nodePanel.refTopicsHint}
                  </span>
                </div>

                {!isReadOnly && (
                  <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsEditingCode(false)}
                      className={[
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                        !isEditingCode
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-200',
                      ].join(' ')}
                    >
                      <Eye className="w-3 h-3" />
                      {t.nodePanel.viewTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingCode(true)}
                      className={[
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                        isEditingCode
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-slate-200',
                      ].join(' ')}
                    >
                      <Pencil className="w-3 h-3" />
                      {t.nodePanel.editTab}
                    </button>
                  </div>
                )}
              </div>

              {/* Linked Topic Chips + Picker */}
              <div className="flex flex-wrap items-center gap-1.5">
                {fileTopics.map((topic) => {
                  const isGlowing = activeHighlight?.topic === topic;
                  const isExplicit = activeFile.linkedTopics.includes(topic);
                  return (
                    <span
                      key={topic}
                      className={[
                        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10.5px] transition-all',
                        isGlowing
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                          : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-amber-400/70',
                      ].join(' ')}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          isGlowing
                            ? onClearHighlight()
                            : onHighlightTopic(topic, node.id)
                        }
                        className="inline-flex items-center gap-1 cursor-pointer"
                        title={
                          lang === 'en'
                            ? 'Click to highlight canvas route & peer code'
                            : '클릭하여 캔버스 경로 및 상대 코드 하이라이트'
                        }
                      >
                        <Sparkles className="w-2.5 h-2.5 text-amber-400" />
                        <span>{topic}</span>
                      </button>
                      {!isReadOnly && isExplicit && (
                        <button
                          type="button"
                          onClick={() => handleToggleLinkedTopic(topic)}
                          title={t.nodePanel.unlinkTopicTitle}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </span>
                  );
                })}

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setShowTopicPicker((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed border-slate-700 text-[10.5px] text-slate-400 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
                  >
                    <Plus className="w-2.5 h-2.5" />
                    {t.nodePanel.assignTopicBtn}
                  </button>
                )}
              </div>

              {/* Topic Assignment Picker */}
              {!isReadOnly && showTopicPicker && (
                <div className="p-2.5 rounded-xl bg-slate-800/95 border border-slate-700 space-y-2">
                  <div className="text-[10.5px] font-semibold text-slate-300">
                    {t.nodePanel.topicPickerTitle}
                  </div>

                  {canvasTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {canvasTopics.map((topic) => {
                        const checked = activeFile.linkedTopics.includes(topic);
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => handleToggleLinkedTopic(topic)}
                            className={[
                              'px-2 py-0.5 rounded font-mono text-[10.5px] border transition-colors cursor-pointer',
                              checked
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500',
                            ].join(' ')}
                          >
                            {checked ? '✓ ' : '+ '}
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customTopicInput}
                      onChange={(e) => setCustomTopicInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddCustomTopic();
                      }}
                      placeholder={t.nodePanel.topicPickerPlaceholder}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 font-mono text-[11px] text-white outline-none focus:border-indigo-400"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTopic}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      {t.nodePanel.connectBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Dark Code Viewer or Dark Code Editor */}
            <div className="flex-1 min-h-0 overflow-auto dark-scrollbar bg-[#0B1120]">
              {isEditingCode && !isReadOnly ? (
                <div className="flex min-h-full font-mono text-[12px] leading-6">
                  {/* Line Numbers Gutter */}
                  <div
                    aria-hidden="true"
                    className="select-none py-3 pl-3 pr-2.5 text-right text-slate-600 bg-slate-950/60 border-r border-slate-800/80 shrink-0"
                  >
                    {codeLines.map((_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>
                  <textarea
                    value={activeFile.content}
                    onChange={(e) => handleUpdateFileContent(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const target = e.currentTarget;
                        const start = target.selectionStart;
                        const end = target.selectionEnd;
                        const next =
                          activeFile.content.slice(0, start) +
                          '    ' +
                          activeFile.content.slice(end);
                        handleUpdateFileContent(next);
                        window.requestAnimationFrame(() => {
                          target.selectionStart = target.selectionEnd = start + 4;
                        });
                      }
                    }}
                    spellCheck={false}
                    aria-label={t.nodePanel.codeEditorAria}
                    className="flex-1 min-h-full w-full py-3 px-3 bg-transparent text-slate-100 outline-none resize-none whitespace-pre overflow-x-auto"
                    rows={Math.max(codeLines.length + 2, 12)}
                  />
                </div>
              ) : (
                <div className="py-3 font-mono text-[12px] leading-6 min-w-max">
                  {codeLines.map((line, idx) => {
                    const trimmed = line.trim();
                    const isComment =
                      trimmed.startsWith('#') || trimmed.startsWith('//');
                    const segments = splitLineByTopics(line, highlightableTopics);

                    return (
                      <div
                        key={idx}
                        className="flex hover:bg-slate-800/35 px-3 transition-colors"
                      >
                        <span className="w-7 pr-3 text-right select-none text-slate-600 shrink-0">
                          {idx + 1}
                        </span>
                        <span
                          className={[
                            'whitespace-pre',
                            isComment ? 'text-slate-500 italic' : 'text-slate-200',
                          ].join(' ')}
                        >
                          {segments.length === 0 ? ' ' : null}
                          {segments.map((seg, sIdx) =>
                            seg.topic ? (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => onHighlightTopic(seg.topic!, node.id)}
                                title={
                                  lang === 'en'
                                    ? `Click topic "${seg.topic}" to highlight link & peer device`
                                    : `토픽 "${seg.topic}" 클릭: 연결 선 및 상대 기기 하이라이트`
                                }
                                className={[
                                  'inline px-1 py-0.2 mx-0.2 rounded font-semibold underline decoration-dotted underline-offset-2 transition-all cursor-pointer',
                                  activeHighlight?.topic === seg.topic
                                    ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                                    : 'bg-indigo-500/20 text-amber-300 hover:bg-amber-400/25 hover:text-amber-100',
                                ].join(' ')}
                              >
                                {seg.text}
                              </button>
                            ) : (
                              <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                            ),
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Section 3: Bottom Peer Code Reference & Jump Footer */}
      {(activeHighlight || peerMatches.length > 0) && (
        <div
          className={[
            'px-3.5 py-2.5 border-t transition-colors max-h-[34%] overflow-y-auto thin-scrollbar shrink-0',
            activeHighlight
              ? 'bg-amber-50/95 border-amber-200'
              : 'bg-slate-50 border-slate-200',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Link2
                className={[
                  'w-3.5 h-3.5 shrink-0',
                  activeHighlight ? 'text-amber-600' : 'text-indigo-600',
                ].join(' ')}
              />
              <span className="text-[11.5px] font-bold text-slate-800 truncate">
                {t.nodePanel.peerCodeHeader}
                {activeHighlight && (
                  <span className="ml-1.5 font-mono font-medium text-amber-700">
                    · {activeHighlight.topic}
                  </span>
                )}
              </span>
            </div>

            {activeHighlight && (
              <button
                type="button"
                onClick={onClearHighlight}
                className="text-[11px] font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2 shrink-0 cursor-pointer"
              >
                {t.nodePanel.clearHighlight}
              </button>
            )}
          </div>

          {peerMatches.length > 0 ? (
            <div className="flex flex-col gap-1">
              {peerMatches.map((match) => {
                const peerStyle = CATEGORY_STYLES[match.category];
                return (
                  <button
                    key={`${match.nodeId}-${match.fileId}-${match.matchedTopic}`}
                    type="button"
                    onClick={() =>
                      onJumpToPeerCode(match.nodeId, match.fileId, match.matchedTopic)
                    }
                    className="group w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 transition-all text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: peerStyle.accentColor }}
                      />
                      <span className="text-[11.5px] text-slate-700 truncate">
                        <span className="font-semibold text-slate-800">{match.nodeLabel}</span>
                        <span className="font-mono text-slate-500"> / {match.filename}</span>
                      </span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 transition-colors shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[11.5px] text-amber-800/80">
              {t.nodePanel.noPeerCodeFound(
                activeHighlight?.edgeIds.length ?? 0,
                activeHighlight?.nodeIds.length ?? 0,
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
