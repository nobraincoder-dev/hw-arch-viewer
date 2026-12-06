#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const TARGET_EXTENSIONS = new Set(['.py', '.ino', '.cpp', '.c', '.h', '.hpp', '.js', '.ts']);
const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  '.next',
  '.pio',
  '__pycache__',
  '.venv',
  'venv',
  'env',
  'target',
  '.idea',
  '.vscode',
]);

const MAX_FILE_BYTES = 120_000;
const MAX_CODE_SNIPPET_LINES = 60;

const HARDWARE_CATALOG = {
  // board
  'raspberry-pi': { category: 'board', label: 'Raspberry-Pi', subtitle: 'Linux SBC · 40-Pin GPIO' },
  'arduino-uno': { category: 'board', label: 'Arduino-Uno', subtitle: 'ATmega328P · 5V MCU' },
  'arduino-nano': { category: 'board', label: 'Arduino-Nano', subtitle: 'Compact ATmega328P' },
  'arduino-mega': { category: 'board', label: 'Arduino-Mega', subtitle: 'ATmega2560 · 54 Digital I/O' },
  'rpi-pico': { category: 'board', label: 'Pico-RP2040', subtitle: 'RP2040 · Dual ARM M0+' },
  'esp32-mcu': { category: 'board', label: 'ESP32-Node', subtitle: 'Wi-Fi · BLE · Dual Core' },
  stm32: { category: 'board', label: 'STM32-MCU', subtitle: 'ARM Cortex-M · Blue Pill' },
  // wiring
  breadboard: { category: 'wiring', label: 'Breadboard', subtitle: '830-Point · 5V/GND Rail' },
  'gpio-breakout': { category: 'wiring', label: 'GPIO-Breakout', subtitle: '40-Pin Terminal Shield' },
  'motor-driver-l298n': { category: 'wiring', label: 'L298N-Driver', subtitle: 'Dual H-Bridge · 12V/2A' },
  'relay-4ch': { category: 'wiring', label: 'Relay-4CH', subtitle: '5V Optocoupler · AC/DC' },
  // sensor
  'sensor-camera': { category: 'sensor', label: 'Cam-Vision', subtitle: 'CSI / USB Vision' },
  'sensor-ultrasonic': { category: 'sensor', label: 'HC-SR04', subtitle: 'Distance · Trig/Echo' },
  'sensor-dht': { category: 'sensor', label: 'DHT22-Env', subtitle: 'Temp · Humidity' },
  'sensor-pir': { category: 'sensor', label: 'PIR-Motion', subtitle: 'HC-SR501 · Infrared' },
  'sensor-ldr': { category: 'sensor', label: 'LDR-Light', subtitle: 'Photoresistor · Analog' },
  'sensor-mpu6050': { category: 'sensor', label: 'MPU6050-IMU', subtitle: '6-Axis Gyro · I2C 0x68' },
  'sensor-gas-water': { category: 'sensor', label: 'Gas-Water-Sensor', subtitle: 'MQ-2 / Water Level · ADC' },
  // actuator
  'actuator-servo-sg90': { category: 'actuator', label: 'SG90-Servo', subtitle: 'Micro Servo · PWM 180°' },
  'actuator-motor': { category: 'actuator', label: 'DC-Motor', subtitle: 'Geared DC · PWM Drive' },
  'display-oled': { category: 'actuator', label: 'OLED-Display', subtitle: 'SSD1306 · I2C Display' },
  'actuator-led': { category: 'actuator', label: 'LED-Module', subtitle: 'GPIO Digital / PWM' },
  'actuator-buzzer': { category: 'actuator', label: 'Piezo-Buzzer', subtitle: 'Active/Passive · Tone' },
  // network
  'net-mqtt': { category: 'network', label: 'MQTT-Broker', subtitle: 'Mosquitto · Pub/Sub' },
  'net-server': { category: 'network', label: 'API-Server', subtitle: 'REST · TimeSeries DB' },
  'net-bluetooth': { category: 'network', label: 'BT-HC06', subtitle: 'SPP · UART 9600bps' },
  'power-battery': { category: 'network', label: 'Power-Supply', subtitle: 'LiPo / 5V·12V Supply' },
  'net-mobile': { category: 'network', label: 'Mobile-App', subtitle: 'iOS / Android Client' },
};

