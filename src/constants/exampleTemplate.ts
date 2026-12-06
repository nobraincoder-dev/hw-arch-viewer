import type { ProjectDocument } from '../types/architecture';
import type { Language } from '../i18n/translations';

export const EXAMPLE_PROJECT_TITLES: Record<Language, string> = {
  ko: '스마트 팩토리 비전·로봇팔 제어 시스템',
  en: 'Smart Factory Vision & Robot Arm Control System',
};

export const EXAMPLE_NODE_ROLES: Record<string, Record<Language, string>> = {
  'ex-cam-vision': {
    ko: '컨베이어 벨트 제품 불량 영상 캡처',
    en: 'Captures conveyor belt product inspection video feed',
  },
  'ex-rpi-main': {
    ko: 'AI 비전 불량 판별 및 로봇팔 MQTT 제어 명령 발행',
    en: 'Runs AI defect detection and publishes MQTT robot-arm commands',
  },
  'ex-mqtt-broker': {
    ko: '현장 제어기·센서 간 중앙 IoT 메시지 브로커',
    en: 'Central IoT Pub/Sub message broker linking controllers & sensors',
  },
  'ex-rpi-sub': {
    ko: '로봇팔 제어 토픽 구독 및 서보 모터 시리얼 구동',
    en: 'Subscribes to arm-move topic and drives servo arm via UART',
  },
  'ex-servo-arm': {
    ko: '불량품 분류용 6축 서보 로봇팔 구동부',
    en: '6-DOF servo robot arm sorting defective parts off the belt',
  },
  'ex-esp32-env': {
    ko: '공정 라인 온습도 계측 및 5초 주기 MQTT 송신',
    en: 'Reads shop-floor temp/humidity and publishes MQTT telemetry every 5s',
  },
  'ex-dht-sensor': {
    ko: '작업장 온·습도 정밀 계측 센서',
    en: 'Ambient temperature & humidity sensor on factory line',
  },
};

