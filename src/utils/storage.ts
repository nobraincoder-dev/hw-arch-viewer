import type {
  BuiltInHardwareType,
  CommFlowEdge,
  HardwareCategory,
  HardwareFlowNode,
  HardwareType,
  ProjectDocument,
} from '../types/architecture';
import { CATEGORY_STYLES, HARDWARE_CATALOG_MAP } from '../constants/hardware';
import { inferCategoryFromName } from './customModules';

const VALID_CATEGORIES = new Set<HardwareCategory>([
  'board',
  'wiring',
  'sensor',
  'actuator',
  'network',
]);

function normalizeHardwareType(rawType: string): {
  hardwareType: HardwareType;
  customTypeTag?: string;
} {
  const trimmed = rawType.trim();
  if (trimmed === 'gpio_expander') return { hardwareType: 'gpio-breakout' };
  if (trimmed in HARDWARE_CATALOG_MAP) {
    return { hardwareType: trimmed as BuiltInHardwareType };
  }
  return {
    hardwareType: 'custom',
    customTypeTag: trimmed && trimmed.toLowerCase() !== 'custom' ? trimmed : undefined,
  };
}

function normalizeCategory(
  rawCategory: unknown,
  hardwareType: HardwareType,
  label: string,
  customTypeTag?: string,
): HardwareCategory {
  if (rawCategory === 'sbc' || rawCategory === 'mcu') return 'board';
  if (typeof rawCategory === 'string' && VALID_CATEGORIES.has(rawCategory as HardwareCategory)) {
    return rawCategory as HardwareCategory;
  }
  if (hardwareType !== 'custom' && hardwareType in HARDWARE_CATALOG_MAP) {
    return HARDWARE_CATALOG_MAP[hardwareType as BuiltInHardwareType].category;
  }
  return inferCategoryFromName(`${customTypeTag ?? ''} ${label}`);
}

export const STORAGE_KEY = 'hw-arch-viewer:v1:project';

export function saveProjectToStorage(doc: ProjectDocument): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

export function loadProjectFromStorage(): ProjectDocument | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseProjectDocument(raw);
  } catch {
    return null;
  }
}

export function clearProjectStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function parseProjectDocument(rawJson: string): ProjectDocument | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ProjectDocument>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return null;

    const nodes: HardwareFlowNode[] = parsed.nodes
      .filter(
        (n): n is HardwareFlowNode =>
          Boolean(n) &&
          typeof n.id === 'string' &&
          typeof n.position?.x === 'number' &&
          typeof n.position?.y === 'number' &&
          Boolean(n.data) &&
          typeof n.data.label === 'string' &&
          typeof n.data.hardwareType === 'string',
      )
      .map((n) => {
        const { hardwareType: normalizedType, customTypeTag } = normalizeHardwareType(
          n.data.hardwareType,
        );
        const category = normalizeCategory(
          n.data.category,
          normalizedType,
          n.data.label,
          customTypeTag,
        );
        return {
          ...n,
          type: 'hardware',
          data: {
            ...n.data,
            hardwareType: normalizedType,
            category,
            ip: n.data.ip ?? '',
            role: n.data.role ?? '',
            codeFiles: Array.isArray(n.data.codeFiles) ? n.data.codeFiles : [],
            customColor:
              n.data.customColor ??
              (normalizedType === 'custom' ? CATEGORY_STYLES[category].accentColor : undefined),
            customTypeTag: n.data.customTypeTag ?? customTypeTag,
          },
        };
      });

    const nodeIdSet = new Set(nodes.map((n) => n.id));
    const edges: CommFlowEdge[] = parsed.edges
      .filter(
        (e): e is CommFlowEdge =>
          Boolean(e) &&
          typeof e.id === 'string' &&
          typeof e.source === 'string' &&
          typeof e.target === 'string' &&
          nodeIdSet.has(e.source) &&
          nodeIdSet.has(e.target),
      )
      .map((e) => ({
        ...e,
        type: 'comm',
        data: {
          direction: e.data?.direction === 'bidirectional' ? 'bidirectional' : 'unidirectional',
          protocol: e.data?.protocol ?? 'MQTT',
          topic: e.data?.topic ?? '',
          payload: e.data?.payload ?? '',
          animated: e.data?.animated ?? true,
        },
      }));

    return {
      version: 1,
      projectTitle:
        typeof parsed.projectTitle === 'string' && parsed.projectTitle.trim()
          ? parsed.projectTitle.trim()
          : '스마트 팩토리 제어 시스템',
      showPayloadDetails: Boolean(parsed.showPayloadDetails),
      connectivityOnly: Boolean(parsed.connectivityOnly),
      showPowerLines: parsed.showPowerLines !== false,
      nodes,
      edges,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function exportProjectJsonFile(doc: ProjectDocument): void {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const safeName = doc.projectTitle
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_') || 'hw-architecture';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.hw-arch.json`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
