# GUARDIAN — Test Results Checklist

| ID | Test Case | Status | Observed Result |
|---|---|---|---|
| `T01` | Landing 3D swarm & Initialize Swarm transition | **PASS** | 5-drone formation assembled; `Initialize Swarm` transitioned into active workspace and unmounted WebGL stage. |
| `T02` | ESC return to Overview & re-initialization | **PASS** | Pressing `Escape` restored Overview formation; clicking `Initialize Swarm` re-entered active workspace. |
| `T03` | Overview dashboard & Activity drawer | **PASS** | 5 subsystem cards and expandable Activity drawer rendered cleanly with live backend state. |
| `T04` | Command operational status view | **PASS** | `Command — Operational status` rendered backend status and local event log. |
| `T05` | Missions management & GIS extension tabs | **PASS** | Missions workspace and GIS tabs (`Work Items`, `Presets`, `Suggested Plans`, `Revision History`) verified with safe temporary mission cleanup. |
| `T06` | Atlas WGS-84 geography & `[SIM]` Coverage Plan | **PASS** | OpenStreetMap WGS-84 view and fictional `[SIM]` diagram coverage tab rendered distinctly. |
| `T07` | Drones & Teams virtual fleet & coordination | **PASS** | Virtual UAV registry and coordination panels rendered cleanly. |
| `T08` | Simulation `[SIM]` workspace & safety controls | **PASS** | Simulation playback and safety incident controls rendered with `[SIM]` labels. |
| `T09` | Vision Image, Video Jobs & SkyWater (Exp) tabs | **PASS** | All three existing Vision tabs rendered and switched cleanly. |
| `T10` | Vision Continuous stream tab & source safety | **PASS** | `Physical Drone` marked `UNVERIFIED` with `Start stream` disabled; `Emulated Drone` fault controls and H6 ledger (`Permanent: Available · Retention: 30d`) rendered cleanly. |
| `T11` | Intel historical analysis workspace | **PASS** | Intel workspace and audit history rendered cleanly. |
| `B01` | Live ONNX inference (SqueezeNet / YOLOX / SkyWater) | **BLOCKED** | Isolated backend `.venv314` lacks `onnxruntime`, `av`, `cv2`, and staged model weights. |
| `B02` | Physical E88 drone camera streaming | **BLOCKED** | Physical E88 hardware/transport unverified; intentionally disabled in UI. |
| `B03` | Local webcam capture | **BLOCKED** | `GUARDIAN_LOCAL_WEBCAM=1` not enabled on isolated backend. |
