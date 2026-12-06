import { CATEGORY_STYLES, HARDWARE_CATALOG, HARDWARE_CATALOG_MAP } from '../constants/hardware';
import { PROTOCOL_LIST, PROTOCOLS } from '../constants/protocols';
import type {
  BuiltInHardwareType,
  CodeFile,
  CommDirection,
  CommFlowEdge,
  HardwareCategory,
  HardwareFlowNode,
  HardwareType,
  PortMode,
  ProjectDocument,
  ProtocolType,
} from '../types/architecture';
import { inferCategoryFromName, isMultiPortNodeData } from './customModules';
import { autoLayoutArchitecture } from './autoLayout';
import {
  HARDWARE_PART_I18N,
  PROTOCOL_LABELS,
  UI_TEXT,
  type Language,
} from '../i18n/translations';

export { autoLayoutArchitecture };

export function generateAiAnalysisPrompt(lang: Language = 'ko'): string {
  const hardwareByCategory: Record<HardwareCategory, string[]> = {
    board: [],
    wiring: [],
    sensor: [],
    actuator: [],
    network: [],
  };

  for (const item of HARDWARE_CATALOG) {
    const label = lang === 'en' ? HARDWARE_PART_I18N[item.type].enName : item.name;
    hardwareByCategory[item.category].push(`"${item.type}" (${label})`);
  }

  const protocolGuide = PROTOCOL_LIST.map((p) => {
    const localized = PROTOCOL_LABELS[lang][p.id];
    return `"${p.id}" (${localized.label} — ${localized.description})`;
  }).join(', ');

  if (lang === 'en') {
    return `Analyze all source code in this project folder and output the hardware module connectivity, communication protocols, unidirectional/bidirectional data flows, and key code files for each device strictly in the JSON format below.

[Strict Rules]
1. Output ONLY a single pure JSON code block (\`\`\`json ... \`\`\`) with no extra prose before or after.
2. Prefer the 28 built-in hardwareType values, 9 protocol values, and 2 direction values listed below. For any specialized hardware not in the 28 types (e.g., Jetson Orin, LiDAR, custom PCB), set hardwareType to "custom" (or its model name string) along with a valid category — it will render automatically as a custom module.
3. Match actual MQTT topics, serial ports, I2C addresses, or pin numbers from the code (e.g., "factory/arm/move", "D13", "PIN 9", "I2C 0x68") between edges[].data.topic and codeFiles[].linkedTopics.
4. Include 10-40 line excerpts or key functions of each device's core code files (.py, .ino, .cpp, .js, .ts, etc.) inside nodes[].data.codeFiles.

[Allowed hardwareType (28 Built-in)]
- Main Boards & MCUs (category: "board"): ${hardwareByCategory.board.join(', ')}
- Breadboard & Wiring (category: "wiring"): ${hardwareByCategory.wiring.join(', ')}
- Sensors (category: "sensor"): ${hardwareByCategory.sensor.join(', ')}
- Actuators & Displays (category: "actuator"): ${hardwareByCategory.actuator.join(', ')}
- Comms & Power (category: "network"): ${hardwareByCategory.network.join(', ')}

[Allowed protocol (9 Types)]
${protocolGuide}

[Allowed direction (2 Types)]
- "unidirectional" (One-way A → B)
- "bidirectional" (Two-way A ↔ B)

[Output JSON Schema Example]
\`\`\`json
{
  "version": 1,
  "projectTitle": "Analyzed Hardware Project",
  "nodes": [
    {
      "id": "rpi-main",
      "type": "hardware",
      "position": { "x": 100, "y": 140 },
      "data": {
        "label": "RPi-Main",
        "hardwareType": "raspberry-pi",
        "category": "board",
        "ip": "192.168.10.10",
        "role": "Main controller & MQTT command publisher",
        "codeFiles": [
          {
            "id": "file-main-py",
            "filename": "main.py",
            "linkedTopics": ["factory/arm/move"],
            "content": "import paho.mqtt.client as mqtt\\nclient.publish('factory/arm/move', '90')"
          }
        ]
      }
    },
    {
      "id": "esp32-arm",
      "type": "hardware",
      "position": { "x": 520, "y": 140 },
      "data": {
        "label": "ESP32-Arm",
        "hardwareType": "esp32-mcu",
        "category": "board",
        "ip": "192.168.10.21",
        "role": "MQTT subscriber & servo controller",
        "codeFiles": [
          {
            "id": "file-arm-ino",
            "filename": "arm_ctrl.ino",
            "linkedTopics": ["factory/arm/move", "PIN 9"],
            "content": "// Subscribe factory/arm/move -> servo.write(angle);"
          }
        ]
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "type": "comm",
      "source": "rpi-main",
      "target": "esp32-arm",
      "data": {
        "direction": "bidirectional",
        "protocol": "MQTT",
        "topic": "factory/arm/move",
        "animated": true
      }
    }
  ]
}
\`\`\``;
  }

  return `이 프로젝트 폴더의 모든 코드를 분석해서 하드웨어 모듈 간의 연결성, 통신 프로토콜, 단방향/양방향 흐름, 그리고 각 기기의 핵심 코드 파일들을 아래 JSON 형식으로만 출력해 줘.

[중요 규칙]
1. 설명 문장 없이 순수 JSON 코드블록(\`\`\`json ... \`\`\`) 하나만 출력해 줘.
2. 아래 정의된 hardwareType(28종), protocol(9종), direction(2종) 값을 우선 사용해 줘. 단, 28종에 없는 특수 하드웨어(예: Jetson Orin, LiDAR, 자체 PCB 등)는 hardwareType에 "custom"(또는 해당 모델명 문자열)과 category를 지정하면 자동으로 커스텀 모듈로 렌더링돼.
3. 실제 코드에서 사용된 토픽명, 시리얼 포트, I2C 주소, 핀 번호(예: "factory/arm/move", "D13", "PIN 9", "I2C 0x68")를 edges[].data.topic과 codeFiles[].linkedTopics에 일치시켜 줘.
4. 각 기기의 핵심 코드 파일(.py, .ino, .cpp, .js, .ts 등)은 요약 또는 핵심 함수 위주로 10~40줄 이내로 nodes[].data.codeFiles에 포함해 줘.

[허용된 hardwareType (28종)]
- 메인 보드 & MCU (category: "board"): ${hardwareByCategory.board.join(', ')}
- 브레드보드 & 배선/제어 (category: "wiring"): ${hardwareByCategory.wiring.join(', ')}
- 센서 (category: "sensor"): ${hardwareByCategory.sensor.join(', ')}
- 액추에이터 & 디스플레이 (category: "actuator"): ${hardwareByCategory.actuator.join(', ')}
- 통신 & 전원 (category: "network"): ${hardwareByCategory.network.join(', ')}

[허용된 protocol (9종)]
${protocolGuide}

[허용된 direction (2종)]
- "unidirectional" (단방향 A → B)
- "bidirectional" (양방향 A ↔ B)

[출력 JSON 스키마 예시]
\`\`\`json
{
  "version": 1,
  "projectTitle": "분석된 프로젝트명",
  "nodes": [
    {
      "id": "rpi-main",
      "type": "hardware",
      "position": { "x": 100, "y": 140 },
      "data": {
        "label": "RPi-Main",
        "hardwareType": "raspberry-pi",
        "category": "board",
        "ip": "192.168.10.10",
        "role": "메인 제어 및 MQTT 명령 발행",
        "codeFiles": [
          {
            "id": "file-main-py",
            "filename": "main.py",
            "linkedTopics": ["factory/arm/move"],
            "content": "import paho.mqtt.client as mqtt\\nclient.publish('factory/arm/move', '90')"
          }
        ]
      }
    },
    {
      "id": "esp32-arm",
      "type": "hardware",
      "position": { "x": 520, "y": 140 },
      "data": {
        "label": "ESP32-Arm",
        "hardwareType": "esp32-mcu",
        "category": "board",
        "ip": "192.168.10.21",
        "role": "MQTT 구독 및 서보 제어",
        "codeFiles": [
          {
            "id": "file-arm-ino",
            "filename": "arm_ctrl.ino",
            "linkedTopics": ["factory/arm/move", "PIN 9"],
            "content": "// Subscribe factory/arm/move -> servo.write(angle);"
          }
        ]
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "type": "comm",
      "source": "rpi-main",
      "target": "esp32-arm",
      "data": {
        "direction": "bidirectional",
        "protocol": "MQTT",
        "topic": "factory/arm/move",
        "animated": true
      }
    }
  ]
}
\`\`\``;
}

