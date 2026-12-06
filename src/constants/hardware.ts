import type { BuiltInHardwareType, HardwareCategory } from '../types/architecture';

export interface CategoryStyle {
  id: HardwareCategory;
  name: string;
  accentColor: string;
  headerBg: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  ringColor: string;
}

export const CATEGORY_STYLES: Record<HardwareCategory, CategoryStyle> = {
  board: {
    id: 'board',
    name: '메인 보드 & MCU',
    accentColor: '#0D9488',
    headerBg: 'bg-emerald-50/90',
    borderColor: 'border-emerald-200',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    ringColor: 'ring-emerald-500/35',
  },
  wiring: {
    id: 'wiring',
    name: '브레드보드 & 배선/제어',
    accentColor: '#2563EB',
    headerBg: 'bg-blue-50/85',
    borderColor: 'border-blue-200',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    ringColor: 'ring-blue-500/35',
  },
  sensor: {
    id: 'sensor',
    name: '센서',
    accentColor: '#0284C7',
    headerBg: 'bg-sky-50/90',
    borderColor: 'border-sky-200',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-800',
    ringColor: 'ring-sky-500/35',
  },
  actuator: {
    id: 'actuator',
    name: '액추에이터 & 디스플레이',
    accentColor: '#D97706',
    headerBg: 'bg-amber-50/90',
    borderColor: 'border-amber-200',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    ringColor: 'ring-amber-500/35',
  },
  network: {
    id: 'network',
    name: '통신 & 전원',
    accentColor: '#7C3AED',
    headerBg: 'bg-violet-50/90',
    borderColor: 'border-violet-200',
    badgeBg: 'bg-violet-100',
    badgeText: 'text-violet-800',
    ringColor: 'ring-violet-500/35',
  },
};

export interface HardwareCatalogItem {
  type: BuiltInHardwareType;
  category: HardwareCategory;
  name: string;
  defaultLabel: string;
  subtitle: string;
  shortDesc: string;
  keywords: string[];
}

