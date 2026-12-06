# Digital Twin Mini Smart Car

Implementasi Digital Twin untuk Mini Smart Car berbasis ESP8266. Spesifikasi lengkap ada di [PROJECT.md](./PROJECT.md).

Status saat ini: **Phase 4 dimulai** — HC-SR04 mengirim telemetry lewat MQTT ke backend. Hall effect dan kontrol motor belum ada; data tetap `null`/idle.

## Menjalankan

Broker MQTT (terminal 1), salah satu:

```bash
mosquitto -c infrastructure/mosquitto/mosquitto.conf   # kalau mosquitto terpasang
uvx amqtt                                              # alternatif tanpa install
```

Backend (terminal 2):

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

Frontend (terminal 3):

```bash
cd frontend
deno task dev
```

Buka `http://localhost:5173`. Vite mem-proxy `/api` ke `http://127.0.0.1:8000`.

Backend subscribe ke `mini-car/telemetry`. Begitu pesan valid pertama masuk, state beralih dari simulasi ke `source: "physical"`; tanpa pesan selama 5 detik, koneksi ditandai `disconnected` dan nilai sensor menjadi `null`.

## Firmware

```bash
cp firmware/mini_car/config.example.h firmware/mini_car/config.h
# isi WIFI_SSID, WIFI_PASSWORD, dan MQTT_HOST (IP laptop)
arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 firmware/mini_car
arduino-cli upload -p /dev/ttyUSB0 --fqbn esp8266:esp8266:nodemcuv2 firmware/mini_car
```

Payload telemetry:

```json
{ "device_id": "mini-car-01", "distance_cm": 84 }
```

`distance_cm` di luar 2–400 cm dikirim sebagai `null`; backend menolak nilai di luar rentang itu.

## Endpoint

- `GET /health` → `{"status": "ok"}`
- `GET /api/state` → Digital Twin State saat ini (simulasi sampai telemetry perangkat masuk)

## Kontrak Digital Twin State

Bentuk JSON sama di backend (`backend/app/schemas.py`) dan frontend (`frontend/src/types/digitalTwin.ts`). Ubah keduanya bersamaan.

```json
{
  "device_id": "mini-car-01",
  "timestamp": "2026-12-05T11:11:53+00:00",
  "source": "simulation",
  "connection": { "status": "connected", "last_seen": "..." },
  "physical": {
    "vehicle": { "status": "moving", "direction": "forward" },
    "sensors": {
      "ultrasonic": { "detected": false, "distance_cm": 96 },
      "hall_effect": { "rpm": 60 }
    }
  },
  "virtual": { "obstacle_visible": false }
}
```

Catatan:
- `physical` = laporan perangkat, `virtual` = status visualisasi, `connection` = kesehatan link. Jangan digabung.
- Nilai sensor `null` berarti belum ada data, bukan `0`/`false`.
- Frontend hanya menampilkan state dari backend; tidak membaca sensor sendiri.

## Pemeriksaan

```bash
cd frontend && deno task build   # typecheck + build
```

Belum ada test runner atau lint.
