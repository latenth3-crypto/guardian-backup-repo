import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { VisionWorkspace } from "@/components/workspaces/vision/VisionWorkspace";
import {
  INITIAL_AUTHORITATIVE_STATE,
  INITIAL_CONTINUOUS_VIDEO_STATE,
  resetContinuousVideoRuntimeForTests,
  useAuroraStore,
} from "@/store/useAuroraStore";

describe("Phase 8C — VisionWorkspace Continuous Stream Tab", () => {
  beforeEach(() => {
    resetContinuousVideoRuntimeForTests();
    useAuroraStore.setState({
      connectionState: "online",
      authoritative: INITIAL_AUTHORITATIVE_STATE,
      continuousVideo: { ...INITIAL_CONTINUOUS_VIDEO_STATE },
    });
  });

  afterEach(() => {
    resetContinuousVideoRuntimeForTests();
    vi.unstubAllGlobals();
  });

  it("wires Continuous stream tab in VisionWorkspace with UNVERIFIED physical drone block, EMULATED controls, and live overlay", async () => {
    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/analysis/jobs/models")) {
        return new Response(
          JSON.stringify({ default_model_id: null, models: [], planned: [] }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/analysis/jobs/limits")) {
        return new Response(
          JSON.stringify({
            image_bytes: 5000000,
            video_bytes: 50000000,
            video_duration_seconds: 60,
            video_samples: 10,
            video_decode_frames: 300,
            video_timeout_seconds: 60,
            reserve_bytes: 1024,
            water_video_samples: 8,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/ledger/settings")) {
        return new Response(
          JSON.stringify({
            default_storage: "session",
            permanent_available: true,
            retention_days: 30,
            session_expiry_seconds: 900,
            memory_events: 1000,
            saved_events_per_session: 10000,
            evidence_enabled: true,
            evidence_max_snapshots: 20,
            evidence_max_bytes: 65536,
            pending: 0,
            lost_events: 0,
            storage_error: null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/ledger/sessions")) {
        return new Response(JSON.stringify({ items: [], next_offset: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/video/continuous?") && init?.method === "POST") {
        return new Response(
          JSON.stringify({ id: "src-8c", session_id: "sess-8c", storage: "session" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/api/video/continuous/src-8c") && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      if (url.endsWith("/api/video/continuous/src-8c")) {
        return new Response(
          JSON.stringify({
            source: "EMULATED",
            source_id: "src-8c",
            status: "running",
            session_id: "sess-8c",
            analysis_enabled: true,
            active: true,
            recording_sha256: "abc",
            transport_drops: 0,
            fps: 2.0,
            inference_fps: 2.0,
            dropped: 0,
            error: null,
            inference_error: null,
            prediction: {
              origin: "REAL MODEL",
              review_status: "UNREVIEWED",
              source: "EMULATED",
              source_id: "src-8c",
              sequence: 1,
              frame_id: "src-8c:1",
              received_utc: "2026-12-20T16:00:00Z",
              media_seconds: 0.5,
              latency_ms: 22,
              result: {
                kind: "urban_detection",
                is_simulated: false,
                model: "YOLOX-Nano",
                model_sha256: "sha",
                execution_provider: "CPUExecutionProvider",
                width: 640,
                height: 360,
                inference_ms: 19,
                detections: [
                  {
                    label: "car",
                    confidence: 0.89,
                    xyxy: [20, 30, 120, 90],
                    track_id: 3,
                  },
                ],
                visible_counts: { car: 1 },
                tracks_started: 1,
                retained_tracks: [],
              },
            },
            models: null,
            frame: {
              sequence: 1,
              received_utc: "2026-12-20T16:00:00Z",
              frame_id: "src-8c:1",
              media_seconds: 0.5,
              age_ms: 10,
              jpeg: "AAAA",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("[]", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    render(<VisionWorkspace />);

    fireEvent.click(screen.getByRole("tab", { name: "Continuous stream" }));
    expect(screen.getByText("Continuous Stream Controls")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Physical Drone/i }));
    expect(screen.getByText("Physical E88 Hardware Unverified")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Start stream" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Emulated Drone/i }));
    expect(screen.getByText("Emulator Fault Parameters")).toBeTruthy();

    const fileInput = screen.getByLabelText("Video File (MP4 / WebM)");
    fireEvent.change(fileInput, {
      target: {
        files: [new File([new Uint8Array([1, 2, 3])], "test.mp4", { type: "video/mp4" })],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start stream" }));

    await waitFor(() => {
      expect(screen.getByText("CONNECTED")).toBeTruthy();
    });

    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    await waitFor(() => {
      expect(screen.getByText("Current Frame Detections (1)")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Stop stream" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm stop" }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(
          ([u, i]) =>
            String(u).endsWith("/api/video/continuous/src-8c") &&
            i?.method === "DELETE"
        )
      ).toBe(true);
    });
  });
});