export const SAMPLE_AI_RESPONSE_TEXT = `프로젝트 코드를 분석한 하드웨어·코드 연결성 아키텍처 결과입니다.

\`\`\`json
{
  "version": 1,
  "projectTitle": "스마트 온실 자동 관수 시스템",
  "nodes": [
    {
      "id": "dht-greenhouse",
      "data": {
        "label": "DHT22-Greenhouse",
        "hardwareType": "sensor-dht",
        "role": "온실 내부 온도·습도 측정"
      }
    },
    {
      "id": "ldr-sunlight",
      "data": {
        "label": "LDR-Sunlight",
        "hardwareType": "sensor-ldr",
        "role": "일조량 아날로그 계측"
      }
    },
    {
      "id": "uno-controller",
      "data": {
        "label": "Uno-Controller",
        "hardwareType": "arduino-uno",
        "ip": "USB / COM3",
        "role": "센서 수집 및 릴레이·OLED 로컬 제어",
        "codeFiles": [
          {
            "id": "uno-main-ino",
            "filename": "greenhouse.ino",
            "linkedTopics": ["D4 (DHT22)", "A0 (LDR)", "greenhouse/telemetry"],
            "content": "#include <DHT.h>\\nconst int PIN_DHT = 4; // D4 (DHT22)\\nconst int PIN_LDR = A0; // A0 (LDR)\\nvoid loop() {\\n  Serial.println(\\"greenhouse/telemetry\\");\\n}"
          }
        ]
      }
    },
    {
      "id": "breadboard-bus",
      "data": {
        "label": "Main-Breadboard",
        "hardwareType": "breadboard",
        "role": "5V 전원 분배 및 센서/액추에이터 점퍼 배선"
      }
    },
    {
      "id": "relay-pump",
      "data": {
        "label": "Relay-WaterPump",
        "hardwareType": "relay-4ch",
        "role": "관수 펌프 및 환기팬 릴레이 스위칭"
      }
    },
    {
      "id": "oled-status",
      "data": {
        "label": "OLED-Monitor",
        "hardwareType": "display-oled",
        "role": "현장 온습도·관수 상태 표시"
      }
    },
    {
      "id": "esp32-gateway",
      "data": {
        "label": "ESP32-Gateway",
        "hardwareType": "esp32-mcu",
        "ip": "192.168.0.52",
        "role": "시리얼 수신 데이터를 MQTT 브로커로 전송",
        "codeFiles": [
          {
            "id": "esp-mqtt-cpp",
            "filename": "gateway.cpp",
            "linkedTopics": ["greenhouse/telemetry"],
            "content": "const char* TOPIC = \\"greenhouse/telemetry\\";\\nvoid forwardToMqtt(String line) {\\n  mqtt.publish(TOPIC, line.c_str());\\n}"
          }
        ]
      }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "dht-greenhouse",
      "target": "breadboard-bus",
      "data": { "direction": "unidirectional", "protocol": "GPIO", "topic": "D4 (DHT22)" }
    },
    {
      "id": "e2",
      "source": "ldr-sunlight",
      "target": "breadboard-bus",
      "data": { "direction": "unidirectional", "protocol": "Analog", "topic": "A0 (LDR)" }
    },
    {
      "id": "e3",
      "source": "breadboard-bus",
      "target": "uno-controller",
      "data": { "direction": "bidirectional", "protocol": "GPIO", "topic": "D4 / A0 / D8" }
    },
    {
      "id": "e4",
      "source": "uno-controller",
      "target": "relay-pump",
      "data": { "direction": "unidirectional", "protocol": "GPIO", "topic": "D8 (Relay IN1)" }
    },
    {
      "id": "e5",
      "source": "uno-controller",
      "target": "oled-status",
      "data": { "direction": "unidirectional", "protocol": "I2C/SPI", "topic": "I2C 0x3C (SDA/SCL)" }
    },
    {
      "id": "e6",
      "source": "uno-controller",
      "target": "esp32-gateway",
      "data": { "direction": "bidirectional", "protocol": "UART/Serial", "topic": "greenhouse/telemetry" }
    }
  ]
}
\`\`\``;

