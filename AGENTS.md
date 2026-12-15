# AGENTS.md

Digital Twin for an ESP8266 mini car: Vue 3 + Three.js dashboard, FastAPI backend, MQTT link to the device.

## Read first

`PROJECT.md` is the authoritative spec (Indonesian). §13 has binding agent rules. §12 is the target structure. Do not create `firmware/` or `infrastructure/` until a phase actually needs them.

## Current state (check before assuming)

- This is Phase 1 complete, Phase 2 frontend, and Phase 4 started: a dashboard (`src/App.vue`) + 3D scene (`src/three/scene.ts`, rendered by `src/components/TwinScene.vue`) fed by the FastAPI backend through `src/services/backendTelemetry.ts` (HTTP polling `/api/state`) using the contract in `src/types/digitalTwin.ts`.
- Backend serves generated mock data (`source: "simulation"`) until the first valid message on MQTT topic `mini-car/telemetry`; it then switches to `source: "physical"` for the rest of the process. 5 s without telemetry marks the device `disconnected` and clears sensor values. Firmware is `firmware/mini_car/mini_car.ino` (HC-SR04 only; hall effect, motor control, and WebSocket not implemented).
- No CI, no lint/format config, no test runner.
- Phases are sequential. Implement one phase and meet its acceptance criteria before moving on.

## Commands

Frontend (`frontend/`): `deno task dev`, `deno task build`, `deno task preview` (tasks live in `deno.json`; `package.json` only holds deps/metadata).
`deno task build` is also the only typecheck: `vue-tsc -b && vite build`. There is no `lint` or `test` task — do not invent one; verify by building.

Dependencies are installed and locked by Deno: `node_modules` contains Deno symlinks and `npm install` crashes with `Cannot read properties of null (reading 'matches')`. Use `deno add npm:<pkg>` and `deno add -D npm:<pkg>`; that updates `package.json` and `deno.lock` together (the top-level dependency list stays in `package.json`, not `deno.json`).

Backend (`backend/`): `uv sync` then `uv run uvicorn app.main:app --reload --port 8000`. Entrypoint is `app.main:app`; run it from `backend/`. Requires Python 3.14 (`pyproject.toml` + `.python-version`). Add deps with `uv add` (updates `pyproject.toml` + `uv.lock`). Needs an MQTT broker on `MQTT_HOST`/`MQTT_PORT` (default `127.0.0.1:1883`); backend retries if the broker is down.

Firmware (`firmware/mini_car/`): copy `config.example.h` to `config.h` (gitignored) and fill WiFi + broker host. Then `arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 firmware/mini_car` and `arduino-cli upload -p /dev/ttyUSB0 --fqbn esp8266:esp8266:nodemcuv2 firmware/mini_car`. `PubSubClient` must be installed (`arduino-cli lib install PubSubClient`).

Deno is the package manager and task runner; it is not the app runtime or build tool — Vite is.

## Toolchain gotchas

- `tsconfig.app.json` sets `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`. Dead code fails the build; no TS enums, parameter properties, or namespaces.
- Vite proxies `/api` to `http://127.0.0.1:8000` (`vite.config.ts`); no CORS setup in FastAPI. There are no aliases or env files yet. If you call the backend from the browser, use `/api/...`, not an absolute URL.
- Backend runs on Python 3.14 with FastAPI + uvicorn + aiomqtt (`app/mqtt.py`). Polling is in `src/services/backendTelemetry.ts` and is expected to be replaced by WebSocket in Phase 5.

## Architecture rules that are easy to violate

- Backend owns the Digital Twin State; frontend only renders what it receives. Never derive sensor state in the frontend. The contract lives in `frontend/src/types/digitalTwin.ts` and must be mirrored in `backend/app/schemas.py` in the same change.
- Keep three states separate: physical (device-reported), virtual (visualization/simulation), connection (link health). Do not collapse them into one status variable. `DigitalTwinState` nests them as `physical`, `virtual`, `connection`; only `virtual` is derived by the frontend from physical data.
- Connection status needs heartbeat/timeout; stale data must not be shown as current. Sensor values that are missing are not zero.
- Simulation mode and physical mode must share the same state shape, and the active mode must be visible in the UI. Never mix them silently.
- Sensors are not object recognition: ultrasonic = distance estimate ahead, hall effect = wheel RPM from a wheel magnet. No coordinates, no object identity, no 3D reconstruction claims. The obstacle marker sits at `-distance_cm * 0.1` on -Z purely as a distance illustration.
- 3D code lives in `frontend/src/three/` and only consumes `DigitalTwinState`; `TwinScene.vue` is the sole bridge to Vue. `scene.ts` owns the RAF loop/renderer and must dispose everything (renderer, controls, geometries, materials) plus its ResizeObserver. Imports of Three.js extras use `three/addons/...`.
- Contract changes must land on both backend schemas and frontend types in the same change.

## Conventions

- Project language is Indonesian for docs/spec, but existing source identifiers are English. Follow surrounding code, keep new identifiers English.
- Avoid premature abstractions and unused folders — §13 explicitly penalizes overengineering.
