// Firmware Phase 4: baca HC-SR04, kirim telemetry ke MQTT.
// TRIG D5 (GPIO14), ECHO D6 (GPIO12) lewat divider 1k/2k.

#include <ESP8266WiFi.h>
#include <PubSubClient.h>

#include "config.h"

constexpr char DEVICE_ID[] = "mini-car-01";
constexpr char TELEMETRY_TOPIC[] = "mini-car/telemetry";

constexpr uint8_t TRIG_PIN = D5;
constexpr uint8_t ECHO_PIN = D6;

constexpr unsigned long READ_INTERVAL_MS = 500;
constexpr unsigned long WIFI_RETRY_MS = 5000;
constexpr unsigned long MQTT_RETRY_MS = 2000;
constexpr unsigned long ECHO_TIMEOUT_US = 30000;  // ~4 m bolak-balik
constexpr int MIN_DISTANCE_CM = 2;
constexpr int MAX_DISTANCE_CM = 400;

WiFiClient net;
PubSubClient mqtt(net);

int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  // 0 = timeout, di luar jangkauan, atau tidak ada objek.
  if (duration == 0) return -1;

  int cm = static_cast<int>(duration * 0.0343f / 2.0f);
  if (cm < MIN_DISTANCE_CM || cm > MAX_DISTANCE_CM) return -1;
  return cm;
}

void publishDistance(int distance) {
  char payload[80];
  if (distance < 0) {
    snprintf(payload, sizeof(payload),
             "{\"device_id\":\"%s\",\"distance_cm\":null}", DEVICE_ID);
  } else {
    snprintf(payload, sizeof(payload),
             "{\"device_id\":\"%s\",\"distance_cm\":%d}", DEVICE_ID, distance);
  }
  mqtt.publish(TELEMETRY_TOPIC, payload);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Menghubungkan WiFi");
  for (int i = 0; i < 30 && WiFi.status() != WL_CONNECTED; i++) {
    delay(500);
    Serial.print('.');
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi ok, IP ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi belum terhubung, lanjut coba di loop");
  }

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  Serial.println("mini-car sensor ready");
}

void loop() {
  static unsigned long lastWifiRetry = 0;
  static unsigned long lastMqttRetry = 0;
  static unsigned long lastRead = 0;

  if (WiFi.status() != WL_CONNECTED && millis() - lastWifiRetry >= WIFI_RETRY_MS) {
    lastWifiRetry = millis();
    Serial.print("WiFi retry, status=");
    Serial.println(WiFi.status());
    WiFi.reconnect();
  }

  if (WiFi.status() == WL_CONNECTED && !mqtt.connected() &&
      millis() - lastMqttRetry >= MQTT_RETRY_MS) {
    lastMqttRetry = millis();
    if (mqtt.connect(DEVICE_ID)) {
      Serial.println("MQTT terhubung");
    } else {
      Serial.print("MQTT gagal, state=");
      Serial.println(mqtt.state());
    }
  }

  mqtt.loop();

  if (millis() - lastRead < READ_INTERVAL_MS) return;
  lastRead = millis();

  int distance = readDistanceCm();
  if (distance < 0) {
    Serial.println("distance_cm=null");
  } else {
    Serial.print("distance_cm=");
    Serial.println(distance);
  }

  if (mqtt.connected()) publishDistance(distance);
}
