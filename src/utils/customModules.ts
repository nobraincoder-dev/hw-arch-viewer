import type {
  CustomModuleTemplate,
  HardwareCategory,
  HardwareNodeData,
  PortMode,
} from '../types/architecture';
import { CATEGORY_STYLES } from '../constants/hardware';

export const CUSTOM_MODULES_STORAGE_KEY = 'hw-arch-viewer:v1:custom-modules';

export const CUSTOM_COLOR_PRESETS: { hex: string; name: string }[] = [
  { hex: '#10B981', name: '에메랄드' },
  { hex: '#0D9488', name: '틸' },
  { hex: '#2563EB', name: '코발트' },
  { hex: '#0284C7', name: '스카이' },
  { hex: '#7C3AED', name: '바이올렛' },
  { hex: '#E11D48', name: '로즈' },
  { hex: '#D97706', name: '앰버' },
  { hex: '#334155', name: '슬레이트' },
];

export function isMultiPortNodeData(
  data: Pick<HardwareNodeData, 'hardwareType' | 'customPortMode'>,
): boolean {
  return (
    data.hardwareType === 'breadboard' ||
    data.hardwareType === 'gpio-breakout' ||
    data.customPortMode === 'multiport'
  );
}

export function inferCategoryFromName(name: string): HardwareCategory {
  const q = name.toLowerCase();
  if (
    /lidar|rplidar|radar|tof|imu|gps|gnss|sensor|센서|라이다|레이더|초음파|온도|습도|압력|자이로|가속도|적외선|카메라|mic|마이크|loadcell/.test(
      q,
    )
  ) {
    return 'sensor';
  }
  if (
    /bread|pcb|shield|hat|carrier|breakout|expander|driver|relay|확장|브레드|드라이버|릴레이|기판|배선|컨버터|mux/.test(
      q,
    )
  ) {
    return 'wiring';
  }
  if (
    /motor|servo|stepper|pump|valve|fan|heater|led|oled|lcd|display|screen|speaker|buzzer|모터|서보|펌프|밸브|팬|디스플레이|화면|스피커|부저|액추/.test(
      q,
    )
  ) {
    return 'actuator';
  }
  if (
    /lora|zigbee|wifi|ble|bluetooth|lte|5g|can|ethernet|router|gateway|broker|server|cloud|power|battery|psu|bms|전원|배터리|게이트웨이|라우터|통신|로라|서버/.test(
      q,
    )
  ) {
    return 'network';
  }
  return 'board';
}

export function loadCustomModules(): CustomModuleTemplate[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_MODULES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CustomModuleTemplate =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        item.name.trim().length > 0 &&
        typeof item.category === 'string' &&
        item.category in CATEGORY_STYLES &&
        typeof item.accentColor === 'string',
    ).map((item) => ({
      ...item,
      portMode: item.portMode === 'multiport' ? 'multiport' : 'standard',
    }));
  } catch {
    return [];
  }
}

export function saveCustomModules(modules: CustomModuleTemplate[]): void {
  try {
    window.localStorage.setItem(CUSTOM_MODULES_STORAGE_KEY, JSON.stringify(modules));
  } catch {
    // Ignore storage quota errors
  }
}

export function createCustomModuleTemplate(input: {
  name: string;
  category: HardwareCategory;
  accentColor: string;
  portMode: PortMode;
}): CustomModuleTemplate {
  const trimmedName = input.name.trim();
  const catStyle = CATEGORY_STYLES[input.category];
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    category: input.category,
    accentColor: input.accentColor || catStyle.accentColor,
    portMode: input.portMode,
    subtitle: input.portMode === 'multiport' ? 'Custom · 16-Port' : `Custom · ${catStyle.name}`,
    createdAt: new Date().toISOString(),
  };
}
