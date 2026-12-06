import type { ProtocolType } from '../types/architecture';

export interface ProtocolMeta {
  id: ProtocolType;
  label: string;
  shortLabel: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  defaultTopic: string;
  defaultPayload: string;
  description: string;
}

export const PROTOCOLS: Record<ProtocolType, ProtocolMeta> = {
  MQTT: {
    id: 'MQTT',
    label: 'MQTT',
    shortLabel: 'MQTT',
    stroke: '#7C3AED',
    badgeBg: '#F5F3FF',
    badgeText: '#6D28D9',
    badgeBorder: '#DDD6FE',
    defaultTopic: 'factory/device/telemetry',
    defaultPayload: '{"temp": 24.5, "status": "ok"}',
    description: '경량 Pub/Sub IoT 메시징',
  },
  'HTTP/REST': {
    id: 'HTTP/REST',
    label: 'HTTP/REST',
    shortLabel: 'HTTP',
    stroke: '#2563EB',
    badgeBg: '#EFF6FF',
    badgeText: '#1D4ED8',
    badgeBorder: '#BFDBFE',
    defaultTopic: 'POST /api/v1/commands',
    defaultPayload: '{"action": "start", "speed": 80}',
    description: '요청/응답 기반 REST API',
  },
  WebSocket: {
    id: 'WebSocket',
    label: 'WebSocket',
    shortLabel: 'WS',
    stroke: '#0891B2',
    badgeBg: '#ECFEFF',
    badgeText: '#0E7490',
    badgeBorder: '#A5F3FC',
    defaultTopic: 'ws://broker/stream/live',
    defaultPayload: '{"fps": 30, "frame_id": 1042}',
    description: '실시간 전이중 소켓 통신',
  },
  'UART/Serial': {
    id: 'UART/Serial',
    label: 'UART/Serial',
    shortLabel: 'UART',
    stroke: '#D97706',
    badgeBg: '#FFFBEB',
    badgeText: '#B45309',
    badgeBorder: '#FDE68A',
    defaultTopic: '/dev/ttyUSB0 @ 115200',
    defaultPayload: '{"cmd": "MOVE", "deg": 90}',
    description: '직렬 비동기 시리얼 버스 (TX/RX)',
  },
  'I2C/SPI': {
    id: 'I2C/SPI',
    label: 'I2C/SPI',
    shortLabel: 'I2C/SPI',
    stroke: '#059669',
    badgeBg: '#ECFDF5',
    badgeText: '#047857',
    badgeBorder: '#A7F3D0',
    defaultTopic: 'I2C 0x68 (SDA/SCL)',
    defaultPayload: '{"raw": [0x1A, 0x4F], "crc": true}',
    description: '근거리 보드·센서 동기식 버스',
  },
  GPIO: {
    id: 'GPIO',
    label: 'GPIO / 점퍼선',
    shortLabel: 'GPIO',
    stroke: '#DC2626',
    badgeBg: '#FEF2F2',
    badgeText: '#B91C1C',
    badgeBorder: '#FECACA',
    defaultTopic: 'D13 / Breadboard Jumper',
    defaultPayload: '{"pin": 13, "level": "HIGH"}',
    description: '디지털 입출력 · 브레드보드 점퍼 배선',
  },
  PWM: {
    id: 'PWM',
    label: 'PWM',
    shortLabel: 'PWM',
    stroke: '#DB2777',
    badgeBg: '#FDF2F8',
    badgeText: '#BE185D',
    badgeBorder: '#FBCFE8',
    defaultTopic: 'PIN 9 (PWM 50Hz)',
    defaultPayload: '{"duty": 75, "angle": 90}',
    description: '서보 각도 · 모터 속도 펄스 제어',
  },
  Analog: {
    id: 'Analog',
    label: 'Analog',
    shortLabel: 'Analog',
    stroke: '#EA580C',
    badgeBg: '#FFF7ED',
    badgeText: '#C2410C',
    badgeBorder: '#FED7AA',
    defaultTopic: 'A0 (10-bit ADC)',
    defaultPayload: '{"adc": 612, "volt": 2.98}',
    description: '아날로그 센서 전압 / ADC 신호선',
  },
  Power: {
    id: 'Power',
    label: '전원 (VCC/GND)',
    shortLabel: 'VCC/GND',
    stroke: '#DC2626',
    badgeBg: '#1E293B',
    badgeText: '#FCA5A5',
    badgeBorder: '#EF4444',
    defaultTopic: '5V VCC / GND Rail',
    defaultPayload: '{"voltage": "5V", "gnd": "common"}',
    description: '전원 공급 라인 (+5V / +12V / GND)',
  },
};

export const PROTOCOL_LIST: ProtocolMeta[] = Object.values(PROTOCOLS);