export const SAMPLE_AI_RESPONSE_TEXT_EN = `Here is the analyzed hardware & code connectivity architecture JSON:

\`\`\`json
{
  "version": 1,
  "projectTitle": "Smart Greenhouse Auto-Irrigation System",
  "nodes": [
    {
      "id": "dht-greenhouse",
      "data": {
        "label": "DHT22-Greenhouse",
        "hardwareType": "sensor-dht",
        "role": "Measures indoor greenhouse temperature & humidity"
      }
    },
    {
      "id": "ldr-sunlight",
      "data": {
        "label": "LDR-Sunlight",
        "hardwareType": "sensor-ldr",
        "role": "Analog ambient sunlight sensing"
      }
    },
    {
      "id": "uno-controller",
      "data": {
        "label": "Uno-Controller",
        "hardwareType": "arduino-uno",
        "ip": "USB / COM3",
        "role": "Collects sensor readings and drives relay & OLED locally",
        "codeFiles": [
          {
            "id": "uno-main-ino",
            "filename": "greenhouse.ino",
            "linkedTopics": ["D4 (DHT22)", "A0 (LDR)", "greenhouse/telemetry"],
            "content": "#include <DHT.h>\\nconst int PIN_DHT = 4; // D4 (DHT22)\\nconst int PIN_LDR = A0; // A0 (LDR)\\nvoid loop() {\\n  Serial.println(\\"greenhouse/telemetry\\");\\n}"
          }
        ]
      }
    },
    {
      "id": "breadboard-bus",
      "data": {
        "label": "Main-Breadboard",
        "hardwareType": "breadboard",
        "role": "5V rail distribution & sensor/actuator jumper wiring"
      }
    },
    {
      "id": "relay-pump",
      "data": {
        "label": "Relay-WaterPump",
        "hardwareType": "relay-4ch",
        "role": "Switches irrigation water pump and ventilation fan"
      }
    },
    {
      "id": "oled-status",
      "data": {
        "label": "OLED-Monitor",
        "hardwareType": "display-oled",
        "role": "Displays local temperature, humidity & pump status"
      }
    },
    {
      "id": "esp32-gateway",
      "data": {
        "label": "ESP32-Gateway",
        "hardwareType": "esp32-mcu",
        "ip": "192.168.0.52",
        "role": "Forwards serial telemetry to MQTT broker over Wi-Fi",
        "codeFiles": [
          {
            "id": "esp-mqtt-cpp",
            "filename": "gateway.cpp",
            "linkedTopics": ["greenhouse/telemetry"],
            "content": "const char* TOPIC = \\"greenhouse/telemetry\\";\\nvoid forwardToMqtt(String line) {\\n  mqtt.publish(TOPIC, line.c_str());\\n}"
          }
        ]
      }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "dht-greenhouse",
      "target": "breadboard-bus",
      "data": { "direction": "unidirectional", "protocol": "GPIO", "topic": "D4 (DHT22)" }
    },
    {
      "id": "e2",
      "source": "ldr-sunlight",
      "target": "breadboard-bus",
      "data": { "direction": "unidirectional", "protocol": "Analog", "topic": "A0 (LDR)" }
    },
    {
      "id": "e3",
      "source": "breadboard-bus",
      "target": "uno-controller",
      "data": { "direction": "bidirectional", "protocol": "GPIO", "topic": "D4 / A0 / D8" }
    },
    {
      "id": "e4",
      "source": "uno-controller",
      "target": "relay-pump",
      "data": { "direction": "unidirectional", "protocol": "GPIO", "topic": "D8 (Relay IN1)" }
    },
    {
      "id": "e5",
      "source": "uno-controller",
      "target": "oled-status",
      "data": { "direction": "unidirectional", "protocol": "I2C/SPI", "topic": "I2C 0x3C (SDA/SCL)" }
    },
    {
      "id": "e6",
      "source": "uno-controller",
      "target": "esp32-gateway",
      "data": { "direction": "bidirectional", "protocol": "UART/Serial", "topic": "greenhouse/telemetry" }
    }
  ]
}
\`\`\``;

