import React, { createContext, useContext } from 'react';
import type { ActiveHighlight, ViewMode } from '../types/architecture';
import type { EdgeRouteGeometry } from '../utils/edgeRouter';

interface CanvasViewContextValue {
  viewMode: ViewMode;
  connectivityOnly: boolean;
  selectedEdgeId: string | null;
  selectedNodeId: string | null;
  hoveredEdgeId: string | null;
  hoveredNodeId: string | null;
  activeHighlight: ActiveHighlight | null;
  edgeRoutes: Record<string, EdgeRouteGeometry>;
  onHoverEdge: (edgeId: string | null) => void;
  onHoverNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onRenameNode: (nodeId: string, newLabel: string) => void;
}

const CanvasViewContext = createContext<CanvasViewContextValue>({
  viewMode: 'edit',
  connectivityOnly: false,
  selectedEdgeId: null,
  selectedNodeId: null,
  hoveredEdgeId: null,
  hoveredNodeId: null,
  activeHighlight: null,
  edgeRoutes: {},
  onHoverEdge: () => {},
  onHoverNode: () => {},
  onSelectEdge: () => {},
  onDeleteEdge: () => {},
  onDeleteNode: () => {},
  onRenameNode: () => {},
});

export const CanvasViewProvider: React.FC<{
  value: CanvasViewContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <CanvasViewContext.Provider value={value}>{children}</CanvasViewContext.Provider>
);

export const useCanvasView = () => useContext(CanvasViewContext);
