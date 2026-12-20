# GUARDIAN — Application Documentation

## 1. Project Overview
**Full Name:** GUARDIAN / AURORA (*AI-Powered Autonomous UAV Mission Planning, Coordination and Geospatial Intelligence Platform*)  
**Purpose:** Emergency assessment, disaster response planning, virtual UAV fleet coordination, geospatial boundary/review-zone management, simulated mission playback, and drone/recorded video AI analysis.  
**Intended Users:** Emergency operations coordinators, mission planners, geospatial analysts, and UAV/vision operators.

---

## 2. Application Architecture
- **Frontend:** Next.js 15.5.29 + React + TypeScript + Tailwind CSS + Zustand (`useAuroraStore`, `gisSlice`, `continuousVideoSlice`) + Three.js (`@react-three/fiber` / `@react-three/drei`) + Leaflet/OpenStreetMap (`AtlasMap`), located at `D:\projects\guardian-mainline-20261205\frontend-next`.
- **Same-Origin Proxy (`next.config.ts`):** Rewrites `/api/:path*` to `${GUARDIAN_API_URL ?? AURORA_API_URL ?? "http://127.0.0.1:8000"}/api/:path*`. During this verification session, `GUARDIAN_API_URL` targeted the isolated Studio backend at `http://127.0.0.1:8002`.
- **Backend:** FastAPI + Python (`src/app.py`) backed by SQLite (`guardian-studio-integration.db`).

---

## 3. Module-by-Module Explanation

### 1. Startup & Landing Experience (`AuroraShell.tsx`, `SwarmRig.tsx`, `AuroraWordmark.tsx`)
- Renders the 3D five-drone formation (`COMMAND`, `FLEET`, `VISION`, `ATLAS`, `INTEL`) behind the monumental `GUARDIAN` wordmark.
- Clicking **Initialize Swarm** runs a departure transition and unmounts the 3D WebGL canvas so the active operational workspace occupies the full viewport.
- Pressing **Escape** smoothly returns to the Overview 3D swarm formation.

### 2. Overview / Dashboard (`OverviewCommandCenter.tsx`)
- Displays 5 live subsystem summary cards (`System / Intel`, `Drones & Teams`, `Missions`, `Vision`, `Atlas`) backed by `/api/health`, `/api/overview`, `/api/analysis/jobs/models`, and `/api/analysis/history`.
- Includes an expandable **Activity** drawer combining backend `recent_activity` and local client connectivity events, plus a collapsible 8-view sidebar (`SidebarNav.tsx`) and persistent `CommandStatusBar`.

### 3. Command (`CommandStatusBar.tsx` -> `CommandStatusPanel`)
- Focused operational status summary showing backend connection state, database readiness, and client/backend event logs without duplicating mission editing controls.

### 4. Missions (`CommandWorkspace.tsx`, `MissionGisExtensionPanel.tsx`)
- Full mission CRUD (`POST /api/missions` with `Idempotency-Key`, `PUT`, `DELETE`), lifecycle transitions, search/filtering, and WGS-84 boundary definition.
- Includes the GIS Extension tabs: **Work Items** (fictional tasks), **Presets**, **Suggested Plans** (proposals + explicit approval), and **Revision History**.

### 5. Atlas (`AtlasWorkspace.tsx`, `AtlasMap.tsx`, `EnvironmentalReviewPanel.tsx`, `CoverageBoardDiagram.tsx`)
- **Real Geography:** Renders authoritative WGS-84 GeoJSON mission `search_area` polygons and persistent **Review Zones** (`/api/missions/{id}/environmental-review-areas`) on OpenStreetMap.
- **Fictional Coverage Plan (`[SIM]`):** Separate tab using non-geographic diagram units (`x ∈ 0..4, y ∈ 0..3`), strictly isolated from real WGS-84 coordinates.

### 6. Drones & Teams (`FleetWorkspace.tsx`, `FleetRegistryPanel.tsx`, `CoordinationPanel.tsx`)
- Virtual UAV registry (`GET/POST/PUT/DELETE /api/fleet/*`), availability tracking, and one-to-one mission-to-UAV coordination (`/api/coordination/*`).
- All drone records and telemetry are virtual backend state, not live physical drone hardware.

### 7. Simulation (`SimulationPanel.tsx`, `SafetyIncidentPanel.tsx`)
- Scripted `[SIM]` playback sessions (`/api/simulation/*`) with participants, playback state transitions, and safety incident walkthroughs. Explicitly labelled `[SIM]` and does not represent real-world flight.

### 8. Vision (`VisionWorkspace.tsx`)
Contains four tabs:
1. **Image classification (`VisionImageTab.tsx`):** SqueezeNet 1.1 classification (`/api/images/classify`, `/api/analysis/jobs/image`) on JPEG/PNG uploads.
2. **Video analysis & jobs (`VisionVideoTab.tsx`):** Asynchronous classification (`/api/analysis/jobs/video`) on recorded MP4/WebM clips with progressive frame summaries.
3. **SkyWater segmentation (Exp) (`SkyWaterViewer.tsx`):** Experimental visible-water masking (`/api/analysis/jobs/water`); explicitly states it does not determine flood extent, depth, or hazard severity.
4. **Continuous stream (`ContinuousVisionTab.tsx`):** Integrates `continuousVideoClient` & `continuousVideoSlice` (`/api/video/continuous*` + `/ledger/*`), supporting `Recorded Video`, `Local Webcam` (requires `GUARDIAN_LOCAL_WEBCAM=1`), `Emulated Drone` (`EMULATED` fault-injection `delay_ms`, `drop_every`, `disconnect_after`), and `Physical Drone` (explicitly `UNVERIFIED` and disabled). Enforces frame-ID/sequence matching for detection overlays.

### 9. Intel (`IntelWorkspace.tsx`)
- Displays archived analysis history (`/api/analysis/history`) with workflow/mission/search filters and detailed audit inspection without modifying historical records.

---

## 4. Cross-Module Connections & Data Boundaries
- **Implemented Connections:** Mission creation (`Missions`) synchronizes mission boundaries and Review Zones (`Atlas`), fleet eligibility (`Drones & Teams`), simulation session creation (`Simulation`), and optional `mission_id` archiving (`Vision` -> `Intel`).
- **Strict Boundaries:** `LIVE`, `HISTORICAL REAL`, `RECORDED VIDEO`, `SIM`, `EXPERIMENTAL`, and `UNVERIFIED` classifications are kept distinct; GIS Work Items and Coverage Plan boards never create simulation participants or physical drone commands.

---

## 5. Known Limitations
1. Physical E88 camera hardware/transport is `UNVERIFIED` and disabled in the UI.
2. Isolated backend `.venv314` lacks `av`, `cv2`, `onnxruntime`, and staged ONNX weights, so live video decoding and ML inference are unavailable in this isolated environment (`0/2` operational models).
3. `GUARDIAN_LOCAL_WEBCAM` is unset (`0`), so live webcam capture returns `503` on the backend.
