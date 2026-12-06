import type { Edge, Node } from '@xyflow/react';

export type HardwareCategory = 'board' | 'wiring' | 'sensor' | 'actuator' | 'network';

export type BuiltInHardwareType =
  // [메인 보드 & MCU]
  | 'raspberry-pi'
  | 'arduino-uno'
  | 'arduino-nano'
  | 'arduino-mega'
  | 'rpi-pico'
  | 'esp32-mcu'
  | 'stm32'
  // [브레드보드 & 배선/제어]
  | 'breadboard'
  | 'gpio-breakout'
  | 'motor-driver-l298n'
  | 'relay-4ch'
  // [센서]
  | 'sensor-camera'
  | 'sensor-ultrasonic'
  | 'sensor-dht'
  | 'sensor-pir'
  | 'sensor-ldr'
  | 'sensor-mpu6050'
  | 'sensor-gas-water'
  // [액추에이터 & 디스플레이]
  | 'actuator-servo-sg90'
  | 'actuator-motor'
  | 'display-oled'
  | 'actuator-led'
  | 'actuator-buzzer'
  // [통신 & 전원]
  | 'net-mqtt'
  | 'net-server'
  | 'net-bluetooth'
  | 'power-battery'
  | 'net-mobile';

export type HardwareType = BuiltInHardwareType | 'custom';

export type PortMode = 'standard' | 'multiport';

export interface CustomModuleTemplate {
  id: string;
  name: string;
  category: HardwareCategory;
  accentColor: string;
  portMode: PortMode;
  subtitle?: string;
  createdAt: string;
}

export type ProtocolType =
  | 'MQTT'
  | 'HTTP/REST'
  | 'WebSocket'
  | 'UART/Serial'
  | 'I2C/SPI'
  | 'GPIO'
  | 'PWM'
  | 'Analog'
  | 'Power';

export type CommDirection = 'unidirectional' | 'bidirectional';

export type ViewMode = 'edit' | 'view';

export interface CodeFile {
  id: string;
  filename: string;
  content: string;
  linkedTopics: string[];
}

export interface HardwareNodeData extends Record<string, unknown> {
  label: string;
  hardwareType: HardwareType;
  category: HardwareCategory;
  subtitle?: string;
  ip?: string;
  role?: string;
  codeFiles?: CodeFile[];
  customColor?: string;
  customPortMode?: PortMode;
  customTypeTag?: string;
}

export interface CommEdgeData extends Record<string, unknown> {
  direction: CommDirection;
  protocol: ProtocolType;
  topic: string;
  payload?: string;
  animated: boolean;
}

export type HardwareFlowNode = Node<HardwareNodeData, 'hardware'>;
export type CommFlowEdge = Edge<CommEdgeData, 'comm'>;

export interface ActiveHighlight {
  topic: string;
  edgeIds: string[];
  nodeIds: string[];
  sourceNodeId: string;
}

export interface ProjectDocument {
  version: 1;
  projectTitle: string;
  showPayloadDetails?: boolean;
  connectivityOnly?: boolean;
  showPowerLines?: boolean;
  nodes: HardwareFlowNode[];
  edges: CommFlowEdge[];
  updatedAt: string;
}
