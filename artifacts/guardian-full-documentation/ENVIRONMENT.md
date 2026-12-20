# GUARDIAN — Environment Details

- **Authoritative Workspace:** `D:\projects\guardian-mainline-20261205`
- **Git Branch:** `frontend/veda-integration`
- **Git HEAD:** `9ccec811dded3b13c67e38243d49d40f3e16d1c9` (all 37 pre-existing uncommitted paths preserved)
- **Frontend Server:** Next.js 15.5.29 production server at `http://localhost:3000` (built with `GUARDIAN_API_URL=http://127.0.0.1:8002`)
- **Backend Server:** Isolated Studio FastAPI (`D:\projects\guardian-backend-studio-ce973bf`, commit `ce973bf894a831fa4e117665ffde0e7d55ede57b`) at `http://127.0.0.1:8002`
- **Database:** Isolated SQLite at `D:\guardian-integration-data\guardian-studio-integration.db` (`sqlite_ready`)
- **Primary Backend (`127.0.0.1:8000`):** Untouched (not running)
- **QA Automation & Media Tooling (isolated scratch):**
  - Playwright Chromium (`C:\Users\G.VEDAVYAS\.gemini\antigravity\brain\9f415a0c-ec26-48f2-979a-a71cdcf0271b\scratch\qa-playwright`)
  - Narration TTS: Windows `System.Speech.Synthesis`
  - Video/Audio Muxing: `C:\Program Files\Krita (x64)\bin\ffmpeg.exe` (`libopenh264` + `aac`)
- **Environment Limitations:**
  - `av`, `cv2`, `onnxruntime`, and staged ONNX weights are not installed in the isolated backend `.venv314`.
  - Physical E88 camera hardware is not connected or verified.
