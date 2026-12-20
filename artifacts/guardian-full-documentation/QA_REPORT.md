# GUARDIAN — Functional QA Report

## 1. Environment Summary
- **Frontend:** `http://localhost:3000` (Next.js 15.5.29 production build from `D:\projects\guardian-mainline-20261205\frontend-next`, branch `frontend/veda-integration`, commit `9ccec811dded3b13c67e38243d49d40f3e16d1c9`)
- **Backend:** `http://127.0.0.1:8002` (isolated Studio FastAPI backend at `D:\projects\guardian-backend-studio-ce973bf`, SQLite DB `D:\guardian-integration-data\guardian-studio-integration.db`)
- **Recording:** Continuous uninterrupted Chromium walkthrough at `1440×900` (`5m 09s`, `GUARDIAN_COMPLETE_DOCUMENTARY.mp4`).

---

## 2. Modules Tested & Walkthrough Timestamps
| Timestamp | Section | QA Outcome |
|---|---|---|
| `00:00 – 00:55` | Startup, 3D Swarm Landing, Initialize, ESC & Re-init | **PASS** (`T01`, `T02`) |
| `00:55 – 01:25` | Overview Dashboard & Activity Drawer | **PASS** (`T03`) |
| `01:25 – 01:40` | Command Operational Status | **PASS** (`T04`) |
| `01:40 – 02:12` | Missions CRUD & GIS Extension Tabs | **PASS** (`T05`) |
| `02:12 – 02:41` | Atlas (WGS-84 Map & `[SIM]` Coverage Plan) | **PASS** (`T06`) |
| `02:41 – 02:59` | Drones & Teams (Virtual Fleet & Coordination) | **PASS** (`T07`) |
| `02:59 – 03:20` | Simulation (`[SIM]` Playback & Safety) | **PASS** (`T08`) |
| `03:20 – 03:50` | Vision (Image, Video Jobs, SkyWater Exp) | **PASS** (`T09`) |
| `03:50 – 04:25` | Vision -> Continuous Stream & H6 Ledger | **PASS** (`T10`) |
| `04:25 – 05:09` | Intel Historical Analysis & Audit | **PASS** (`T11`) |

---

## 3. Summary of Test Outcomes
- **Automated Walkthrough QA:** **11 Passed, 0 Failed**
- **Browser Console Errors:** **0**
- **Page / Unhandled Exceptions:** **0**
- **HTTP `>= 400` Responses during walkthrough:** **0**
- **Blocked (Environment-gated, non-bug):**
  - Live ONNX inference (`SqueezeNet`, `YOLOX-Nano`, `SkyWater`) and live video decoding (`av`/`cv2` + staged model weights absent in isolated `.venv314`).
  - Physical E88 camera streaming (`UNVERIFIED` hardware).
  - Local webcam streaming (`GUARDIAN_LOCAL_WEBCAM` not enabled).

---

## 4. Bugs Grouped by Severity
- **Critical (P0):** None observed.
- **High (P1):** None observed.
- **Medium / Low (P2):** None observed during the `1440×900` continuous walkthrough (`BUG_EVIDENCE/` contains 0 failure screenshots because all 11 walkthrough checks passed with 0 console/page/HTTP errors).

---

## 5. Overall Demonstration Readiness
**READY FOR PROTOTYPE DEMONSTRATION** (with honest caveats):
- UI navigation, 3D swarm lifecycle, backend health/overview sync, mission CRUD + GIS extensions, Atlas WGS-84 vs `[SIM]` separation, Fleet/Simulation controls, Vision 4-tab layout, `Physical Drone` `UNVERIFIED` guard, `Emulated Drone` fault parameters, and H6 Ledger integration all operate cleanly without console or HTTP errors.
- Live AI inference and physical E88 streaming require staging ONNX weights/`av`/`cv2` and hardware verification, respectively.