export function getSampleAiResponse(lang: Language = 'ko'): string {
  return lang === 'en' ? SAMPLE_AI_RESPONSE_TEXT_EN : SAMPLE_AI_RESPONSE_TEXT;
}

const PROTOCOL_ALIASES: Record<string, ProtocolType> = {
  mqtt: 'MQTT',
  http: 'HTTP/REST',
  'http/rest': 'HTTP/REST',
  rest: 'HTTP/REST',
  https: 'HTTP/REST',
  ws: 'WebSocket',
  websocket: 'WebSocket',
  uart: 'UART/Serial',
  serial: 'UART/Serial',
  'uart/serial': 'UART/Serial',
  rs232: 'UART/Serial',
  rs485: 'UART/Serial',
  i2c: 'I2C/SPI',
  spi: 'I2C/SPI',
  'i2c/spi': 'I2C/SPI',
  gpio: 'GPIO',
  'gpio/점퍼선': 'GPIO',
  jumper: 'GPIO',
  digital: 'GPIO',
  pwm: 'PWM',
  analog: 'Analog',
  adc: 'Analog',
  power: 'Power',
  vcc: 'Power',
  gnd: 'Power',
  'vcc/gnd': 'Power',
  '전원': 'Power',
};

function normalizeProtocol(raw: unknown): ProtocolType {
  if (typeof raw !== 'string') return 'GPIO';
  const trimmed = raw.trim();
  if (trimmed in PROTOCOLS) return trimmed as ProtocolType;
  const lowered = trimmed.toLowerCase().replace(/\s+/g, '');
  if (lowered in PROTOCOL_ALIASES) return PROTOCOL_ALIASES[lowered];
  if (lowered.includes('mqtt')) return 'MQTT';
  if (lowered.includes('http') || lowered.includes('rest')) return 'HTTP/REST';
  if (lowered.includes('ws') || lowered.includes('socket')) return 'WebSocket';
  if (lowered.includes('uart') || lowered.includes('serial')) return 'UART/Serial';
  if (lowered.includes('i2c') || lowered.includes('spi')) return 'I2C/SPI';
  if (lowered.includes('pwm')) return 'PWM';
  if (lowered.includes('analog') || lowered.includes('adc')) return 'Analog';
  if (lowered.includes('power') || lowered.includes('vcc') || lowered.includes('gnd') || lowered.includes('전원')) {
    return 'Power';
  }
  return 'GPIO';
}