export const HARDWARE_CATALOG: HardwareCatalogItem[] = [
  // 1. [메인 보드 & MCU]
  {
    type: 'raspberry-pi',
    category: 'board',
    name: 'Raspberry Pi',
    defaultLabel: 'RPi-Main',
    subtitle: 'Linux SBC · 40-Pin GPIO',
    shortDesc: '초록 PCB 메인 제어 보드 / 게이트웨이',
    keywords: ['raspberry', 'pi', 'rpi', '라즈베리파이', '라즈베리', 'sbc', '리눅스'],
  },
  {
    type: 'arduino-uno',
    category: 'board',
    name: 'Arduino Uno',
    defaultLabel: 'Uno-Main',
    subtitle: 'ATmega328P · 5V MCU',
    shortDesc: '청록 보드 · USB-B · 표준 아두이노',
    keywords: ['arduino', 'uno', '아두이노', '우노', 'atmega', 'mcu'],
  },
  {
    type: 'arduino-nano',
    category: 'board',
    name: 'Arduino Nano',
    defaultLabel: 'Nano-Node',
    subtitle: 'Compact ATmega328P',
    shortDesc: '브레드보드 직결 소형 아두이노',
    keywords: ['arduino', 'nano', '아두이노', '나노', '소형', '브레드보드'],
  },
  {
    type: 'arduino-mega',
    category: 'board',
    name: 'Arduino Mega',
    defaultLabel: 'Mega-2560',
    subtitle: 'ATmega2560 · 54 Digital I/O',
    shortDesc: '다채널 확장 핀 대형 아두이노 보드',
    keywords: ['arduino', 'mega', '2560', '아두이노', '메가', '확장'],
  },
  {
    type: 'rpi-pico',
    category: 'board',
    name: 'Raspberry Pi Pico',
    defaultLabel: 'Pico-RP2040',
    subtitle: 'RP2040 · Dual ARM M0+',
    shortDesc: '초소형 초록 RP2040 마이크로컨트롤러',
    keywords: ['pico', 'rp2040', '피코', '라즈베리파이', 'micropython'],
  },
  {
    type: 'esp32-mcu',
    category: 'board',
    name: 'ESP32',
    defaultLabel: 'ESP32-Node',
    subtitle: 'Wi-Fi · BLE · Dual Core',
    shortDesc: '무선 Wi-Fi 안테나 내장 IoT 칩셋',
    keywords: ['esp32', 'esp', 'wifi', 'ble', '와이파이', 'mcu', 'iot'],
  },
  {
    type: 'stm32',
    category: 'board',
    name: 'STM32',
    defaultLabel: 'STM32-F103',
    subtitle: 'ARM Cortex-M · Blue Pill',
    shortDesc: '고속 실시간 제어용 ARM MCU 보드',
    keywords: ['stm32', 'arm', 'cortex', 'bluepill', '블루필', 'mcu'],
  },

  // 2. [브레드보드 & 배선/제어]
  {
    type: 'breadboard',
    category: 'wiring',
    name: '브레드보드',
    defaultLabel: 'Breadboard-1',
    subtitle: '830-Point · 5V/GND Rail',
    shortDesc: '전원 레일 · 16포트 점퍼 배선',
    keywords: ['breadboard', '브레드보드', '빵판', '배선', '점퍼', 'jumper', '회로'],
  },
  {
    type: 'gpio-breakout',
    category: 'wiring',
    name: 'GPIO 확장 보드',
    defaultLabel: 'GPIO-Breakout',
    subtitle: '40-Pin Terminal Shield',
    shortDesc: '나사 터미널 · 리본 케이블 핀 확장 보드',
    keywords: ['gpio', '확장', '쉴드', 'breakout', '터미널', '배선'],
  },
  {
    type: 'motor-driver-l298n',
    category: 'wiring',
    name: 'L298N 모터 드라이버',
    defaultLabel: 'L298N-Driver',
    subtitle: 'Dual H-Bridge · 12V/2A',
    shortDesc: '빨간 PCB · 대형 방열판 듀얼 모터 제어',
    keywords: ['l298n', 'l298', '모터', '드라이버', 'hbridge', 'pwm'],
  },
  {
    type: 'relay-4ch',
    category: 'wiring',
    name: '4채널 릴레이 모듈',
    defaultLabel: 'Relay-4CH',
    subtitle: '5V Optocoupler · AC/DC',
    shortDesc: '고전압 부하 스위칭 4채널 파란 릴레이',
    keywords: ['relay', '릴레이', '4ch', '4채널', '스위치', '제어'],
  },

  // 3. [센서]
  {
    type: 'sensor-camera',
    category: 'sensor',
    name: '카메라 모듈',
    defaultLabel: 'Cam-Vision',
    subtitle: 'CSI / USB Vision',
    shortDesc: '영상 인식 · 실시간 스트리밍 카메라',
    keywords: ['camera', 'cam', '카메라', '비전', '영상', 'csi'],
  },
  {
    type: 'sensor-ultrasonic',
    category: 'sensor',
    name: '초음파 센서 (HC-SR04)',
    defaultLabel: 'HC-SR04',
    subtitle: 'Distance · Trig/Echo',
    shortDesc: '듀얼 트랜스듀서 거리 측정 센서',
    keywords: ['ultrasonic', 'hcsr04', 'hc-sr04', '초음파', '거리', '센서'],
  },
  {
    type: 'sensor-dht',
    category: 'sensor',
    name: '온습도 센서 (DHT22)',
    defaultLabel: 'DHT22-Env',
    subtitle: 'Temp · Humidity',
    shortDesc: '환경 온도·습도 디지털 계측 센서',
    keywords: ['dht', 'dht22', 'dht11', '온도', '습도', '온습도', '센서'],
  },
  {
    type: 'sensor-pir',
    category: 'sensor',
    name: '인체감지 (PIR)',
    defaultLabel: 'PIR-Motion',
    subtitle: 'HC-SR501 · Infrared',
    shortDesc: '프레넬 돔 렌즈 적외선 움직임 감지',
    keywords: ['pir', 'motion', '인체', '인체감지', '모션', '적외선', 'hc-sr501'],
  },
  {
    type: 'sensor-ldr',
    category: 'sensor',
    name: '조도 센서',
    defaultLabel: 'LDR-Light',
    subtitle: 'Photoresistor · Analog',
    shortDesc: '주변 밝기 감지 광센서 (CdS / LDR)',
    keywords: ['ldr', 'cds', 'light', '조도', '빛', '광센서', '아날로그'],
  },
  {
    type: 'sensor-mpu6050',
    category: 'sensor',
    name: '자이로 (MPU6050)',
    defaultLabel: 'MPU6050-IMU',
    subtitle: '6-Axis Gyro · I2C 0x68',
    shortDesc: '3축 자이로 · 가속도 관성 센서',
    keywords: ['mpu6050', 'imu', 'gyro', '자이로', '가속도', '기울기', 'i2c'],
  },
  {
    type: 'sensor-gas-water',
    category: 'sensor',
    name: '가스/수위 센서',
    defaultLabel: 'MQ-Water-Sens',
    subtitle: 'MQ-2 / Water Level · ADC',
    shortDesc: '유해가스·연기·수위 아날로그 감지 모듈',
    keywords: ['gas', 'water', 'mq2', '가스', '수위', '누수', '연기', '센서'],
  },

  // 4. [액추에이터 & 디스플레이]
  {
    type: 'actuator-servo-sg90',
    category: 'actuator',
    name: '서보 모터 (SG90)',
    defaultLabel: 'SG90-Servo',
    subtitle: 'Micro Servo · PWM 180°',
    shortDesc: '파란 몸체 · 하얀 날개 혼 각도 제어 서보',
    keywords: ['servo', 'sg90', '서보', '서보모터', '각도', 'pwm'],
  },
  {
    type: 'actuator-motor',
    category: 'actuator',
    name: 'DC 모터',
    defaultLabel: 'DC-Motor',
    subtitle: 'Geared DC · PWM Drive',
    shortDesc: '연속 회전·바퀴 구동용 기어드 DC 모터',
    keywords: ['dc', 'motor', '모터', '구동', '바퀴', 'pwm'],
  },
  {
    type: 'display-oled',
    category: 'actuator',
    name: 'LCD / OLED 화면',
    defaultLabel: 'OLED-128x64',
    subtitle: 'SSD1306 · I2C Display',
    shortDesc: '상태 수치 · 그래프 디스플레이',
    keywords: ['oled', 'lcd', 'display', '디스플레이', '화면', '모니터', 'ssd1306'],
  },
  {
    type: 'actuator-led',
    category: 'actuator',
    name: 'LED 모듈',
    defaultLabel: 'LED-Status',
    subtitle: 'GPIO Digital / PWM',
    shortDesc: '상태 표시등 · 경고 램프 LED',
    keywords: ['led', '램프', '조명', '불빛', '표시등', 'gpio'],
  },
  {
    type: 'actuator-buzzer',
    category: 'actuator',
    name: '부저 (Buzzer)',
    defaultLabel: 'Piezo-Buzzer',
    subtitle: 'Active/Passive · Tone',
    shortDesc: '경고음·알람 출력 피에조 스피커 모듈',
    keywords: ['buzzer', 'piezo', '부저', '알람', '경고음', '소리', '스피커'],
  },

  // 5. [통신 & 전원]
  {
    type: 'net-mqtt',
    category: 'network',
    name: 'MQTT 브로커',
    defaultLabel: 'MQTT-Broker',
    subtitle: 'Mosquitto · Pub/Sub',
    shortDesc: 'IoT 기기 간 중앙 메시지 중계 허브',
    keywords: ['mqtt', 'broker', 'mosquitto', '브로커', '메시지', '네트워크'],
  },
  {
    type: 'net-server',
    category: 'network',
    name: '서버 / DB',
    defaultLabel: 'API-Server',
    subtitle: 'REST · TimeSeries DB',
    shortDesc: '백엔드 API 서버 및 데이터 저장소',
    keywords: ['server', 'db', 'api', 'database', '서버', '데이터베이스', '클라우드'],
  },
  {
    type: 'net-bluetooth',
    category: 'network',
    name: '블루투스 (HC-06)',
    defaultLabel: 'BT-HC06',
    subtitle: 'SPP · UART 9600bps',
    shortDesc: '무선 시리얼 근거리 통신 블루투스 모듈',
    keywords: ['bluetooth', 'hc06', 'hc-06', 'hc05', '블루투스', '무선', 'uart'],
  },
  {
    type: 'power-battery',
    category: 'network',
    name: '외부 전원 / 배터리',
    defaultLabel: 'Power-12V',
    subtitle: 'LiPo / 5V·12V Supply',
    shortDesc: '외부 어댑터 · 5V/12V 배터리 팩',
    keywords: ['power', 'battery', '전원', '배터리', '어댑터', '5v', '12v', 'lipo'],
  },
  {
    type: 'net-mobile',
    category: 'network',
    name: '모바일 앱',
    defaultLabel: 'Control-App',
    subtitle: 'iOS / Android Client',
    shortDesc: '원격 모니터링 · 제어 스마트폰 클라이언트',
    keywords: ['mobile', 'app', 'phone', '모바일', '앱', '스마트폰'],
  },
];

export const HARDWARE_CATALOG_MAP: Record<BuiltInHardwareType, HardwareCatalogItem> =
  HARDWARE_CATALOG.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<BuiltInHardwareType, HardwareCatalogItem>,
  );

export const PALETTE_SECTIONS: { category: HardwareCategory; title: string }[] = [
  { category: 'board', title: '메인 보드 & MCU' },
  { category: 'wiring', title: '브레드보드 & 배선/제어' },
  { category: 'sensor', title: '센서' },
  { category: 'actuator', title: '액추에이터 & 디스플레이' },
  { category: 'network', title: '통신 & 전원' },
];
