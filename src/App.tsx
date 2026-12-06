import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeTypes,
} from '@xyflow/react';
import {
  AlertTriangle,
  CheckCircle2,
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  Redo2,
  Undo2,
} from 'lucide-react';
import type {
  ActiveHighlight,
  BuiltInHardwareType,
  CommEdgeData,
  CommFlowEdge,
  CustomModuleTemplate,
  HardwareCategory,
  HardwareFlowNode,
  HardwareNodeData,
  HardwareType,
  PortMode,
  ProjectDocument,
  ProtocolType,
  ViewMode,
} from './types/architecture';
import { CATEGORY_STYLES, HARDWARE_CATALOG_MAP } from './constants/hardware';
import { PROTOCOLS } from './constants/protocols';
import {
  createExampleProject,
  EXAMPLE_NODE_ROLES,
  EXAMPLE_PROJECT_TITLES,
} from './constants/exampleTemplate';
import {
  clearProjectStorage,
  exportProjectJsonFile,
  loadProjectFromStorage,
  parseProjectDocument,
  saveProjectToStorage,
} from './utils/storage';
import { buildTopicHighlight } from './utils/codeReferences';
import { autoLayoutArchitecture } from './utils/autoLayout';
import { computeAllEdgeRoutes } from './utils/edgeRouter';
import {
  createCustomModuleTemplate,
  isMultiPortNodeData,
  loadCustomModules,
  saveCustomModules,
} from './utils/customModules';
import { useGraphHistory } from './hooks/useGraphHistory';
import { exportCanvasToPng } from './utils/exportImage';
import {
  HardwareNode,
  MULTI_PORT_COUNT,
} from './components/canvas/HardwareNode';
import { CommEdge, CommEdgeMarkers } from './components/canvas/CommEdge';
import { EmptyCanvasOverlay } from './components/canvas/EmptyCanvasOverlay';
import { HardwarePalette } from './components/palette/HardwarePalette';
import { CustomModuleModal } from './components/palette/CustomModuleModal';
import { TopToolbar } from './components/toolbar/TopToolbar';
import { EdgeConfigPanel } from './components/edge/EdgeConfigPanel';
import { NodeDetailPanel } from './components/inspector/NodeDetailPanel';
import { AiImportModal } from './components/ai/AiImportModal';
import { CanvasViewProvider } from './context/CanvasViewContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { UI_TEXT } from './i18n/translations';

const nodeTypes: NodeTypes = {
  hardware: HardwareNode,
};

const edgeTypes: EdgeTypes = {
  comm: CommEdge,
};

// Leave room for the floating quick-action bar so nothing hides behind it after fit-to-screen
const FIT_OPTIONS = {
  padding: { top: '56px', right: '56px', bottom: '110px', left: '56px' },
  maxZoom: 1,
  duration: 250,
} as const;

function inferDefaultProtocol(
  sourceType?: HardwareType,
  targetType?: HardwareType,
  sourceHandle?: string | null,
  targetHandle?: string | null,
): ProtocolType {
  const pair = [sourceType, targetType];
  if (pair.includes('power-battery')) return 'Power';

  // Connecting to breadboard +VCC (port 1) or -GND (port 2) auto-selects Power (VCC/GND)
  const isBreadboardPowerPort = (
    nodeType: HardwareType | undefined,
    handle: string | null | undefined,
  ) =>
    nodeType === 'breadboard' &&
    (handle === 'top-1' ||
      handle === 'top-2' ||
      handle === 'bottom-1' ||
      handle === 'bottom-2');

  if (
    isBreadboardPowerPort(sourceType, sourceHandle) ||
    isBreadboardPowerPort(targetType, targetHandle)
  ) {
    return 'Power';
  }

  if (pair.includes('net-mqtt')) return 'MQTT';
  if (pair.includes('net-server') || pair.includes('net-mobile')) return 'HTTP/REST';
  if (pair.includes('net-bluetooth')) return 'UART/Serial';
  if (
    pair.includes('actuator-servo-sg90') ||
    pair.includes('actuator-motor') ||
    pair.includes('motor-driver-l298n')
  ) {
    return 'PWM';
  }
  if (pair.includes('sensor-ldr') || pair.includes('sensor-gas-water')) {
    return 'Analog';
  }
  if (
    pair.includes('breadboard') ||
    pair.includes('gpio-breakout') ||
    pair.includes('relay-4ch') ||
    pair.includes('actuator-led') ||
    pair.includes('actuator-buzzer') ||
    pair.includes('sensor-pir')
  ) {
    return 'GPIO';
  }
  if (
    pair.includes('sensor-mpu6050') ||
    pair.includes('display-oled') ||
    pair.includes('sensor-dht') ||
    pair.includes('sensor-ultrasonic')
  ) {
    return 'I2C/SPI';
  }
  if (pair.includes('sensor-camera')) return 'WebSocket';
  return 'GPIO';
}