const VALID_CATEGORIES = new Set<HardwareCategory>([
  'board',
  'wiring',
  'sensor',
  'actuator',
  'network',
]);

function resolveHardwareSpec(
  rawType: unknown,
  rawCategory: unknown,
  rawLabel: string,
): {
  hardwareType: HardwareType;
  category: HardwareCategory;
  subtitle: string;
  defaultLabel: string;
  customTypeTag?: string;
} {
  const typeStr = typeof rawType === 'string' ? rawType.trim() : '';

  // 1. Exact built-in 28 hardware types
  if (typeStr in HARDWARE_CATALOG_MAP) {
    const item = HARDWARE_CATALOG_MAP[typeStr as BuiltInHardwareType];
    return {
      hardwareType: item.type,
      category: item.category,
      subtitle: item.subtitle,
      defaultLabel: item.defaultLabel,
    };
  }

  // 2. Legacy alias
  if (typeStr.toLowerCase() === 'gpio_expander') {
    const item = HARDWARE_CATALOG_MAP['gpio-breakout'];
    return {
      hardwareType: 'gpio-breakout',
      category: item.category,
      subtitle: item.subtitle,
      defaultLabel: item.defaultLabel,
    };
  }

  // 3. Explicit custom or any unknown hardwareType (e.g., 'jetson-orin-nano', 'rplidar-a1') -> Custom Module!
  let category: HardwareCategory;
  if (rawCategory === 'sbc' || rawCategory === 'mcu') {
    category = 'board';
  } else if (typeof rawCategory === 'string' && VALID_CATEGORIES.has(rawCategory as HardwareCategory)) {
    category = rawCategory as HardwareCategory;
  } else {
    category = inferCategoryFromName(`${typeStr} ${rawLabel}`);
  }

  const tag = typeStr && typeStr.toLowerCase() !== 'custom' ? typeStr : undefined;
  const catStyle = CATEGORY_STYLES[category];

  return {
    hardwareType: 'custom',
    category,
    subtitle: tag ? `Custom · ${tag}` : `Custom · ${catStyle.name}`,
    defaultLabel: rawLabel || tag || 'Custom-Module',
    customTypeTag: tag,
  };
}

function normalizeDirection(raw: unknown): CommDirection {
  if (typeof raw !== 'string') return 'unidirectional';
  const lowered = raw.toLowerCase();
  if (lowered.includes('bi') || lowered.includes('양방향') || lowered.includes('↔')) {
    return 'bidirectional';
  }
  return 'unidirectional';
}

/**
 * Extracts clean JSON candidate strings from raw AI chat output (handles ```json fences and prose).
 */