const PROTOCOLS = [
  'MQTT',
  'HTTP/REST',
  'WebSocket',
  'UART/Serial',
  'I2C/SPI',
  'GPIO',
  'PWM',
  'Analog',
  'Power',
];

async function collectSourceFiles(rootDir, maxFiles) {
  const results = [];
  const treeLines = [];

  async function walk(currentDir, depth = 0) {
    if (results.length >= maxFiles) return;
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of entries) {
      if (results.length >= maxFiles) break;
      if (entry.name.startsWith('.') && entry.name !== '.env.example') continue;

      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        treeLines.push(`${'  '.repeat(depth)}📁 ${entry.name}/`);
        await walk(fullPath, depth + 1);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (!TARGET_EXTENSIONS.has(ext)) continue;

        try {
          const stat = await fs.stat(fullPath);
          if (stat.size > MAX_FILE_BYTES) continue;
          const content = await fs.readFile(fullPath, 'utf8');
          treeLines.push(`${'  '.repeat(depth)}📄 ${entry.name}`);
          results.push({
            filename: entry.name,
            relPath,
            ext,
            content,
          });
        } catch {
          // Skip unreadable files
        }
      }
    }
  }

  await walk(rootDir, 0);
  return { files: results, fileTree: treeLines.join('\n') };
}

function detectPrimaryBoardType(file) {
  const text = `${file.relPath}\n${file.content}`;
  if (/RPi\.GPIO|gpiozero|picamera|smbus2?|pigpio/i.test(text)) return 'raspberry-pi';
  if (/rp2|machine\.Pin|pico/i.test(text)) return 'rpi-pico';
  if (/WiFi\.h|esp_wifi|ESP32|PubSubClient|esp_http|BLEDevice/i.test(text)) return 'esp32-mcu';
  if (/stm32|HAL_GPIO|HAL_UART/i.test(text)) return 'stm32';
  if (/mega2560|Serial2|Serial3/i.test(text)) return 'arduino-mega';
  if (/nano/i.test(file.relPath) && file.ext === '.ino') return 'arduino-nano';
  if (file.ext === '.ino' || /#include\s*<Arduino\.h>|pinMode\s*\(|digitalWrite\s*\(/i.test(text)) {
    return 'arduino-uno';
  }
  if (/express|fastify|flask|fastapi|django|http\.createServer/i.test(text)) return 'net-server';
  if (file.ext === '.py') return 'raspberry-pi';
  if (file.ext === '.cpp' || file.ext === '.c') return 'esp32-mcu';
  return 'net-server';
}

