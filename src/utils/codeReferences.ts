import type {
  ActiveHighlight,
  CodeFile,
  CommFlowEdge,
  HardwareFlowNode,
} from '../types/architecture';

export interface PeerCodeMatch {
  nodeId: string;
  nodeLabel: string;
  category: HardwareFlowNode['data']['category'];
  fileId: string;
  filename: string;
  matchedTopic: string;
}

export function normalizeTopic(topic: string): string {
  return topic.trim();
}

export function collectCanvasTopics(edges: CommFlowEdge[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const edge of edges) {
    const t = normalizeTopic(edge.data?.topic ?? '');
    if (t && !seen.has(t)) {
      seen.add(t);
      result.push(t);
    }
  }
  return result;
}

export function collectFileReferencedTopics(
  file: CodeFile,
  canvasTopics: string[],
): string[] {
  const topics = new Set<string>();
  for (const t of file.linkedTopics) {
    const trimmed = normalizeTopic(t);
    if (trimmed) topics.add(trimmed);
  }
  for (const topic of canvasTopics) {
    if (topic.length >= 2 && file.content.includes(topic)) {
      topics.add(topic);
    }
  }
  return Array.from(topics);
}

export function buildTopicHighlight(
  topic: string,
  sourceNodeId: string,
  edges: CommFlowEdge[],
): ActiveHighlight {
  const targetTopic = normalizeTopic(topic);
  const matchingEdges = edges.filter(
    (e) => normalizeTopic(e.data?.topic ?? '') === targetTopic,
  );

  const edgeIds = matchingEdges.map((e) => e.id);
  const nodeIdSet = new Set<string>();

  for (const edge of matchingEdges) {
    if (edge.source !== sourceNodeId) nodeIdSet.add(edge.source);
    if (edge.target !== sourceNodeId) nodeIdSet.add(edge.target);
  }

  return {
    topic: targetTopic,
    edgeIds,
    nodeIds: Array.from(nodeIdSet),
    sourceNodeId,
  };
}

export function findPeerCodeMatches(
  topic: string,
  currentNodeId: string,
  nodes: HardwareFlowNode[],
  edges: CommFlowEdge[],
): PeerCodeMatch[] {
  const targetTopic = normalizeTopic(topic);
  if (!targetTopic) return [];

  // Prefer nodes connected to edges with this topic first, then any other node referencing the topic
  const edgeConnectedNodeIds = new Set<string>();
  for (const edge of edges) {
    if (normalizeTopic(edge.data?.topic ?? '') === targetTopic) {
      edgeConnectedNodeIds.add(edge.source);
      edgeConnectedNodeIds.add(edge.target);
    }
  }

  const matches: PeerCodeMatch[] = [];

  for (const node of nodes) {
    if (node.id === currentNodeId) continue;
    const files = node.data.codeFiles ?? [];
    for (const file of files) {
      const hasLinked = file.linkedTopics.some((t) => normalizeTopic(t) === targetTopic);
      const hasInCode = file.content.includes(targetTopic);
      if (hasLinked || hasInCode) {
        matches.push({
          nodeId: node.id,
          nodeLabel: node.data.label,
          category: node.data.category,
          fileId: file.id,
          filename: file.filename,
          matchedTopic: targetTopic,
        });
      }
    }
  }

  // Sort: directly connected nodes with code files (non-broker first) before broker configs
  return matches.sort((a, b) => {
    const aConn = edgeConnectedNodeIds.has(a.nodeId) ? 1 : 0;
    const bConn = edgeConnectedNodeIds.has(b.nodeId) ? 1 : 0;
    if (aConn !== bConn) return bConn - aConn;
    const aIsNet = a.category === 'network' ? 1 : 0;
    const bIsNet = b.category === 'network' ? 1 : 0;
    return aIsNet - bIsNet;
  });
}

export interface CodeLineSegment {
  text: string;
  topic?: string;
}

export function splitLineByTopics(
  line: string,
  topics: string[],
): CodeLineSegment[] {
  const validTopics = Array.from(
    new Set(topics.map(normalizeTopic).filter((t) => t.length >= 2)),
  ).sort((a, b) => b.length - a.length);

  if (validTopics.length === 0 || !line) {
    return [{ text: line }];
  }

  const escaped = validTopics.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = line.split(regex);

  const topicSet = new Set(validTopics);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => (topicSet.has(part) ? { text: part, topic: part } : { text: part }));
}
