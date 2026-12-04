# AGENTS.md

Digital Twin for an ESP8266 mini car: Vue 3 + Three.js dashboard, FastAPI backend, MQTT link to the device.

## Read first

`PROJECT.md` is the authoritative spec (Indonesian). §13 has binding agent rules. §12 is the target structure. Do not create `firmware/` or `infrastructure/` until a phase actually needs them.

## Current state (check before assuming)

- This is Phase 2 frontend: a dashboard (`src/App.vue`) + 3D scene (`src/three/scene.ts`, rendered by `src/components/TwinScene.vue`), fed by mock simulation (`src/services/mockTelemetry.ts`) through the contract in `src/types/digitalTwin.ts`. Backend/`main.py` still just prints (FastAPI/MQTT deferred until the device exists).
- Backend is not running, so every frontend value comes from the mock source. Do not treat it as device data.
- No CI, no lint/format config, no test runner, no `uv.lock`, no `.venv`.
- Phases are sequential. Implement one phase and meet its acceptance criteria before moving on.

## Commands

Frontend (`frontend/`): `deno task dev`, `deno task build`, `deno task preview` (tasks live in `deno.json`; `package.json` only holds deps/metadata).
`deno task build` is also the only typecheck: `vue-tsc -b && vite build`. There is no `lint` or `test` task — do not invent one; verify by building.

Dependencies are installed and locked by Deno: `node_modules` contains Deno symlinks and `npm install` crashes with `Cannot read properties of null (reading 'matches')`. Use `deno add npm:<pkg>` and `deno add -D npm:<pkg>`; that updates `package.json` and `deno.lock` together (the top-level dependency list stays in `package.json`, not `deno.json`).

Backend (`backend/`): `uv sync` then `uv run python main.py`. Requires Python 3.14 (`pyproject.toml` + `.python-version`).

Deno is the package manager and task runner; it is not the app runtime or build tool — Vite is.

## Toolchain gotchas

- `tsconfig.app.json` sets `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`. Dead code fails the build; no TS enums, parameter properties, or namespaces.
- Vite is v8 with default config only (no proxy, no aliases, no env files yet). If the frontend needs the backend, add a proxy/`VITE_*` var deliberately rather than hardcoding localhost:8000.
- Backend has zero dependencies so far; add them via `uv add` (updates `pyproject.toml` and lockfile together).

## Architecture rules that are easy to violate

- Backend owns the Digital Twin State; frontend only renders what it receives. Never derive sensor state in the frontend. Until the backend exists, the contract lives in `frontend/src/types/digitalTwin.ts` and must be mirrored by backend schemas later.
- Keep three states separate: physical (device-reported), virtual (visualization/simulation), connection (link health). Do not collapse them into one status variable. `DigitalTwinState` nests them as `physical`, `virtual`, `connection`; only `virtual` is derived by the frontend from physical data.
- Connection status needs heartbeat/timeout; stale data must not be shown as current. Sensor values that are missing are not zero.
- Simulation mode and physical mode must share the same state shape, and the active mode must be visible in the UI. Never mix them silently.
- Sensors are not object recognition: ultrasonic = distance estimate ahead, PIR = motion boolean. No coordinates, no object identity, no 3D reconstruction claims. The obstacle marker sits at `-distance_cm * 0.1` on -Z purely as a distance illustration.
- 3D code lives in `frontend/src/three/` and only consumes `DigitalTwinState`; `TwinScene.vue` is the sole bridge to Vue. `scene.ts` owns the RAF loop/renderer and must dispose everything (renderer, controls, geometries, materials) plus its ResizeObserver. Imports of Three.js extras use `three/addons/...`.
- Contract changes must land on both backend schemas and frontend types in the same change.

## Conventions

- Project language is Indonesian for docs/spec, but existing source identifiers are English. Follow surrounding code, keep new identifiers English.
- Avoid premature abstractions and unused folders — §13 explicitly penalizes overengineering.