function extractTopicsAndPins(content) {
  const topics = new Set();

  // MQTT publish/subscribe string literals
  const mqttRegex = /(?:publish|subscribe|TOPIC[A-Z0-9_]*)\s*(?:=|\()\s*['"`]([^'"`\n]{2,64})['"`]/gi;
  for (const m of content.matchAll(mqttRegex)) {
    topics.add(m[1].trim());
  }

  // WebSocket / HTTP URLs
  const urlRegex = /['"`]((?:wss?|https?):\/\/[^'"`\s]{3,80})['"`]/gi;
  for (const m of content.matchAll(urlRegex)) {
    topics.add(m[1].trim());
  }

  // Serial devices & baud
  const serialRegex = /['"`](\/dev\/tty[A-Za-z0-9]+|COM\d+)['"`]/g;
  for (const m of content.matchAll(serialRegex)) {
    topics.add(m[1]);
  }

  return Array.from(topics);
}

function detectPeripherals(content) {
  const detected = [];
  const rules = [
    { type: 'net-mqtt', pattern: /paho\.mqtt|PubSubClient|mosquitto|mqtt\.connect|mqttClient/i, protocol: 'MQTT', direction: 'bidirectional', topic: 'iot/device/telemetry' },
    { type: 'sensor-camera', pattern: /cv2\.VideoCapture|picamera|esp_camera|Camera/i, protocol: 'WebSocket', direction: 'unidirectional', topic: 'ws://vision/stream', incoming: true },
    { type: 'sensor-dht', pattern: /DHT\.h|Adafruit_DHT|DHT22|DHT11|dht_sensor/i, protocol: 'GPIO', direction: 'unidirectional', topic: 'DHT Data Pin', incoming: true },
    { type: 'sensor-ultrasonic', pattern: /HC-?SR04|ultrasonic|NewPing|TRIG_PIN|ECHO_PIN/i, protocol: 'GPIO', direction: 'bidirectional', topic: 'Trig / Echo Pin', incoming: true },
    { type: 'sensor-pir', pattern: /PIR|HC-?SR501|motion_pin/i, protocol: 'GPIO', direction: 'unidirectional', topic: 'PIR Digital In', incoming: true },
    { type: 'sensor-ldr', pattern: /LDR|photoresistor|analogRead/i, protocol: 'Analog', direction: 'unidirectional', topic: 'A0 (ADC)', incoming: true },
    { type: 'sensor-mpu6050', pattern: /MPU6050|0x68|Wire\.begin|smbus/i, protocol: 'I2C/SPI', direction: 'bidirectional', topic: 'I2C 0x68 (SDA/SCL)', incoming: true },
    { type: 'sensor-gas-water', pattern: /MQ-?[0-9]|gas_sensor|water_level/i, protocol: 'Analog', direction: 'unidirectional', topic: 'A1 (Gas/Water ADC)', incoming: true },
    { type: 'actuator-servo-sg90', pattern: /Servo\.h|SG90|servo\.write|PWM\(/i, protocol: 'PWM', direction: 'unidirectional', topic: 'PWM Pin (50Hz)' },
    { type: 'motor-driver-l298n', pattern: /L298N|ENA|ENB|IN1.*IN2/is, protocol: 'PWM', direction: 'unidirectional', topic: 'L298N ENA/IN1-IN4' },
    { type: 'relay-4ch', pattern: /RELAY_PIN|relay_ch|relay/i, protocol: 'GPIO', direction: 'unidirectional', topic: 'Relay Control Pin' },
    { type: 'display-oled', pattern: /SSD1306|LiquidCrystal|OLED|0x3C/i, protocol: 'I2C/SPI', direction: 'unidirectional', topic: 'I2C 0x3C (OLED)' },
    { type: 'actuator-led', pattern: /LED_BUILTIN|LED_PIN|led\.on|neopixel/i, protocol: 'GPIO', direction: 'unidirectional', topic: 'LED GPIO Pin' },
    { type: 'actuator-buzzer', pattern: /BUZZER|tone\s*\(|piezo/i, protocol: 'PWM', direction: 'unidirectional', topic: 'Buzzer Tone Pin' },
    { type: 'net-bluetooth', pattern: /HC-?06|HC-?05|SoftwareSerial|BluetoothSerial/i, protocol: 'UART/Serial', direction: 'bidirectional', topic: 'UART 9600bps (BT)' },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(content)) {
      detected.push(rule);
    }
  }
  return detected;
}

function trimSnippet(content) {
  const lines = content.split(/\r?\n/);
  if (lines.length <= MAX_CODE_SNIPPET_LINES) return content;
  return `${lines.slice(0, MAX_CODE_SNIPPET_LINES).join('\n')}\n// ... (${lines.length - MAX_CODE_SNIPPET_LINES} more lines truncated)`;
}

function buildArchitectureDocument(projectPath, files) {
  const projectTitle = `${path.basename(projectPath)} 하드웨어 아키텍처`;

  // Group source files into logical board/controller nodes by top-level folder (or detected board type)
  const boardGroups = new Map();

  for (const file of files) {
    const segments = file.relPath.split('/');
    const topFolder = segments.length > 1 ? segments[0] : 'main';
    const boardType = detectPrimaryBoardType(file);
    const groupKey = `${topFolder}::${boardType}`;

    if (!boardGroups.has(groupKey)) {
      const meta = HARDWARE_CATALOG[boardType];
      const suffix = topFolder !== 'main' ? `-${topFolder}` : '';
      boardGroups.set(groupKey, {
        id: `node-${boardGroups.size + 1}-${boardType}`,
        hardwareType: boardType,
        label: `${meta.label}${suffix}`.slice(0, 24),
        subtitle: meta.subtitle,
        category: meta.category,
        files: [],
        allContent: '',
        topics: new Set(),
      });
    }

    const group = boardGroups.get(groupKey);
    const topics = extractTopicsAndPins(file.content);
    topics.forEach((t) => group.topics.add(t));
    group.allContent += `\n${file.content}`;
    group.files.push({
      id: `file-${group.files.length + 1}-${file.filename.replace(/[^a-zA-Z0-9]/g, '-')}`,
      filename: file.relPath,
      linkedTopics: topics,
      content: trimSnippet(file.content),
    });
  }

  // Fallback node if project has no recognizable source files yet
  if (boardGroups.size === 0) {
    boardGroups.set('default', {
      id: 'node-1-rpi',
      hardwareType: 'raspberry-pi',
      label: 'Main-Controller',
      subtitle: HARDWARE_CATALOG['raspberry-pi'].subtitle,
      category: 'board',
      files: [],
      allContent: '',
      topics: new Set(),
    });
  }

  const nodes = [];
  const edges = [];
  const peripheralNodeByType = new Map();
  const edgeKeys = new Set();

  const boardList = Array.from(boardGroups.values());
  const sensorNodes = [];
  const actuatorNodes = [];
  const networkNodes = [];

  // Register board nodes & detect peripherals attached to each board
  for (const board of boardList) {
    const boardNode = {
      id: board.id,
      type: 'hardware',
      position: { x: 0, y: 0 },
      data: {
        label: board.label,
        hardwareType: board.hardwareType,
        category: board.category,
        subtitle: board.subtitle,
        ip: '',
        role: `${board.files.length}개 소스 파일 기반 자동 감지 모듈`,
        codeFiles: board.files.slice(0, 8),
      },
    };
    nodes.push(boardNode);

    const peripherals = detectPeripherals(board.allContent);
    const extractedTopics = Array.from(board.topics);

    for (const p of peripherals) {
      if (p.type === board.hardwareType) continue;

      let pNode = peripheralNodeByType.get(p.type);
      if (!pNode) {
        const meta = HARDWARE_CATALOG[p.type];
        pNode = {
          id: `node-periph-${p.type}`,
          type: 'hardware',
          position: { x: 0, y: 0 },
          data: {
            label: meta.label,
            hardwareType: p.type,
            category: meta.category,
            subtitle: meta.subtitle,
            ip: '',
            role: `코드 분석을 통해 자동 감지된 ${meta.label}`,
            codeFiles: [],
          },
        };
        peripheralNodeByType.set(p.type, pNode);
        nodes.push(pNode);

        if (meta.category === 'sensor') sensorNodes.push(pNode);
        else if (meta.category === 'network') networkNodes.push(pNode);
        else actuatorNodes.push(pNode);
      }

      const source = p.incoming ? pNode.id : boardNode.id;
      const target = p.incoming ? boardNode.id : pNode.id;
      const key = `${source}->${target}:${p.protocol}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);

      const resolvedTopic =
        p.protocol === 'MQTT' && extractedTopics.length > 0
          ? extractedTopics[0]
          : p.topic;

      edges.push({
        id: `edge-${edges.length + 1}`,
        type: 'comm',
        source,
        target,
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: p.direction,
          protocol: p.protocol,
          topic: resolvedTopic,
          animated: true,
        },
      });
    }
  }

  // Link boards that share the exact same extracted MQTT/URL topic
  for (let i = 0; i < boardList.length; i++) {
    for (let j = i + 1; j < boardList.length; j++) {
      const sharedTopic = Array.from(boardList[i].topics).find((t) =>
        boardList[j].topics.has(t),
      );
      if (!sharedTopic) continue;
      const key = `${boardList[i].id}->${boardList[j].id}:shared`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);

      const proto = sharedTopic.startsWith('ws')
        ? 'WebSocket'
        : sharedTopic.startsWith('http')
          ? 'HTTP/REST'
          : 'MQTT';

      edges.push({
        id: `edge-${edges.length + 1}`,
        type: 'comm',
        source: boardList[i].id,
        target: boardList[j].id,
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'bidirectional',
          protocol: proto,
          topic: sharedTopic,
          animated: true,
        },
      });
    }
  }

  // Clean non-overlapping 4-column layout: [Sensors] -> [Boards] -> [Network/Brokers] -> [Actuators]
  const columns = [
    sensorNodes,
    boardList.map((b) => nodes.find((n) => n.id === b.id)).filter(Boolean),
    networkNodes,
    actuatorNodes,
  ].filter((col) => col.length > 0);

  const rowStride = 225;
  const maxRows = Math.max(...columns.map((c) => c.length), 1);
  const totalHeight = (maxRows - 1) * rowStride;

  columns.forEach((col, colIdx) => {
    const colHeight = (col.length - 1) * rowStride;
    const startY = 100 + Math.round((totalHeight - colHeight) / 2);
    col.forEach((node, rowIdx) => {
      node.position = {
        x: 80 + colIdx * 410,
        y: startY + rowIdx * rowStride,
      };
    });
  });

  return {
    version: 1,
    projectTitle,
    connectivityOnly: false,
    showPowerLines: true,
    nodes,
    edges,
    updatedAt: new Date().toISOString(),
  };
}

const server = new McpServer({
  name: 'hw-arch-viewer-mcp',
  version: '1.0.0',
});

server.tool(
  'scan_hardware_project',
  '로컬 임베디드/IoT 프로젝트 폴더의 파일 트리와 핵심 소스(.py, .ino, .cpp, .js, .ts)를 스캔해 HW-Arch Studio용 .hw-arch.json 파일을 자동 생성합니다.',
  {
    projectPath: z.string().describe('분석할 로컬 프로젝트 폴더의 절대 경로'),
    outputPath: z
      .string()
      .optional()
      .describe('생성할 .hw-arch.json 저장 경로 (생략 시 <projectPath>/.hw-arch.json)'),
    maxFiles: z
      .number()
      .int()
      .min(1)
      .max(200)
      .optional()
      .describe('스캔할 최대 소스 파일 수 (기본값: 60)'),
  },
  async ({ projectPath, outputPath, maxFiles = 60 }) => {
    const resolvedRoot = path.resolve(projectPath);
    const stat = await fs.stat(resolvedRoot).catch(() => null);
    if (!stat || !stat.isDirectory()) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `유효한 폴더 경로가 아닙니다: ${resolvedRoot}`,
          },
        ],
      };
    }

    const { files, fileTree } = await collectSourceFiles(resolvedRoot, maxFiles);
    const doc = buildArchitectureDocument(resolvedRoot, files);
    const targetFile = outputPath
      ? path.resolve(outputPath)
      : path.join(resolvedRoot, '.hw-arch.json');

    await fs.writeFile(targetFile, JSON.stringify(doc, null, 2), 'utf8');

    const summary = [
      `✅ .hw-arch.json 생성 완료: ${targetFile}`,
      `- 스캔된 소스 파일: ${files.length}개`,
      `- 감지된 하드웨어 노드: ${doc.nodes.length}개 (${doc.nodes.map((n) => `${n.data.label}[${n.data.hardwareType}]`).join(', ')})`,
      `- 생성된 통신 연결: ${doc.edges.length}개`,
      '',
      '### 스캔된 파일 트리',
      fileTree || '(대상 소스 파일 없음)',
      '',
      'HW-Arch Studio 웹앱 상단의 [JSON 불러오기] 또는 [AI로 코드 분석] → Step 2에 생성된 JSON을 불러와 즉시 시각화할 수 있습니다.',
    ].join('\n');

    return {
      content: [{ type: 'text', text: summary }],
    };
  },
);

server.tool(
  'get_hw_arch_schema',
  'HW-Arch Studio가 지원하는 정확한 v1 JSON 스키마, 28종 hardwareType, 9종 protocol, direction 규격을 반환합니다.',
  {},
  async () => {
    const schemaInfo = {
      version: 1,
      hardwareTypes: Object.keys(HARDWARE_CATALOG),
      protocols: PROTOCOLS,
      directions: ['unidirectional', 'bidirectional'],
      note: 'AI가 scan_hardware_project 결과를 정교하게 보완해 .hw-arch.json을 덮어쓸 때 이 스키마를 기준으로 작성하세요.',
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(schemaInfo, null, 2),
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[hw-arch-viewer-mcp] Fatal error:', err);
  process.exit(1);
});