function resolveAvailableMultiPortHandle(
  node: HardwareFlowNode | undefined,
  preferredHandle: string | null | undefined,
  edges: CommFlowEdge[],
): string | null | undefined {
  if (!node || !isMultiPortNodeData(node.data)) {
    return preferredHandle;
  }

  const match = /^(top|bottom)-(\d+)$/.exec(preferredHandle ?? '');
  if (!match) return preferredHandle;

  const side = match[1];
  const preferredNum = Number(match[2]);

  const occupied = new Set<string>();
  for (const edge of edges) {
    if (edge.source === node.id && edge.sourceHandle) occupied.add(edge.sourceHandle);
    if (edge.target === node.id && edge.targetHandle) occupied.add(edge.targetHandle);
  }

  const desiredId = `${side}-${preferredNum}`;
  if (!occupied.has(desiredId)) return desiredId;

  // Pick nearest unoccupied port on the same side so wires fan out cleanly
  for (let dist = 1; dist < MULTI_PORT_COUNT; dist++) {
    const right = preferredNum + dist;
    if (right <= MULTI_PORT_COUNT && !occupied.has(`${side}-${right}`)) {
      return `${side}-${right}`;
    }
    const left = preferredNum - dist;
    if (left >= 1 && !occupied.has(`${side}-${left}`)) {
      return `${side}-${left}`;
    }
  }

  return desiredId;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

const CanvasWorkspace: React.FC = () => {
  const { lang, t } = useLanguage();
  const initialSavedDoc = useMemo(() => loadProjectFromStorage(), []);

  const [projectTitle, setProjectTitle] = useState(
    initialSavedDoc?.projectTitle ?? UI_TEXT[lang].defaultProjectTitle,
  );
  const [connectivityOnly, setConnectivityOnly] = useState(
    initialSavedDoc?.connectivityOnly ?? false,
  );
  const [showPowerLines, setShowPowerLines] = useState(
    initialSavedDoc?.showPowerLines ?? true,
  );
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(
    initialSavedDoc?.updatedAt ?? null,
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showAiImportModal, setShowAiImportModal] = useState(false);
  const [customModalState, setCustomModalState] = useState<{
    open: boolean;
    initialName: string;
  }>({ open: false, initialName: '' });
  const [customModules, setCustomModules] = useState<CustomModuleTemplate[]>(() =>
    loadCustomModules(),
  );
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<HardwareFlowNode>(
    initialSavedDoc?.nodes ?? [],
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<CommFlowEdge>(
    initialSavedDoc?.edges ?? [],
  );

  const { undo, redo, canUndo, canRedo } = useGraphHistory(nodes, edges, setNodes, setEdges);
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 1280);

  // Live-translate default/example titles & example node roles when toggling KO <-> EN
  const prevLangRef = useRef(lang);
  useEffect(() => {
    const prevLang = prevLangRef.current;
    if (prevLang === lang) return;
    prevLangRef.current = lang;

    setProjectTitle((curr) => {
      if (curr === UI_TEXT[prevLang].defaultProjectTitle) {
        return UI_TEXT[lang].defaultProjectTitle;
      }
      if (curr === EXAMPLE_PROJECT_TITLES[prevLang]) {
        return EXAMPLE_PROJECT_TITLES[lang];
      }
      return curr;
    });

    setNodes((prevNodes) => {
      let changed = false;
      const next = prevNodes.map((n) => {
        const rolePair = EXAMPLE_NODE_ROLES[n.id];
        if (rolePair && n.data.role === rolePair[prevLang]) {
          changed = true;
          return { ...n, data: { ...n.data, role: rolePair[lang] } };
        }
        return n;
      });
      return changed ? next : prevNodes;
    });
  }, [lang, setNodes]);

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 1280);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const nodeCounterRef = useRef<Record<string, number>>({});
  const addSequenceRef = useRef(initialSavedDoc?.nodes.length ?? 0);
  const hasHydratedRef = useRef(false);

  const { screenToFlowPosition, fitView } = useReactFlow();

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Fit view smoothly on initial load if restored from LocalStorage
  useEffect(() => {
    if (initialSavedDoc && initialSavedDoc.nodes.length > 0) {
      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });
    }
  }, [fitView, initialSavedDoc]);

  // LocalStorage auto-save (debounced)
  useEffect(() => {
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      const isDefaultTitle =
        projectTitle === UI_TEXT.ko.defaultProjectTitle ||
        projectTitle === UI_TEXT.en.defaultProjectTitle;
      if (nodes.length === 0 && edges.length === 0 && isDefaultTitle) {
        clearProjectStorage();
        setLastSavedAt(null);
        return;
      }

      const now = new Date().toISOString();
      const doc: ProjectDocument = {
        version: 1,
        projectTitle,
        connectivityOnly,
        showPowerLines,
        nodes,
        edges,
        updatedAt: now,
      };
      if (saveProjectToStorage(doc)) {
        setLastSavedAt(now);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [edges, nodes, projectTitle, connectivityOnly, showPowerLines]);

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo, Ctrl/Cmd+A select all
  useEffect(() => {
    if (viewMode !== 'edit') return;
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;
      if (!(event.ctrlKey || event.metaKey)) return;

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        if (undo()) showToast(t.toast.undo);
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        if (redo()) showToast(t.toast.redo);
      } else if (key === 'a') {
        event.preventDefault();
        setNodes((prev) => prev.map((n) => ({ ...n, selected: true })));
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [redo, setNodes, showToast, t.toast.redo, t.toast.undo, undo, viewMode]);

  // Close inspectors & highlight on Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showResetConfirm) {
          setShowResetConfirm(false);
          return;
        }
        if (activeHighlight) {
          setActiveHighlight(null);
          return;
        }
        setSelectedEdgeId(null);
        setSelectedNodeId(null);
        setSelectedFileId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeHighlight, showResetConfirm]);

  // Clean up orphaned selections if nodes/edges are deleted via keyboard
  useEffect(() => {
    if (selectedEdgeId && !edges.some((e) => e.id === selectedEdgeId)) {
      setSelectedEdgeId(null);
    }
  }, [edges, selectedEdgeId]);

  useEffect(() => {
    if (selectedNodeId && !nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(null);
      setSelectedFileId(null);
      setActiveHighlight(null);
    }
  }, [nodes, selectedNodeId]);

  const handleViewModeChange = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      if (mode === 'view') {
        setSelectedEdgeId(null);
      }
      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });
    },
    [fitView],
  );

  const createHardwareNode = useCallback(
    (type: BuiltInHardwareType, position: { x: number; y: number }): HardwareFlowNode => {
      const catalogItem = HARDWARE_CATALOG_MAP[type];
      const nextCount = (nodeCounterRef.current[type] ?? 0) + 1;
      nodeCounterRef.current[type] = nextCount;

      const label =
        nextCount === 1
          ? catalogItem.defaultLabel
          : `${catalogItem.defaultLabel}-${nextCount}`;

      return {
        id: `node-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'hardware',
        position,
        data: {
          label,
          hardwareType: type,
          category: catalogItem.category,
          subtitle: catalogItem.subtitle,
          ip: '',
          role: '',
          codeFiles: [],
        },
      };
    },
    [],
  );

  const createCustomHardwareNode = useCallback(
    (
      template: CustomModuleTemplate,
      position: { x: number; y: number },
    ): HardwareFlowNode => {
      const key = `custom:${template.id}`;
      const nextCount = (nodeCounterRef.current[key] ?? 0) + 1;
      nodeCounterRef.current[key] = nextCount;

      const label =
        nextCount === 1 ? template.name : `${template.name}-${nextCount}`;

      return {
        id: `node-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'hardware',
        position,
        data: {
          label,
          hardwareType: 'custom',
          category: template.category,
          subtitle: template.subtitle ?? `Custom · ${CATEGORY_STYLES[template.category].name}`,
          ip: '',
          role: '',
          codeFiles: [],
          customColor: template.accentColor,
          customPortMode: template.portMode,
        },
      };
    },
    [],
  );

  const nextClickPlacementPosition = useCallback(() => {
    const seq = addSequenceRef.current;
    addSequenceRef.current += 1;
    const col = seq % 3;
    const row = Math.floor(seq / 3);
    return {
      x: 100 + col * 410,
      y: 140 + row * 250,
    };
  }, []);

  // Add built-in node via palette click
  const handleAddNodeByClick = useCallback(
    (type: BuiltInHardwareType) => {
      const pos = nextClickPlacementPosition();
      const newNode = createHardwareNode(type, pos);
      setNodes((prev) => [...prev, newNode]);

      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });
    },
    [createHardwareNode, fitView, nextClickPlacementPosition, setNodes],
  );

  // Add saved custom module via palette click
  const handleAddCustomNodeByClick = useCallback(
    (template: CustomModuleTemplate) => {
      const pos = nextClickPlacementPosition();
      const newNode = createCustomHardwareNode(template, pos);
      setNodes((prev) => [...prev, newNode]);

      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });
    },
    [createCustomHardwareNode, fitView, nextClickPlacementPosition, setNodes],
  );

  // Create new custom module -> persist to LocalStorage & spawn immediately on canvas
  const handleCreateCustomModule = useCallback(
    (input: {
      name: string;
      category: HardwareCategory;
      accentColor: string;
      portMode: PortMode;
    }) => {
      const template = createCustomModuleTemplate(input);
      setCustomModules((prev) => {
        const next = [template, ...prev];
        saveCustomModules(next);
        return next;
      });
      setCustomModalState({ open: false, initialName: '' });

      const pos = nextClickPlacementPosition();
      const newNode = createCustomHardwareNode(template, pos);
      setNodes((prev) => [...prev, newNode]);

      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });
      showToast(t.toast.customCreated(template.name));
    },
    [createCustomHardwareNode, fitView, nextClickPlacementPosition, setNodes, showToast, t.toast],
  );

  const handleDeleteCustomModule = useCallback(
    (templateId: string) => {
      setCustomModules((prev) => {
        const next = prev.filter((m) => m.id !== templateId);
        saveCustomModules(next);
        return next;
      });
      showToast(t.toast.customDeleted);
    },
    [showToast, t.toast],
  );

  // Drag & Drop from palette onto canvas (supports both built-in 28 parts and saved custom modules)
  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      if (viewMode !== 'edit') return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const customId = event.dataTransfer.getData('application/hw-arch-custom-id');
      if (customId) {
        const template = customModules.find((m) => m.id === customId);
        if (!template) return;
        const halfWidth = template.portMode === 'multiport' ? 156 : 92;
        const newNode = createCustomHardwareNode(template, {
          x: Math.round(position.x - halfWidth),
          y: Math.round(position.y - 60),
        });
        setNodes((prev) => [...prev, newNode]);
        return;
      }

      const rawType = event.dataTransfer.getData('application/hw-arch-type') as BuiltInHardwareType;
      if (!rawType || !(rawType in HARDWARE_CATALOG_MAP)) return;

      const halfWidth =
        rawType === 'breadboard' || rawType === 'gpio-breakout' ? 156 : 92;
      const newNode = createHardwareNode(rawType, {
        x: Math.round(position.x - halfWidth),
        y: Math.round(position.y - 60),
      });

      setNodes((prev) => [...prev, newNode]);
    },
    [
      createCustomHardwareNode,
      createHardwareNode,
      customModules,
      screenToFlowPosition,
      setNodes,
      viewMode,
    ],
  );

  // Connect two nodes with a custom communication edge
  const handleConnect = useCallback(
    (connection: Connection) => {
      if (viewMode !== 'edit') return;
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;

      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);

      const resolvedSourceHandle = resolveAvailableMultiPortHandle(
        sourceNode,
        connection.sourceHandle,
        edges,
      );
      const resolvedTargetHandle = resolveAvailableMultiPortHandle(
        targetNode,
        connection.targetHandle,
        edges,
      );

      const defaultProto = inferDefaultProtocol(
        sourceNode?.data.hardwareType,
        targetNode?.data.hardwareType,
        resolvedSourceHandle,
        resolvedTargetHandle,
      );
      const protoMeta = PROTOCOLS[defaultProto];

      // Derive distinct port-aware default label when plugging GPIO into a Breadboard/Expander/Wide Custom port
      let defaultTopic = protoMeta.defaultTopic;
      if (defaultProto === 'GPIO') {
        const multiPortHandle =
          (sourceNode && isMultiPortNodeData(sourceNode.data)
            ? resolvedSourceHandle
            : null) ??
          (targetNode && isMultiPortNodeData(targetNode.data)
            ? resolvedTargetHandle
            : null);
        const portMatch = /^(top|bottom)-(\d+)$/.exec(multiPortHandle ?? '');
        if (portMatch) {
          const prefix = portMatch[1] === 'top' ? 'T' : 'B';
          defaultTopic = `Port ${prefix}${portMatch[2]}`;
        }
      }

      const newEdgeId = `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newEdge: CommFlowEdge = {
        ...connection,
        sourceHandle: resolvedSourceHandle ?? connection.sourceHandle,
        targetHandle: resolvedTargetHandle ?? connection.targetHandle,
        id: newEdgeId,
        type: 'comm',
        source: connection.source,
        target: connection.target,
        data: {
          direction: 'unidirectional',
          protocol: defaultProto,
          topic: defaultTopic,
          animated: true,
        },
      };

      setEdges((prev) => addEdge(newEdge, prev));
      setSelectedNodeId(null);
      setSelectedFileId(null);
      setActiveHighlight(null);
      setSelectedEdgeId(newEdgeId);
    },
    [edges, nodes, setEdges, viewMode],
  );

  const handleUpdateEdge = useCallback(
    (edgeId: string, patch: Partial<CommEdgeData>) => {
      setEdges((prev) =>
        prev.map((edge) => {
          if (edge.id !== edgeId) return edge;
          const current: CommEdgeData = edge.data ?? {
            direction: 'unidirectional',
            protocol: 'MQTT',
            topic: '',
            payload: '',
            animated: true,
          };
          return {
            ...edge,
            data: {
              ...current,
              ...patch,
            },
          };
        }),
      );
    },
    [setEdges],
  );

  const handleReverseEdge = useCallback(
    (edgeId: string) => {
      setEdges((prev) =>
        prev.map((edge) => {
          if (edge.id !== edgeId) return edge;
          return {
            ...edge,
            source: edge.target,
            target: edge.source,
            sourceHandle: edge.targetHandle,
            targetHandle: edge.sourceHandle,
          };
        }),
      );
    },
    [setEdges],
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      setEdges((prev) => prev.filter((edge) => edge.id !== edgeId));
      setSelectedEdgeId((curr) => (curr === edgeId ? null : curr));
    },
    [setEdges],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      setNodes((prev) => prev.filter((node) => node.id !== nodeId));
      setEdges((prev) =>
        prev.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
      );
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
        setSelectedFileId(null);
        setActiveHighlight(null);
      }
    },
    [selectedNodeId, setEdges, setNodes],
  );

  const handleUpdateNodeData = useCallback(
    (nodeId: string, patch: Partial<HardwareNodeData>) => {
      setNodes((prev) =>
        prev.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, ...patch } }
            : node,
        ),
      );
    },
    [setNodes],
  );

  const handleRenameNode = useCallback(
    (nodeId: string, newLabel: string) => {
      handleUpdateNodeData(nodeId, { label: newLabel });
    },
    [handleUpdateNodeData],
  );

  // Stage 2: Highlight topic edges & peer nodes + jump to peer code tab
  const handleHighlightTopic = useCallback(
    (topic: string, sourceNodeId: string) => {
      const highlight = buildTopicHighlight(topic, sourceNodeId, edges);
      setActiveHighlight(highlight);

      const focusIds = Array.from(new Set([sourceNodeId, ...highlight.nodeIds]));
      if (focusIds.length > 0) {
        window.requestAnimationFrame(() => {
          fitView({
            nodes: focusIds.map((id) => ({ id })),
            padding: 0.28,
            maxZoom: 1,
            duration: 300,
          });
        });
      }
    },
    [edges, fitView],
  );

  const handleJumpToPeerCode = useCallback(
    (targetNodeId: string, targetFileId: string, topic: string) => {
      setSelectedEdgeId(null);
      setSelectedNodeId(targetNodeId);
      setSelectedFileId(targetFileId);
      setActiveHighlight(buildTopicHighlight(topic, targetNodeId, edges));

      const targetNode = nodes.find((n) => n.id === targetNodeId);
      if (targetNode) {
        showToast(t.toast.jumpedToPeer(targetNode.data.label));
      }
    },
    [edges, nodes, showToast, t.toast],
  );

  // Stage 3: Example Loader, Reset, JSON Export / Import
  const handleAiImportProject = useCallback(
    (
      doc: ProjectDocument,
      stats: { nodeCount: number; edgeCount: number; codeFileCount: number },
    ) => {
      setProjectTitle(doc.projectTitle);
      setConnectivityOnly(false);
      setShowPowerLines(doc.showPowerLines ?? true);
      setNodes(doc.nodes);
      setEdges(doc.edges);
      setSelectedEdgeId(null);
      setSelectedNodeId(null);
      setSelectedFileId(null);
      setActiveHighlight(null);
      setShowAiImportModal(false);
      addSequenceRef.current = doc.nodes.length;

      window.requestAnimationFrame(() => {
        fitView(FIT_OPTIONS);
      });

      showToast(
        t.toast.aiImported(stats.nodeCount, stats.edgeCount, stats.codeFileCount),
      );
    },
    [fitView, setEdges, setNodes, showToast, t.toast],
  );

  const handleLoadExample = useCallback(() => {
    const example = createExampleProject(lang);
    setProjectTitle(example.projectTitle);
    setConnectivityOnly(false);
    setNodes(example.nodes);
    setEdges(example.edges);
    setSelectedEdgeId(null);
    setSelectedNodeId(null);
    setSelectedFileId(null);
    setActiveHighlight(null);
    addSequenceRef.current = example.nodes.length;

    window.requestAnimationFrame(() => {
      fitView(FIT_OPTIONS);
    });

    showToast(t.toast.exampleLoaded);
  }, [fitView, lang, setEdges, setNodes, showToast, t.toast]);

  const handleConfirmReset = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setProjectTitle(t.defaultProjectTitle);
    setConnectivityOnly(false);
    setShowPowerLines(true);
    setSelectedEdgeId(null);
    setSelectedNodeId(null);
    setSelectedFileId(null);
    setActiveHighlight(null);
    setShowResetConfirm(false);
    nodeCounterRef.current = {};
    addSequenceRef.current = 0;
    clearProjectStorage();
    setLastSavedAt(null);
    showToast(t.toast.resetDone);
  }, [setEdges, setNodes, showToast, t.defaultProjectTitle, t.toast]);

  const handleExportJson = useCallback(() => {
    const doc: ProjectDocument = {
      version: 1,
      projectTitle,
      connectivityOnly,
      showPowerLines,
      nodes,
      edges,
      updatedAt: new Date().toISOString(),
    };
    exportProjectJsonFile(doc);
    showToast(t.toast.jsonExported);
  }, [edges, nodes, projectTitle, connectivityOnly, showPowerLines, showToast, t.toast]);

  const handleExportPng = useCallback(async () => {
    try {
      const ok = await exportCanvasToPng(nodes, projectTitle);
      if (ok) {
        showToast(t.toast.pngExported);
      } else {
        showToast(t.toast.pngNoNodes, 'error');
      }
    } catch {
      showToast(t.toast.pngError, 'error');
    }
  }, [nodes, projectTitle, showToast, t.toast]);

  const handleAutoAlign = useCallback(() => {
    if (nodes.length === 0) return;
    const strippedEdges = edges.map((e) => ({
      ...e,
      sourceHandle: undefined,
      targetHandle: undefined,
    }));
    const aligned = autoLayoutArchitecture(nodes, strippedEdges);
    setNodes(aligned.nodes);
    setEdges(aligned.edges);
    window.requestAnimationFrame(() => {
      fitView(FIT_OPTIONS);
    });
    showToast(t.toast.autoAligned);
  }, [edges, fitView, nodes, setEdges, setNodes, showToast, t.toast]);

  const handleImportJsonFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const doc = parseProjectDocument(text);
        if (!doc) {
          showToast(t.toast.invalidJson, 'error');
          return;
        }
        setProjectTitle(doc.projectTitle);
        setConnectivityOnly(Boolean(doc.connectivityOnly));
        setShowPowerLines(doc.showPowerLines ?? true);
        setNodes(doc.nodes);
        setEdges(doc.edges);
        setSelectedEdgeId(null);
        setSelectedNodeId(null);
        setSelectedFileId(null);
        setActiveHighlight(null);
        addSequenceRef.current = doc.nodes.length;

        window.requestAnimationFrame(() => {
          fitView(FIT_OPTIONS);
        });
        showToast(t.toast.jsonImported(doc.projectTitle));
      };
      reader.onerror = () => {
        showToast(t.toast.jsonReadError, 'error');
      };
      reader.readAsText(file);
    },
    [fitView, setEdges, setNodes, showToast, t.toast],
  );

  const powerEdgeCount = useMemo(
    () => edges.filter((e) => e.data?.protocol === 'Power').length,
    [edges],
  );

  const displayEdges = useMemo(() => {
    if (showPowerLines) return edges;
    return edges.map((edge) =>
      edge.data?.protocol === 'Power' ? { ...edge, hidden: true } : edge,
    );
  }, [edges, showPowerLines]);

  const handleTogglePowerLines = useCallback(() => {
    setShowPowerLines((prev) => {
      const next = !prev;
      if (!next && selectedEdgeId) {
        const sel = edges.find((e) => e.id === selectedEdgeId);
        if (sel?.data?.protocol === 'Power') {
          setSelectedEdgeId(null);
        }
      }
      return next;
    });
  }, [edges, selectedEdgeId]);

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const selectedEdgeEndpoints = useMemo(() => {
    if (!selectedEdge) return { sourceLabel: '', targetLabel: '' };
    const src = nodes.find((n) => n.id === selectedEdge.source);
    const tgt = nodes.find((n) => n.id === selectedEdge.target);
    return {
      sourceLabel: src?.data.label ?? 'Source',
      targetLabel: tgt?.data.label ?? 'Target',
    };
  }, [nodes, selectedEdge]);

  const handleToggleConnectivityOnly = useCallback(() => {
    setConnectivityOnly((prev) => {
      const next = !prev;
      if (next) {
        setActiveHighlight(null);
      }
      return next;
    });
    // Re-fit once the node width/subtext transition has settled
    window.setTimeout(() => fitView(FIT_OPTIONS), 240);
  }, [fitView]);

  const edgeRoutes = useMemo(
    () =>
      computeAllEdgeRoutes(
        nodes,
        displayEdges.filter((e) => !e.hidden),
        connectivityOnly,
      ),
    [nodes, displayEdges, connectivityOnly],
  );

  const canvasContextValue = useMemo(
    () => ({
      viewMode,
      connectivityOnly,
      selectedEdgeId,
      selectedNodeId,
      hoveredEdgeId,
      hoveredNodeId,
      activeHighlight,
      edgeRoutes,
      onHoverEdge: setHoveredEdgeId,
      onHoverNode: setHoveredNodeId,
      onSelectEdge: (edgeId: string) => {
        if (viewMode !== 'edit') return;
        setSelectedNodeId(null);
        setSelectedFileId(null);
        setActiveHighlight(null);
        setSelectedEdgeId(edgeId);
      },
      onDeleteEdge: handleDeleteEdge,
      onDeleteNode: handleDeleteNode,
      onRenameNode: handleRenameNode,
    }),
    [
      viewMode,
      connectivityOnly,
      selectedEdgeId,
      selectedNodeId,
      hoveredEdgeId,
      hoveredNodeId,
      activeHighlight,
      edgeRoutes,
      handleDeleteEdge,
      handleDeleteNode,
      handleRenameNode,
    ],
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] overflow-hidden">
      {/* Top Toolbar */}
      <TopToolbar
        projectTitle={projectTitle}
        onProjectTitleChange={setProjectTitle}
        connectivityOnly={connectivityOnly}
        onToggleConnectivityOnly={handleToggleConnectivityOnly}
        showPowerLines={showPowerLines}
        onTogglePowerLines={handleTogglePowerLines}
        powerEdgeCount={powerEdgeCount}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        nodeCount={nodes.length}
        edgeCount={edges.length}
        lastSavedAt={lastSavedAt}
        onOpenAiImport={() => setShowAiImportModal(true)}
        onLoadExample={handleLoadExample}
        onRequestReset={() => setShowResetConfirm(true)}
        onExportJson={handleExportJson}
        onExportPng={handleExportPng}
        onImportJsonFile={handleImportJsonFile}
      />

      {/* Main Workspace Split Body */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left Hardware Node Palette (Edit Mode Only) */}
        {viewMode === 'edit' && !(selectedNode && isNarrow) && (
          <HardwarePalette
            customModules={customModules}
            onAddNode={handleAddNodeByClick}
            onAddCustomNode={handleAddCustomNodeByClick}
            onDeleteCustomModule={handleDeleteCustomModule}
            onOpenCustomModal={(initialName = '') =>
              setCustomModalState({ open: true, initialName })
            }
          />
        )}

        {/* Center Engineering Canvas */}
        <main
          ref={canvasWrapperRef}
          className={[
            'flex-1 relative h-full min-w-0 bg-[#F8FAFC]',
            viewMode === 'view' ? 'clean-view-mode' : '',
          ].join(' ')}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <CanvasViewProvider value={canvasContextValue}>
            <ReactFlow
              nodes={nodes}
              edges={displayEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={handleConnect}
              onEdgeClick={(_event, edge) => {
                if (viewMode !== 'edit') return;
                setSelectedNodeId(null);
                setSelectedFileId(null);
                setActiveHighlight(null);
                setSelectedEdgeId(edge.id);
              }}
              onNodeClick={(event, node) => {
                // Ctrl/Cmd/Shift-click is multi-selection: don't open the detail panel
                if (event.shiftKey || event.ctrlKey || event.metaKey) return;
                const wasClosed = !selectedNodeId;
                setSelectedEdgeId(null);
                setSelectedNodeId(node.id);
                setSelectedFileId(node.data.codeFiles?.[0]?.id ?? null);
                setActiveHighlight(null);
                if (wasClosed) {
                  window.requestAnimationFrame(() => {
                    fitView(FIT_OPTIONS);
                  });
                }
              }}
              onPaneClick={() => {
                setSelectedEdgeId(null);
                setSelectedNodeId(null);
                setSelectedFileId(null);
                setActiveHighlight(null);
              }}
              nodesDraggable={viewMode === 'edit'}
              nodesConnectable={viewMode === 'edit'}
              snapToGrid
              snapGrid={[10, 10]}
              selectionOnDrag={viewMode === 'edit'}
              selectionMode={SelectionMode.Partial}
              panOnDrag={viewMode === 'edit' ? [1, 2] : true}
              connectionRadius={28}
              connectionMode={ConnectionMode.Loose}
              deleteKeyCode={viewMode === 'edit' ? ['Backspace', 'Delete'] : null}
              defaultEdgeOptions={{ type: 'comm' }}
              proOptions={{ hideAttribution: true }}
              minZoom={0.2}
              maxZoom={2}
            >
              <CommEdgeMarkers />

              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.1}
                color="#D3DAE5"
              />

              <Controls position="bottom-left" showInteractive={false} />

              {showMiniMap && nodes.length > 0 && (
                <MiniMap
                  position="bottom-right"
                  pannable
                  zoomable
                  nodeColor={(node) => {
                    const data = node.data as HardwareFlowNode['data'] | undefined;
                    return data
                      ? (data.customColor ?? CATEGORY_STYLES[data.category].accentColor)
                      : '#94A3B8';
                  }}
                  maskColor="rgba(248, 250, 252, 0.72)"
                />
              )}
            </ReactFlow>
          </CanvasViewProvider>

          {/* Bottom-Center Floating Canvas Quick-Action Bar */}
          {nodes.length > 0 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-0.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_4px_16px_rgba(15,23,42,0.08)] p-1 whitespace-nowrap">
              {viewMode === 'edit' && (
                <>
                  <button
                    type="button"
                    onClick={() => undo()}
                    disabled={!canUndo}
                    aria-label={t.quickBar.undo}
                    title={t.quickBar.undoTitle}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => redo()}
                    disabled={!canRedo}
                    aria-label={t.quickBar.redo}
                    title={t.quickBar.redoTitle}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <Redo2 className="w-4 h-4" />
                  </button>
                  <span className="mx-1 h-4 w-px bg-slate-200" />
                  <button
                    type="button"
                    onClick={handleAutoAlign}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                    title={t.quickBar.autoLayoutTitle}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.quickBar.autoLayout}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => fitView(FIT_OPTIONS)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                title={t.quickBar.fitViewTitle}
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.quickBar.fitView}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMiniMap((v) => !v)}
                aria-pressed={showMiniMap}
                className={[
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                  showMiniMap
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100',
                ].join(' ')}
                title={t.quickBar.minimapTitle}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.quickBar.minimap}</span>
              </button>
            </div>
          )}

          {/* Empty Canvas Onboarding Hint */}
          {nodes.length === 0 && (
            <EmptyCanvasOverlay
              onLoadExample={handleLoadExample}
              showExampleAction={viewMode === 'edit'}
            />
          )}

          {/* Floating Edge Configuration Inspector (Edit Mode Only) */}
          {viewMode === 'edit' && selectedEdge && (
            <EdgeConfigPanel
              edge={selectedEdge}
              sourceLabel={selectedEdgeEndpoints.sourceLabel}
              targetLabel={selectedEdgeEndpoints.targetLabel}
              onUpdateEdge={handleUpdateEdge}
              onReverseEdge={handleReverseEdge}
              onDeleteEdge={handleDeleteEdge}
              onClose={() => setSelectedEdgeId(null)}
            />
          )}

          {/* Toast Notification */}
          {toast && (
            <div
              role="status"
              className={[
                'fixed top-[68px] left-1/2 -translate-x-1/2 toast-enter z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl shadow-lg border text-[12.5px] font-semibold backdrop-blur-md',
                toast.tone === 'error'
                  ? 'bg-rose-50/95 border-rose-200 text-rose-800'
                  : 'bg-slate-900/95 border-slate-700 text-white',
              ].join(' ')}
            >
              {toast.tone === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          )}
        </main>

        {/* Right Slide Panel: Device Detail & Code Reference Viewer (or Connectivity Summary) */}
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            allNodes={nodes}
            allEdges={edges}
            viewMode={viewMode}
            connectivityOnly={connectivityOnly}
            activeFileId={selectedFileId}
            activeHighlight={activeHighlight}
            onSelectFile={setSelectedFileId}
            onSelectNode={(targetId) => {
              const target = nodes.find((n) => n.id === targetId);
              if (!target) return;
              setSelectedEdgeId(null);
              setSelectedNodeId(targetId);
              setSelectedFileId(target.data.codeFiles?.[0]?.id ?? null);
              setActiveHighlight(null);
            }}
            onUpdateNodeData={handleUpdateNodeData}
            onHighlightTopic={handleHighlightTopic}
            onClearHighlight={() => setActiveHighlight(null)}
            onJumpToPeerCode={handleJumpToPeerCode}
            onEditEdge={(edgeId) => {
              setSelectedNodeId(null);
              setSelectedFileId(null);
              setActiveHighlight(null);
              setSelectedEdgeId(edgeId);
            }}
            onClose={() => {
              setSelectedNodeId(null);
              setSelectedFileId(null);
              setActiveHighlight(null);
            }}
          />
        )}
      </div>

      {/* Custom Hardware Module Creator Modal */}
      {customModalState.open && (
        <CustomModuleModal
          initialName={customModalState.initialName}
          onCreate={handleCreateCustomModule}
          onClose={() => setCustomModalState({ open: false, initialName: '' })}
        />
      )}

      {/* AI Code Analysis Import Modal */}
      {showAiImportModal && (
        <AiImportModal
          onImportProject={handleAiImportProject}
          onClose={() => setShowAiImportModal(false)}
        />
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="reset-dialog-title"
                  className="text-[15px] font-bold text-slate-900"
                >
                  {t.resetModal.title}
                </h3>
                <p className="mt-1 text-[12.5px] text-slate-600 leading-relaxed">
                  {t.resetModal.body(nodes.length, edges.length)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[12.5px] font-semibold text-slate-700 cursor-pointer"
              >
                {t.resetModal.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-[12.5px] font-semibold text-white shadow-xs cursor-pointer"
              >
                {t.resetModal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <ReactFlowProvider>
        <CanvasWorkspace />
      </ReactFlowProvider>
    </LanguageProvider>
  );
}

export default App;
