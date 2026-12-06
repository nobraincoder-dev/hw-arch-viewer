import { toPng } from 'html-to-image';
import { getNodesBounds, getViewportForBounds } from '@xyflow/react';
import type { HardwareFlowNode } from '../types/architecture';

export async function exportCanvasToPng(
  nodes: HardwareFlowNode[],
  projectTitle: string,
): Promise<boolean> {
  const viewportEl = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!viewportEl || nodes.length === 0) return false;

  const nodesBounds = getNodesBounds(nodes);
  const padding = 80;
  const imageWidth = Math.max(960, Math.ceil(nodesBounds.width + padding * 2));
  const imageHeight = Math.max(540, Math.ceil(nodesBounds.height + padding * 2));

  const viewport = getViewportForBounds(
    nodesBounds,
    imageWidth,
    imageHeight,
    0.5,
    1.5,
    0.12,
  );

  const dataUrl = await toPng(viewportEl, {
    backgroundColor: '#F8FAFC',
    width: imageWidth,
    height: imageHeight,
    pixelRatio: 2,
    skipFonts: true,
    style: {
      width: `${imageWidth}px`,
      height: `${imageHeight}px`,
      transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
    },
  });

  const safeName =
    projectTitle
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '_') || 'hw-architecture';

  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = `${safeName}.png`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}