export function createExampleProject(lang: Language = 'ko'): ProjectDocument {
  return {
    version: 1,
    projectTitle: EXAMPLE_PROJECT_TITLES[lang],
    showPayloadDetails: false,
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'ex-cam-vision',
        type: 'hardware',
        position: { x: 40, y: 80 },
        data: {
          label: 'Cam-Vision',
          hardwareType: 'sensor-camera',
          category: 'sensor',
          subtitle: 'CSI / USB Vision',
          ip: 'CSI-0 (Local)',
          role: EXAMPLE_NODE_ROLES['ex-cam-vision'][lang],
          codeFiles: [
            {
              id: 'file-cam-capture',
              filename: 'stream_capture.py',
              linkedTopics: ['ws://rpi-main/vision/frame'],
              content: `import cv2, json, websockets

STREAM_URL = "ws://rpi-main/vision/frame"

async def push_frame(ws, frame_id: int):
    payload = {"fps": 30, "frame_id": frame_id, "roi": "belt_01"}
    await ws.send(json.dumps(payload))`,
            },
          ],
        },
      },
      {
        id: 'ex-rpi-main',
        type: 'hardware',
        position: { x: 440, y: 80 },
        data: {
          label: 'RPi-Main',
          hardwareType: 'raspberry-pi',
          category: 'board',
          subtitle: 'Linux SBC · GPIO',
          ip: '192.168.10.10',
          role: EXAMPLE_NODE_ROLES['ex-rpi-main'][lang],
          codeFiles: [
            {
              id: 'file-rpi-main-py',
              filename: 'main.py',
              linkedTopics: ['ws://rpi-main/vision/frame', 'factory/arm/move'],
              content: `from mqtt_handler import publish_arm_command

VISION_STREAM = "ws://rpi-main/vision/frame"
ARM_TOPIC = "factory/arm/move"

def on_frame_analyzed(defect_score: float):
    if defect_score > 0.85:
        publish_arm_command(angle=90, speed=50)`,
            },
            {
              id: 'file-rpi-mqtt-handler',
              filename: 'mqtt_handler.py',
              linkedTopics: ['factory/arm/move', 'factory/env/telemetry'],
              content: `import json
import paho.mqtt.client as mqtt

BROKER_HOST = "192.168.10.2"
TOPIC_ARM_MOVE = "factory/arm/move"
TOPIC_ENV_TELEMETRY = "factory/env/telemetry"

client = mqtt.Client(client_id="rpi-main")
client.connect(BROKER_HOST, 1883)

def publish_arm_command(angle: int, speed: int):
    payload = {"angle": angle, "speed": speed}
    client.publish(TOPIC_ARM_MOVE, json.dumps(payload), qos=1)`,
            },
          ],
        },
      },
      {
        id: 'ex-mqtt-broker',
        type: 'hardware',
        position: { x: 860, y: 210 },
        data: {
          label: 'MQTT-Broker',
          hardwareType: 'net-mqtt',
          category: 'network',
          subtitle: 'Mosquitto · Pub/Sub',
          ip: '192.168.10.2:1883',
          role: EXAMPLE_NODE_ROLES['ex-mqtt-broker'][lang],
          codeFiles: [
            {
              id: 'file-mosquitto-conf',
              filename: 'mosquitto.conf',
              linkedTopics: ['factory/arm/move', 'factory/env/telemetry'],
              content: `listener 1883
allow_anonymous false

# Active Factory Topics
# - factory/arm/move      (RPi-Main -> RPi-Sub)
# - factory/env/telemetry (ESP32-Env -> RPi-Main)`,
            },
          ],
        },
      },
      {
        id: 'ex-rpi-sub',
        type: 'hardware',
        position: { x: 1280, y: 80 },
        data: {
          label: 'RPi-Sub',
          hardwareType: 'raspberry-pi',
          category: 'board',
          subtitle: 'Linux SBC · Arm Ctrl',
          ip: '192.168.10.21',
          role: EXAMPLE_NODE_ROLES['ex-rpi-sub'][lang],
          codeFiles: [
            {
              id: 'file-rpi-sub-motor',
              filename: 'motor_ctrl.py',
              linkedTopics: ['factory/arm/move', '/dev/ttyUSB0 @ 115200'],
              content: `import json, serial
import paho.mqtt.client as mqtt

TOPIC_ARM_MOVE = "factory/arm/move"
SERIAL_PORT = "/dev/ttyUSB0 @ 115200"

ser = serial.Serial("/dev/ttyUSB0", 115200)

def on_message(_client, _userdata, msg):
    if msg.topic == TOPIC_ARM_MOVE:
        cmd = json.loads(msg.payload.decode())
        ser.write(f"MOVE:{cmd['angle']}:{cmd['speed']}\\n".encode())`,
            },
          ],
        },
      },
      {
        id: 'ex-servo-arm',
        type: 'hardware',
        position: { x: 1280, y: 360 },
        data: {
          label: 'Servo-Arm',
          hardwareType: 'actuator-servo-sg90',
          category: 'actuator',
          subtitle: 'UART / Servo Driver',
          ip: 'UART-0',
          role: EXAMPLE_NODE_ROLES['ex-servo-arm'][lang],
          codeFiles: [],
        },
      },
      {
        id: 'ex-esp32-env',
        type: 'hardware',
        position: { x: 440, y: 360 },
        data: {
          label: 'ESP32-Env',
          hardwareType: 'esp32-mcu',
          category: 'board',
          subtitle: 'Wi-Fi · BLE · MCU',
          ip: '192.168.10.45',
          role: EXAMPLE_NODE_ROLES['ex-esp32-env'][lang],
          codeFiles: [
            {
              id: 'file-esp32-sensor',
              filename: 'sensor.cpp',
              linkedTopics: ['factory/env/telemetry', 'I2C 0x76 (SDA/SCL)'],
              content: `#include <PubSubClient.h>

const char* TOPIC_ENV = "factory/env/telemetry";
const char* BUS_ADDR  = "I2C 0x76 (SDA/SCL)";

void publishEnvironment(float temp, float hum) {
  char buf[64];
  snprintf(buf, sizeof(buf), "{\\"temp\\": %.1f, \\"hum\\": %.0f}", temp, hum);
  mqttClient.publish(TOPIC_ENV, buf);
}`,
            },
          ],
        },
      },
      {
        id: 'ex-dht-sensor',
        type: 'hardware',
        position: { x: 40, y: 360 },
        data: {
          label: 'DHT22-Env',
          hardwareType: 'sensor-dht',
          category: 'sensor',
          subtitle: 'Temp · Humidity',
          ip: 'I2C 0x76',
          role: EXAMPLE_NODE_ROLES['ex-dht-sensor'][lang],
          codeFiles: [],
        },
      },
    ],
    edges: [
      {
        id: 'ex-edge-cam-rpi',
        type: 'comm',
        source: 'ex-cam-vision',
        target: 'ex-rpi-main',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'unidirectional',
          protocol: 'WebSocket',
          topic: 'ws://rpi-main/vision/frame',
          payload: '{"fps": 30, "frame_id": 1042}',
          animated: true,
        },
      },
      {
        id: 'ex-edge-rpi-broker',
        type: 'comm',
        source: 'ex-rpi-main',
        target: 'ex-mqtt-broker',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'bidirectional',
          protocol: 'MQTT',
          topic: 'factory/arm/move',
          payload: '{"angle": 90, "speed": 50}',
          animated: true,
        },
      },
      {
        id: 'ex-edge-broker-sub',
        type: 'comm',
        source: 'ex-mqtt-broker',
        target: 'ex-rpi-sub',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'unidirectional',
          protocol: 'MQTT',
          topic: 'factory/arm/move',
          payload: '{"angle": 90, "speed": 50}',
          animated: true,
        },
      },
      {
        id: 'ex-edge-sub-servo',
        type: 'comm',
        source: 'ex-rpi-sub',
        target: 'ex-servo-arm',
        sourceHandle: 'bottom',
        targetHandle: 'top',
        data: {
          direction: 'unidirectional',
          protocol: 'UART/Serial',
          topic: '/dev/ttyUSB0 @ 115200',
          payload: '{"cmd": "MOVE", "angle": 90}',
          animated: true,
        },
      },
      {
        id: 'ex-edge-dht-esp32',
        type: 'comm',
        source: 'ex-dht-sensor',
        target: 'ex-esp32-env',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'bidirectional',
          protocol: 'I2C/SPI',
          topic: 'I2C 0x76 (SDA/SCL)',
          payload: '{"temp": 24.8, "hum": 46}',
          animated: false,
        },
      },
      {
        id: 'ex-edge-esp32-broker',
        type: 'comm',
        source: 'ex-esp32-env',
        target: 'ex-mqtt-broker',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: {
          direction: 'unidirectional',
          protocol: 'MQTT',
          topic: 'factory/env/telemetry',
          payload: '{"temp": 24.8, "hum": 46}',
          animated: true,
        },
      },
    ],
  };
}