export function extractJsonCandidates(rawText: string): string[] {
  const candidates: string[] = [];
  const trimmed = rawText.trim();
  if (!trimmed) return candidates;

  // 1. Extract all fenced code blocks (preferring ```json blocks first)
  const fenceRegex = /```(?:json|JSON)?\s*\r?\n?([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    const inner = match[1].trim();
    if (inner) candidates.push(inner);
  }

  // 2. Try direct trimmed string
  candidates.push(trimmed);

  // 3. Extract outermost balanced { ... } block
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  return Array.from(new Set(candidates));
}

function hasOverlappingOrMissingPositions(nodes: HardwareFlowNode[], hadMissingPos: boolean): boolean {
  if (hadMissingPos) return true;
  if (nodes.length <= 1) return false;

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const aw = isMultiPortNodeData(a.data) ? 312 : 184;
    const ah = 135;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const bw = isMultiPortNodeData(b.data) ? 312 : 184;
      const bh = 135;
      const overlapX = a.position.x < b.position.x + bw + 30 && a.position.x + aw + 30 > b.position.x;
      const overlapY = a.position.y < b.position.y + bh + 25 && a.position.y + ah + 25 > b.position.y;
      if (overlapX && overlapY) return true;
    }
  }
  return false;
}

export interface AiImportResult {
  ok: true;
  document: ProjectDocument;
  stats: {
    nodeCount: number;
    edgeCount: number;
    codeFileCount: number;
    autoAligned: boolean;
  };
}

export interface AiImportError {
  ok: false;
  error: string;
}

export function parseAiResponseToProject(
  rawText: string,
  forceAutoLayout = true,
  lang: Language = 'ko',
): AiImportResult | AiImportError {
  const errMsg = UI_TEXT[lang].aiModal;
  const candidates = extractJsonCandidates(rawText);
  if (candidates.length === 0) {
    return {
      ok: false,
      error: errMsg.errEmpty,
    };
  }

  let parsedObj: Record<string, unknown> | null = null;
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        if (Array.isArray(obj.nodes)) {
          parsedObj = obj;
          break;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  if (!parsedObj || !Array.isArray(parsedObj.nodes)) {
    return {
      ok: false,
      error: errMsg.errNoJson,
    };
  }

  let hadMissingPosition = false;
  let totalCodeFiles = 0;

  const rawNodes = parsedObj.nodes as Record<string, unknown>[];
  const nodes: HardwareFlowNode[] = [];
  const nodeIdSet = new Set<string>();

  rawNodes.forEach((rawNode, index) => {
    if (!rawNode || typeof rawNode !== 'object') return;
    const rawData =
      rawNode.data && typeof rawNode.data === 'object'
        ? (rawNode.data as Record<string, unknown>)
        : rawNode;

    const id =
      typeof rawNode.id === 'string' && rawNode.id.trim()
        ? rawNode.id.trim()
        : `ai-node-${index + 1}`;
    if (nodeIdSet.has(id)) return;
    nodeIdSet.add(id);

    const rawLabel =
      typeof rawData.label === 'string' && rawData.label.trim()
        ? rawData.label.trim()
        : typeof rawData.name === 'string' && rawData.name.trim()
          ? rawData.name.trim()
          : '';

    const resolved = resolveHardwareSpec(
      rawData.hardwareType ?? rawData.deviceType ?? rawNode.hardwareType,
      rawData.category ?? rawNode.category,
      rawLabel,
    );

    const label = rawLabel || resolved.defaultLabel;
    const customColor =
      typeof rawData.customColor === 'string' && rawData.customColor.trim()
        ? rawData.customColor.trim()
        : resolved.hardwareType === 'custom'
          ? CATEGORY_STYLES[resolved.category].accentColor
          : undefined;
    const customPortMode: PortMode | undefined =
      rawData.customPortMode === 'multiport'
        ? 'multiport'
        : rawData.customPortMode === 'standard'
          ? 'standard'
          : undefined;

    const posObj = rawNode.position as { x?: unknown; y?: unknown } | undefined;
    const hasPos =
      posObj && typeof posObj.x === 'number' && typeof posObj.y === 'number';
    if (!hasPos) hadMissingPosition = true;

    const rawFiles = Array.isArray(rawData.codeFiles)
      ? (rawData.codeFiles as Record<string, unknown>[])
      : [];

    const codeFiles: CodeFile[] = rawFiles
      .filter((f) => f && typeof f === 'object')
      .map((f, fIdx) => ({
        id:
          typeof f.id === 'string' && f.id.trim()
            ? f.id.trim()
            : `${id}-file-${fIdx + 1}`,
        filename:
          typeof f.filename === 'string' && f.filename.trim()
            ? f.filename.trim()
            : typeof f.name === 'string' && f.name.trim()
              ? f.name.trim()
              : `code_${fIdx + 1}.py`,
        content: typeof f.content === 'string' ? f.content : '',
        linkedTopics: Array.isArray(f.linkedTopics)
          ? f.linkedTopics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          : [],
      }));

    totalCodeFiles += codeFiles.length;

    nodes.push({
      id,
      type: 'hardware',
      position: hasPos
        ? { x: posObj!.x as number, y: posObj!.y as number }
        : { x: 0, y: 0 },
      data: {
        label,
        hardwareType: resolved.hardwareType,
        category: resolved.category,
        subtitle:
          typeof rawData.subtitle === 'string' && rawData.subtitle.trim()
            ? rawData.subtitle.trim()
            : resolved.subtitle,
        ip: typeof rawData.ip === 'string' ? rawData.ip.trim() : '',
        role: typeof rawData.role === 'string' ? rawData.role.trim() : '',
        codeFiles,
        customColor,
        customPortMode,
        customTypeTag: resolved.customTypeTag,
      },
    });
  });

  if (nodes.length === 0) {
    return {
      ok: false,
      error: errMsg.errNoNodes,
    };
  }

  const rawEdges = Array.isArray(parsedObj.edges)
    ? (parsedObj.edges as Record<string, unknown>[])
    : [];

  const edges: CommFlowEdge[] = [];
  rawEdges.forEach((rawEdge, index) => {
    if (!rawEdge || typeof rawEdge !== 'object') return;
    const source = typeof rawEdge.source === 'string' ? rawEdge.source.trim() : '';
    const target = typeof rawEdge.target === 'string' ? rawEdge.target.trim() : '';
    if (!source || !target || !nodeIdSet.has(source) || !nodeIdSet.has(target) || source === target) {
      return;
    }

    const rawData =
      rawEdge.data && typeof rawEdge.data === 'object'
        ? (rawEdge.data as Record<string, unknown>)
        : rawEdge;

    const protocol = normalizeProtocol(rawData.protocol ?? rawEdge.protocol);
    const direction = normalizeDirection(rawData.direction ?? rawEdge.direction);
    const topic =
      typeof rawData.topic === 'string'
        ? rawData.topic.trim()
        : typeof rawData.label === 'string'
          ? rawData.label.trim()
          : PROTOCOLS[protocol].defaultTopic;

    const id =
      typeof rawEdge.id === 'string' && rawEdge.id.trim()
        ? rawEdge.id.trim()
        : `ai-edge-${index + 1}`;

    edges.push({
      id,
      type: 'comm',
      source,
      target,
      sourceHandle:
        typeof rawEdge.sourceHandle === 'string' ? rawEdge.sourceHandle : undefined,
      targetHandle:
        typeof rawEdge.targetHandle === 'string' ? rawEdge.targetHandle : undefined,
      data: {
        direction,
        protocol,
        topic,
        animated: typeof rawData.animated === 'boolean' ? rawData.animated : true,
      },
    });
  });

  const shouldAutoLayout =
    forceAutoLayout || hasOverlappingOrMissingPositions(nodes, hadMissingPosition);

  const finalGraph = shouldAutoLayout
    ? autoLayoutArchitecture(nodes, edges)
    : { nodes, edges };

  const projectTitle =
    typeof parsedObj.projectTitle === 'string' && parsedObj.projectTitle.trim()
      ? parsedObj.projectTitle.trim()
      : typeof parsedObj.title === 'string' && parsedObj.title.trim()
        ? parsedObj.title.trim()
        : lang === 'en'
          ? 'AI-Analyzed Hardware Architecture'
          : 'AI 분석 하드웨어 아키텍처';

  return {
    ok: true,
    document: {
      version: 1,
      projectTitle,
      connectivityOnly: false,
      showPowerLines: true,
      nodes: finalGraph.nodes,
      edges: finalGraph.edges,
      updatedAt: new Date().toISOString(),
    },
    stats: {
      nodeCount: finalGraph.nodes.length,
      edgeCount: finalGraph.edges.length,
      codeFileCount: totalCodeFiles,
      autoAligned: shouldAutoLayout,
    },
  };
}
