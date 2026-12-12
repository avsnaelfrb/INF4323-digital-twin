// Firmware Phase 4: HC-SR04 + TB6612FNG + hall effect kiri/kanan -> MQTT.
// HC-SR04 di D5/D6, hall kanan di RX (GPIO3), kiri di TX (GPIO1). STBY di-hardwire 3V3.

#include <ESP8266WiFi.h>
#include <PubSubClient.h>

#include "config.h"

constexpr char DEVICE_ID[] = "mini-car-01";
constexpr char TELEMETRY_TOPIC[] = "mini-car/telemetry";
constexpr char COMMAND_TOPIC[] = "mini-car/command";

constexpr uint8_t TRIG_PIN = D5;
constexpr uint8_t ECHO_PIN = D6;

constexpr uint8_t AIN1_PIN = D1;  // motor kanan
constexpr uint8_t AIN2_PIN = D2;
constexpr uint8_t PWMA_PIN = D3;
constexpr uint8_t BIN1_PIN = D7;  // motor kiri
constexpr uint8_t BIN2_PIN = D0;
constexpr uint8_t PWMB_PIN = D8;

constexpr uint8_t HALL_RIGHT_PIN = 3;  // RX / GPIO3
constexpr uint8_t HALL_LEFT_PIN = 1;   // TX / GPIO1

constexpr unsigned long READ_INTERVAL_MS = 500;
constexpr unsigned long RPM_INTERVAL_MS = 1000;
constexpr unsigned long WIFI_RETRY_MS = 5000;
constexpr unsigned long MQTT_RETRY_MS = 2000;
constexpr unsigned long DRIVE_TIMEOUT_MS = 8000;
constexpr unsigned long ECHO_TIMEOUT_US = 30000;  // ~4 m bolak-balik
constexpr int MIN_DISTANCE_CM = 2;
constexpr int MAX_DISTANCE_CM = 400;
constexpr int MOTOR_SPEED = 255;  // 0..255 (default analogWriteRange ESP8266)
constexpr uint8_t MAGNETS_PER_REV = 2;  // dua magnet per roda
constexpr unsigned long PULSE_DEBOUNCE_US = 3000;  // RX berbagi jalur chip serial, rawan bounce

enum Drive { STOP, FORWARD, BACKWARD, LEFT, RIGHT };

WiFiClient net;
PubSubClient mqtt(net);

volatile uint32_t leftPulses = 0;
volatile uint32_t rightPulses = 0;

Drive drive = STOP;
unsigned long lastCommandMs = 0;
int lastDistance = -1;
// Diagnostik ECHO: durasi mentah pulseIn (0 = timeout) dan level pin saat dibaca.
unsigned long lastEchoUs = 0;
int leftRpm = 0;
int rightRpm = 0;
// Diagnostik: total pulsa sejak boot, untuk memastikan pin hall benar-benar bergerak.
unsigned long totalLeftPulses = 0;
unsigned long totalRightPulses = 0;

void IRAM_ATTR onLeftPulse() {
  static unsigned long lastUs = 0;
  unsigned long now = micros();
  if (now - lastUs < PULSE_DEBOUNCE_US) return;
  lastUs = now;
  leftPulses++;
}

void IRAM_ATTR onRightPulse() {
  static unsigned long lastUs = 0;
  unsigned long now = micros();
  if (now - lastUs < PULSE_DEBOUNCE_US) return;
  lastUs = now;
  rightPulses++;
}

int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  lastEchoUs = duration;
  // 0 = timeout, di luar jangkauan, atau tidak ada objek.
  if (duration == 0) return -1;

  int cm = static_cast<int>(duration * 0.0343f / 2.0f);
  if (cm < MIN_DISTANCE_CM || cm > MAX_DISTANCE_CM) return -1;
  return cm;
}

const char* driveName(Drive value) {
  switch (value) {
    case FORWARD: return "forward";
    case BACKWARD: return "backward";
    case LEFT: return "left";
    case RIGHT: return "right";
    default: return "stop";
  }
}

const char* driveStatus(Drive value) {
  return value == STOP ? "idle" : "moving";
}

// Polaritas per roda: balik ke true kalau roda itu berputar ke arah sebaliknya.
constexpr bool LEFT_INVERTED = false;
constexpr bool RIGHT_INVERTED = false;

// dir: +1 maju, -1 mundur, 0 diam.
void setWheel(uint8_t in1, uint8_t in2, uint8_t pwmPin, bool inverted, int dir) {
  if (inverted) dir = -dir;
  digitalWrite(in1, dir > 0 ? HIGH : LOW);
  digitalWrite(in2, dir < 0 ? HIGH : LOW);
  analogWrite(pwmPin, dir == 0 ? 0 : MOTOR_SPEED);
}

