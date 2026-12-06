/**
 * 스마트 팩토리 제어 시스템 (Smart Factory Control System)
 * 하드웨어·코드 연결성 아키텍처 뷰어용 샘플 아키텍처 데이터
 *
 * 구성 노드:
 * - 라즈베리파이 2대 (RPi-Main, RPi-Sub)
 * - ESP32 1대 (ESP32-Edge)
 * - 센서 2종 (Pi Camera v3, HC-SR04 초음파 센서)
 * - 액추에이터 1종 (분류 로봇 암 모터)
 * - MQTT 브로커 1대 (Mosquitto MQTT Broker)
 */

export const sampleArchitecture = {
  id: 'smart-factory-control-system',
  projectTitle: '스마트 팩토리 제어 시스템',
  description:
    '초음파 물체 감지와 비전 불량 검사를 결합해 MQTT 브로커를 거쳐 로봇 암 모터를 자동 제어하는 스마트 팩토리 아키텍처 예시',
  version: '1.0.0',
  viewport: {
    x: 40,
    y: 40,
    zoom: 0.78,
  },
  nodes: [
    {
      id: 'sensor-camera',
      type: 'hardwareNode',
      position: { x: 60, y: 80 },
      data: {
        label: 'Pi Camera v3',
        hardwareType: 'camera',
        category: 'sensor',
        model: 'Raspberry Pi Camera Module 3 (12MP)',
        ip: 'CSI-2 / I2C-0',
        role: '컨베이어 위 제품 외관 촬영 및 비전 프레임 공급',
        status: 'online',
        specs: {
          interface: 'MIPI CSI-2 / I2C',
          resolution: '1280x720 @ 30fps',
          voltage: '3.3V',
        },
        codeFiles: [],
      },
    },
    {
      id: 'sensor-ultrasonic',
      type: 'hardwareNode',
      position: { x: 60, y: 420 },
      data: {
        label: 'HC-SR04 초음파 센서',
        hardwareType: 'ultrasonic',
        category: 'sensor',
        model: 'HC-SR04 Ultrasonic Distance Sensor',
        ip: 'GPIO 18 (TRIG) / 19 (ECHO)',
        role: '컨베이어 진입 제품 거리 측정 및 트리거 감지',
        status: 'online',
        specs: {
          interface: 'GPIO Digital Pulse',
          range: '2cm ~ 400cm',
          voltage: '5.0V (Echo 3.3V 분압)',
        },
        codeFiles: [],
      },
    },
    {
      id: 'rpi-main',
      type: 'hardwareNode',
      position: { x: 380, y: 80 },
      data: {
        label: 'RPi-Main',
        hardwareType: 'raspberry-pi',
        category: 'controller',
        model: 'Raspberry Pi 5 (8GB)',
        ip: '192.168.10.10',
        role: '중앙 비전 불량 판별 추론 및 분류 제어 명령 발행',
        status: 'online',
        specs: {
          os: 'Raspberry Pi OS (64-bit)',
          runtime: 'Python 3.11 / OpenCV',
          network: 'Ethernet 1Gbps',
        },
        codeFiles: [
          {
            id: 'rpi-main-main-py',
            filename: 'main.py',
            language: 'python',
            linkedTopics: ['factory/sensor/distance', 'factory/arm/move'],
            code: `import time
from picamera2 import Picamera2
from mqtt_handler import FactoryMqttClient

DEFECT_THRESHOLD = 0.85
TRIGGER_DISTANCE_CM = 20.0

camera = Picamera2()
camera.configure(camera.create_still_configuration(main={"size": (1280, 720)}))
camera.start()

mqtt = FactoryMqttClient(broker_host="192.168.10.5", port=1883)


def inspect_frame(frame) -> tuple[bool, float]:
    """간단한 비전 불량 판별 시뮬레이션 로직"""
    mean_intensity = float(frame.mean())
    confidence = round(min(0.99, abs(mean_intensity - 128.0) / 128.0 + 0.5), 2)
    is_defect = confidence >= DEFECT_THRESHOLD
    return is_defect, confidence


def on_distance_event(payload: dict) -> None:
    distance_cm = payload.get("distance_cm", 999.0)
    if not payload.get("object_detected") or distance_cm > TRIGGER_DISTANCE_CM:
        return

    frame = camera.capture_array()
    is_defect, confidence = inspect_frame(frame)

    if is_defect:
        mqtt.publish_arm_command(
            cmd="SORT_DEFECT",
            angle=90,
            speed=50,
            confidence=confidence,
        )


if __name__ == "__main__":
    mqtt.subscribe("factory/sensor/distance", on_distance_event)
    mqtt.connect_and_loop()
    while True:
        time.sleep(0.1)
`,
          },
          {
            id: 'rpi-main-mqtt-handler-py',
            filename: 'mqtt_handler.py',
            language: 'python',
            linkedTopics: [
              'factory/sensor/distance',
              'factory/arm/move',
              'factory/arm/status',
            ],
            code: `import json
import paho.mqtt.client as mqtt

TOPIC_DISTANCE = "factory/sensor/distance"
TOPIC_ARM_MOVE = "factory/arm/move"
TOPIC_ARM_STATUS = "factory/arm/status"


class FactoryMqttClient:
    def __init__(self, broker_host: str, port: int = 1883):
        self.broker_host = broker_host
        self.port = port
        self.callbacks = {}
        self.client = mqtt.Client(client_id="rpi-main-vision")
        self.client.on_connect = self._on_connect
        self.client.on_message = self._on_message

    def _on_connect(self, client, userdata, flags, rc):
        for topic in self.callbacks:
            client.subscribe(topic, qos=1)
        client.subscribe(TOPIC_ARM_STATUS, qos=1)

    def _on_message(self, client, userdata, msg):
        payload = json.loads(msg.payload.decode("utf-8"))
        if msg.topic in self.callbacks:
            self.callbacks[msg.topic](payload)

    def subscribe(self, topic: str, handler):
        self.callbacks[topic] = handler

    def publish_arm_command(
        self, cmd: str, angle: int, speed: int, confidence: float
    ):
        message = {
            "cmd": cmd,
            "angle": angle,
            "speed": speed,
            "confidence": confidence,
        }
        self.client.publish(TOPIC_ARM_MOVE, json.dumps(message), qos=1)

    def connect_and_loop(self):
        self.client.connect(self.broker_host, self.port, keepalive=60)
        self.client.loop_start()
`,
          },
        ],
      },
    },
    {
      id: 'esp32-sensor',
      type: 'hardwareNode',
      position: { x: 380, y: 420 },
      data: {
        label: 'ESP32-Edge',
        hardwareType: 'esp32',
        category: 'mcu',
        model: 'ESP32-S3-WROOM-1',
        ip: '192.168.10.21',
        role: '초음파 센서 실시간 폴링, 필터링 및 MQTT 이벤트 송신',
        status: 'online',
        specs: {
          firmware: 'Arduino-ESP32 / C++17',
          network: 'Wi-Fi 2.4GHz',
          clock: '240MHz Dual-Core',
        },
        codeFiles: [
          {
            id: 'esp32-sensor-cpp',
            filename: 'sensor.cpp',
            language: 'cpp',
            linkedTopics: ['factory/sensor/distance', 'factory/esp32/config'],
            code: `#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include "wifi_config.hpp"

WiFiClient espClient;
PubSubClient mqttClient(espClient);

float detectThresholdCm = 20.0f;
unsigned long lastPublishMs = 0;

float readUltrasonicCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);

  long durationUs = pulseIn(PIN_ECHO, HIGH, 30000);
  if (durationUs == 0) return 999.0f;
  return (durationUs * 0.0343f) / 2.0f;
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  if (String(topic) != TOPIC_CONFIG) return;

  StaticJsonDocument<128> doc;
  if (deserializeJson(doc, payload, length) == DeserializationError::Ok) {
    if (doc.containsKey("threshold_cm")) {
      detectThresholdCm = doc["threshold_cm"].as<float>();
    }
  }
}

void setup() {
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(250);

  mqttClient.setServer(MQTT_BROKER_HOST, MQTT_BROKER_PORT);
  mqttClient.setCallback(onMqttMessage);
  mqttClient.connect("esp32-edge-sensor");
  mqttClient.subscribe(TOPIC_CONFIG);
}

void loop() {
  mqttClient.loop();
  if (millis() - lastPublishMs < 200) return;
  lastPublishMs = millis();

  float distanceCm = readUltrasonicCm();
  StaticJsonDocument<192> doc;
  doc["device"] = "ESP32-Edge";
  doc["distance_cm"] = roundf(distanceCm * 10.0f) / 10.0f;
  doc["object_detected"] = (distanceCm <= detectThresholdCm);
  doc["ts"] = millis();

  char buffer[192];
  serializeJson(doc, buffer);
  mqttClient.publish(TOPIC_DISTANCE, buffer);
}
`,
          },
          {
            id: 'esp32-wifi-config-hpp',
            filename: 'wifi_config.hpp',
            language: 'cpp',
            linkedTopics: ['factory/sensor/distance', 'factory/esp32/config'],
            code: `#pragma once

constexpr int PIN_TRIG = 18;
constexpr int PIN_ECHO = 19;

constexpr const char* WIFI_SSID = "FACTORY_OT_NET";
constexpr const char* WIFI_PASS = "secure-factory-key";

constexpr const char* MQTT_BROKER_HOST = "192.168.10.5";
constexpr int MQTT_BROKER_PORT = 1883;

constexpr const char* TOPIC_DISTANCE = "factory/sensor/distance";
constexpr const char* TOPIC_CONFIG   = "factory/esp32/config";
`,
          },
        ],
      },
    },
    {
      id: 'mqtt-broker',
      type: 'hardwareNode',
      position: { x: 740, y: 250 },
      data: {
        label: 'Mosquitto MQTT 브로커',
        hardwareType: 'mqtt-broker',
        category: 'network',
        model: 'Eclipse Mosquitto 2.0',
        ip: '192.168.10.5:1883',
        role: '현장 센서·비전 분석·모터 제어 노드 간 Pub/Sub 메시지 라우팅',
        status: 'online',
        specs: {
          protocol: 'MQTT v3.1.1 / v5.0',
          port: '1883 (TCP)',
          qos: 'QoS 0 / 1 지원',
        },
        codeFiles: [
          {
            id: 'mqtt-broker-conf',
            filename: 'mosquitto.conf',
            language: 'ini',
            linkedTopics: [
              'factory/sensor/distance',
              'factory/esp32/config',
              'factory/arm/move',
              'factory/arm/status',
            ],
            code: `# Eclipse Mosquitto Smart Factory Broker Config
listener 1883 0.0.0.0
allow_anonymous false
password_file /mosquitto/config/passwd
acl_file /mosquitto/config/acl.conf

persistence true
persistence_location /mosquitto/data/
log_type error
log_type warning
log_type notice
`,
          },
        ],
      },
    },
    {
      id: 'rpi-sub',
      type: 'hardwareNode',
      position: { x: 1080, y: 250 },
      data: {
        label: 'RPi-Sub',
        hardwareType: 'raspberry-pi',
        category: 'controller',
        model: 'Raspberry Pi 4B (4GB)',
        ip: '192.168.10.11',
        role: 'MQTT 제어 명령 수신, 모터 드라이버 UART 제어 및 상태 피드백 송신',
        status: 'online',
        specs: {
          os: 'Raspberry Pi OS Lite',
          runtime: 'Python 3.11 / pySerial',
          interface: 'UART (/dev/ttyAMA0)',
        },
        codeFiles: [
          {
            id: 'rpi-sub-motor-ctrl-py',
            filename: 'motor_ctrl.py',
            language: 'python',
            linkedTopics: ['factory/arm/move', 'factory/arm/status'],
            code: `import json
import serial
import paho.mqtt.client as mqtt

BROKER_HOST = "192.168.10.5"
TOPIC_ARM_MOVE = "factory/arm/move"
TOPIC_ARM_STATUS = "factory/arm/status"

ser = serial.Serial(port="/dev/ttyAMA0", baudrate=115200, timeout=0.5)


def send_motor_frame(motor_id: int, angle: int, speed: int) -> None:
    pwm_duty = round(2.5 + (angle / 180.0) * 10.0, 2)
    packet = {
        "motor_id": motor_id,
        "angle": angle,
        "speed": speed,
        "pwm_duty": pwm_duty,
    }
    ser.write((json.dumps(packet) + "\\n").encode("utf-8"))


def on_connect(client, userdata, flags, rc):
    client.subscribe(TOPIC_ARM_MOVE, qos=1)


def on_message(client, userdata, msg):
    data = json.loads(msg.payload.decode("utf-8"))
    angle = int(data.get("angle", 0))
    speed = int(data.get("speed", 40))

    send_motor_frame(motor_id=1, angle=angle, speed=speed)

    status_payload = {
        "angle": angle,
        "speed": speed,
        "state": "MOVING",
        "torque_nm": 1.4,
    }
    client.publish(TOPIC_ARM_STATUS, json.dumps(status_payload), qos=1)


if __name__ == "__main__":
    client = mqtt.Client(client_id="rpi-sub-motor")
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(BROKER_HOST, 1883, keepalive=60)
    client.loop_forever()
`,
          },
          {
            id: 'rpi-sub-watchdog-py',
            filename: 'safety_watchdog.py',
            language: 'python',
            linkedTopics: ['factory/arm/status'],
            code: `import time

MAX_TORQUE_NM = 2.5


def check_motor_safety(status: dict) -> bool:
    """과토크 발생 시 안전 정지 필요 여부를 판정"""
    torque = float(status.get("torque_nm", 0.0))
    if torque > MAX_TORQUE_NM:
        print(f"[EMERGENCY] Torque limit exceeded: {torque} Nm at {time.time()}")
        return False
    return True
`,
          },
        ],
      },
    },
    {
      id: 'actuator-motor',
      type: 'hardwareNode',
      position: { x: 1420, y: 250 },
      data: {
        label: '분류 로봇 암 모터',
        hardwareType: 'motor',
        category: 'actuator',
        model: 'NEMA17 Stepper + MG996R Servo Arm',
        ip: 'UART /dev/ttyAMA0 (115200bps)',
        role: '불량 제품 배출용 로봇 암 각도·속도 구동 액추에이터',
        status: 'online',
        specs: {
          interface: 'UART/Serial (115200bps)',
          voltage: '24V DC (모터 드라이버)',
          maxTorque: '2.5 Nm',
        },
        codeFiles: [],
      },
    },
  ],
  edges: [
    {
      id: 'edge-camera-to-rpi-main',
      source: 'sensor-camera',
      target: 'rpi-main',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'unidirectional',
        protocol: 'I2C/SPI',
        topic: 'csi0/frame/rgb888',
        label: '영상 프레임 스트림',
        payload: {
          resolution: '1280x720',
          fps: 30,
          format: 'RGB888',
        },
        payloadJson: '{"resolution": "1280x720", "fps": 30, "format": "RGB888"}',
      },
    },
    {
      id: 'edge-ultrasonic-to-esp32',
      source: 'sensor-ultrasonic',
      target: 'esp32-sensor',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'unidirectional',
        protocol: 'GPIO',
        topic: 'gpio/trig18_echo19',
        label: '초음파 펄스 에코',
        payload: {
          pulse_us: 872,
          distance_cm: 15.0,
        },
        payloadJson: '{"pulse_us": 872, "distance_cm": 15.0}',
      },
    },
    {
      id: 'edge-esp32-mqtt-broker',
      source: 'esp32-sensor',
      target: 'mqtt-broker',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'bidirectional',
        protocol: 'MQTT',
        topic: 'factory/sensor/distance',
        subscribeTopic: 'factory/esp32/config',
        label: '거리 이벤트 발행 / 임계값 수신',
        payload: {
          device: 'ESP32-Edge',
          distance_cm: 14.8,
          object_detected: true,
          ts: 1733320100,
        },
        payloadJson:
          '{"device": "ESP32-Edge", "distance_cm": 14.8, "object_detected": true, "ts": 1733320100}',
      },
    },
    {
      id: 'edge-rpi-main-mqtt-broker',
      source: 'rpi-main',
      target: 'mqtt-broker',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'bidirectional',
        protocol: 'MQTT',
        topic: 'factory/arm/move',
        subscribeTopic: 'factory/sensor/distance',
        label: '불량 분류 명령 발행 / 센서 트리거 구독',
        payload: {
          cmd: 'SORT_DEFECT',
          angle: 90,
          speed: 50,
          confidence: 0.96,
        },
        payloadJson:
          '{"cmd": "SORT_DEFECT", "angle": 90, "speed": 50, "confidence": 0.96}',
      },
    },
    {
      id: 'edge-mqtt-broker-rpi-sub',
      source: 'mqtt-broker',
      target: 'rpi-sub',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'bidirectional',
        protocol: 'MQTT',
        topic: 'factory/arm/move',
        publishTopic: 'factory/arm/status',
        label: '로봇 암 명령 구독 / 구동 상태 발행',
        payload: {
          angle: 90,
          speed: 50,
          state: 'MOVING',
          torque_nm: 1.4,
        },
        payloadJson:
          '{"angle": 90, "speed": 50, "state": "MOVING", "torque_nm": 1.4}',
      },
    },
    {
      id: 'edge-rpi-sub-to-motor',
      source: 'rpi-sub',
      target: 'actuator-motor',
      type: 'customEdge',
      animated: true,
      data: {
        direction: 'unidirectional',
        protocol: 'UART/Serial',
        topic: 'uart/ttyAMA0/motor1',
        label: '모터 각도·PWM 제어 패킷',
        payload: {
          motor_id: 1,
          angle: 90,
          speed: 50,
          pwm_duty: 7.5,
        },
        payloadJson:
          '{"motor_id": 1, "angle": 90, "speed": 50, "pwm_duty": 7.5}',
      },
    },
  ],
};

export default sampleArchitecture;
