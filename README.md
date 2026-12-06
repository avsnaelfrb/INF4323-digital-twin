# Digital Twin Mini Smart Car

Implementasi Digital Twin untuk Mini Smart Car berbasis ESP8266. Spesifikasi lengkap ada di [PROJECT.md](./PROJECT.md).

Status saat ini: **Phase 1 selesai** (fondasi frontend + backend dengan data simulasi). Perangkat fisik, MQTT, dan WebSocket belum ada.

## Menjalankan

Backend (terminal 1):

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

Frontend (terminal 2):

```bash
cd frontend
deno task dev
```

Buka `http://localhost:5173`. Vite mem-proxy `/api` ke `http://127.0.0.1:8000`.

## Endpoint

- `GET /health` → `{"status": "ok"}`
- `GET /api/state` → Digital Twin State saat ini (data simulasi, diperbarui tiap detik)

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