void applyDrive(Drive value) {
  int left = 0;
  int right = 0;

  switch (value) {
    case FORWARD:
      left = 1;
      right = 1;
      break;
    case BACKWARD:
      left = -1;
      right = -1;
      break;
    case LEFT:  // kiri mundur, kanan maju
      left = -1;
      right = 1;
      break;
    case RIGHT:  // kiri maju, kanan mundur
      left = 1;
      right = -1;
      break;
    case STOP:
      break;
  }

  setWheel(BIN1_PIN, BIN2_PIN, PWMB_PIN, LEFT_INVERTED, left);
  setWheel(AIN1_PIN, AIN2_PIN, PWMA_PIN, RIGHT_INVERTED, right);
}

void handleCommand(char* topic, byte* payload, unsigned int length) {
  String value;
  value.reserve(length);
  for (unsigned int i = 0; i < length; i++) value += static_cast<char>(payload[i]);
  value.trim();

  Drive next = drive;
  if (value == "forward") next = FORWARD;
  else if (value == "backward") next = BACKWARD;
  else if (value == "left") next = LEFT;
  else if (value == "right") next = RIGHT;
  else if (value == "stop") next = STOP;
  else return;

  drive = next;
  lastCommandMs = millis();
  applyDrive(drive);
}

void updateRpm() {
  static unsigned long lastRpmMs = 0;
  unsigned long now = millis();
  unsigned long elapsed = now - lastRpmMs;
  if (elapsed < RPM_INTERVAL_MS) return;

  noInterrupts();
  uint32_t left = leftPulses;
  uint32_t right = rightPulses;
  leftPulses = 0;
  rightPulses = 0;
  interrupts();

  totalLeftPulses += left;
  totalRightPulses += right;

  leftRpm = static_cast<int>((left * 60000UL) / (elapsed * MAGNETS_PER_REV));
  rightRpm = static_cast<int>((right * 60000UL) / (elapsed * MAGNETS_PER_REV));
  lastRpmMs = now;
}

void publishTelemetry() {
  char distanceText[8];
  if (lastDistance < 0) {
    snprintf(distanceText, sizeof(distanceText), "null");
  } else {
    snprintf(distanceText, sizeof(distanceText), "%d", lastDistance);
  }

  int rpm = (leftRpm + rightRpm) / 2;
  char payload[320];
  snprintf(
      payload, sizeof(payload),
      "{\"device_id\":\"%s\",\"distance_cm\":%s,\"rpm\":%d,\"rpm_left\":%d,"
      "\"rpm_right\":%d,\"status\":\"%s\",\"direction\":\"%s\","
      "\"pulse_left\":%lu,\"pulse_right\":%lu,\"hall_left\":%d,\"hall_right\":%d,"
      "\"echo_us\":%lu,\"echo_level\":%d}",
      DEVICE_ID, distanceText, rpm, leftRpm, rightRpm, driveStatus(drive),
      driveName(drive), totalLeftPulses, totalRightPulses,
      digitalRead(HALL_LEFT_PIN), digitalRead(HALL_RIGHT_PIN), lastEchoUs,
      digitalRead(ECHO_PIN));
  mqtt.publish(TELEMETRY_TOPIC, payload);
}

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  pinMode(AIN1_PIN, OUTPUT);
  pinMode(AIN2_PIN, OUTPUT);
  pinMode(PWMA_PIN, OUTPUT);
  pinMode(BIN1_PIN, OUTPUT);
  pinMode(BIN2_PIN, OUTPUT);
  pinMode(PWMB_PIN, OUTPUT);
  applyDrive(STOP);

  pinMode(HALL_LEFT_PIN, INPUT_PULLUP);
  pinMode(HALL_RIGHT_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(HALL_LEFT_PIN), onLeftPulse, FALLING);
  attachInterrupt(digitalPinToInterrupt(HALL_RIGHT_PIN), onRightPulse, FALLING);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  // Jangan Serial.begin(): RX/TX dipakai hall sensor.
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setBufferSize(448);
  mqtt.setCallback(handleCommand);
}

void loop() {
  static unsigned long lastWifiRetry = 0;
  static unsigned long lastMqttRetry = 0;
  static unsigned long lastRead = 0;

  updateRpm();

  if (drive != STOP && millis() - lastCommandMs >= DRIVE_TIMEOUT_MS) {
    drive = STOP;
    applyDrive(STOP);
  }

  if (WiFi.status() != WL_CONNECTED && millis() - lastWifiRetry >= WIFI_RETRY_MS) {
    lastWifiRetry = millis();
    WiFi.reconnect();
  }

  if (WiFi.status() == WL_CONNECTED && !mqtt.connected() &&
      millis() - lastMqttRetry >= MQTT_RETRY_MS) {
    lastMqttRetry = millis();
    if (mqtt.connect(DEVICE_ID)) {
      // Langganan hilang setiap reconnect, jadi daftar ulang di sini.
      mqtt.subscribe(COMMAND_TOPIC);
    }
  }

  mqtt.loop();

  if (millis() - lastRead < READ_INTERVAL_MS) return;
  lastRead = millis();

  lastDistance = readDistanceCm();
  if (mqtt.connected()) publishTelemetry();
}
