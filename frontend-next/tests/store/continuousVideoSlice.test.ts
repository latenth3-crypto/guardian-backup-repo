import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ContinuousPrediction,
  ContinuousVideoFrame,
  ContinuousVideoSnapshot,
  UrbanResult,
} from "@/lib/api/types";
import {
  canConnectCameraSource,
  getCameraSourceDescriptor,
  sanitizeEmulatorConfig,
} from "@/lib/video/cameraSources";
import {
  INITIAL_CONTINUOUS_VIDEO_STATE,
  matchPredictionToFrame,
  resetContinuousVideoRuntimeForTests,
  useAuroraStore,
} from "@/store/useAuroraStore";

function makeFrame(sequence: number, sourceId = "src-1"): ContinuousVideoFrame {
  return {
    sequence,
    received_utc: "2026-12-18T17:00:00Z",
    frame_id: `${sourceId}:${sequence}`,
    media_seconds: sequence * 0.5,
    age_ms: 12,
    jpeg: "AAAA",
  };
}

function makePrediction(
  sequence: number,
  sourceId = "src-1"
): ContinuousPrediction<UrbanResult> {
  return {
    origin: "REAL MODEL",
    review_status: "UNREVIEWED",
    source: "EMULATED",
    source_id: sourceId,
    sequence,
    frame_id: `${sourceId}:${sequence}`,
    received_utc: "2026-12-18T17:00:00Z",
    media_seconds: sequence * 0.5,
    latency_ms: 28,
    result: {
      kind: "urban_detection",
      is_simulated: false,
      model: "YOLOX-Nano",
      model_sha256: "sha",
      execution_provider: "CPUExecutionProvider",
      width: 640,
      height: 360,
      inference_ms: 25,
      detections: [
        { label: "car", confidence: 0.88, xyxy: [1, 2, 30, 40], track_id: 2 },
      ],
      visible_counts: { car: 1 },
      tracks_started: 1,
      retained_tracks: [],
    },
  };
}

function makeSnapshot(
  overrides: Partial<ContinuousVideoSnapshot> = {}
): ContinuousVideoSnapshot {
  return {
    source: "EMULATED",
    source_id: "src-1",
    status: "running",
    session_id: "sess-1",
    analysis_enabled: true,
    active: true,
    recording_sha256: "hash1",
    transport_drops: 0,
    fps: 2,
    inference_fps: 2,
    dropped: 0,
    error: null,
    inference_error: null,
    prediction: makePrediction(1),
    models: null,
    frame: makeFrame(1),
    ...overrides,
  };
}

describe("continuousVideoSlice & cameraSources", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetContinuousVideoRuntimeForTests();
    useAuroraStore.setState({
      continuousVideo: { ...INITIAL_CONTINUOUS_VIDEO_STATE },
    });
  });

  afterEach(() => {
    resetContinuousVideoRuntimeForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps physical_drone visibly UNVERIFIED and blocks connection attempts", async () => {
    const desc = getCameraSourceDescriptor("physical_drone");
    expect(desc.badge).toBe("UNVERIFIED");
    expect(desc.connectable).toBe(false);
    expect(canConnectCameraSource("physical_drone").allowed).toBe(false);

    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    useAuroraStore.getState().setContinuousSelectedSource("physical_drone");
    const res = await useAuroraStore.getState().startContinuousSession();

    expect(res).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(useAuroraStore.getState().continuousVideo.connectionState).toBe(
      "FAILED"
    );
    expect(useAuroraStore.getState().continuousVideo.sourceError).toContain(
      "unverified"
    );
  });

  it("clamps emulator config and labels emulated sessions clearly", async () => {
    expect(
      sanitizeEmulatorConfig({
        delay_ms: 9999,
        drop_every: -5,
        disconnect_after: 50,
      })
    ).toEqual({
      delay_ms: 2000,
      drop_every: 0,
      disconnect_after: 50,
    });

    const emulated = getCameraSourceDescriptor("emulated");
    expect(emulated.badge).toBe("EMULATED");
    expect(emulated.supportsFaultControls).toBe(true);

    useAuroraStore.getState().setContinuousSelectedSource("emulated");
    useAuroraStore
      .getState()
      .setContinuousEmulatorConfig({ delay_ms: 250, drop_every: 3, disconnect_after: 15 });

    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/video/continuous?")) {
        return new Response(
          JSON.stringify({ id: "src-1", session_id: "sess-1", storage: "session" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify(makeSnapshot()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const started = await useAuroraStore.getState().startContinuousSession({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "video/mp4",
    });

    expect(started?.ok).toBe(true);
    const cv = useAuroraStore.getState().continuousVideo;
    expect(cv.isEmulated).toBe(true);
    expect(cv.connectionState).toBe("CONNECTED");
    expect(cv.activeSourceId).toBe("src-1");
    expect(cv.activeSessionId).toBe("sess-1");

    // Duplicate session start must be blocked while connected.
    const dup = await useAuroraStore.getState().startContinuousSession();
    expect(dup).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("enforces stale frame protection and frame-matched predictions", async () => {
    expect(matchPredictionToFrame(makeFrame(5), makePrediction(4))).toBeNull();
    expect(matchPredictionToFrame(makeFrame(5), makePrediction(5))).not.toBeNull();

    let pollCount = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/video/continuous?")) {
          return new Response(
            JSON.stringify({ id: "src-1", session_id: "sess-1", storage: "session" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        pollCount += 1;
        if (pollCount === 1) {
          // Frame 5 with mismatched prediction from frame 4 -> matchedPrediction must be null
          return new Response(
            JSON.stringify(
              makeSnapshot({
                frame: makeFrame(5),
                prediction: makePrediction(4),
              })
            ),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        // Out-of-order older frame 3 must not overwrite frame 5
        return new Response(
          JSON.stringify(
            makeSnapshot({
              frame: makeFrame(3),
              prediction: makePrediction(3),
            })
          ),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    useAuroraStore.getState().setContinuousSelectedSource("recorded");
    await useAuroraStore.getState().startContinuousSession({
      bytes: new Uint8Array([1, 2]),
      contentType: "video/mp4",
    });

    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    expect(useAuroraStore.getState().continuousVideo.currentFrame?.sequence).toBe(5);
    expect(useAuroraStore.getState().continuousVideo.matchedPrediction).toBeNull();

    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    expect(useAuroraStore.getState().continuousVideo.currentFrame?.sequence).toBe(5);
  });

  it("handles transient failure recovery, terminal failure, and explicit stop cancellation", async () => {
    let pollStep = 0;
    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/video/continuous?")) {
        return new Response(
          JSON.stringify({ id: "src-1", session_id: "sess-1", storage: "session" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      pollStep += 1;
      if (pollStep === 1) {
        return new Response(JSON.stringify({ detail: "Temporary hiccup" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (pollStep === 2) {
        return new Response(
          JSON.stringify(
            makeSnapshot({
              inference_error: "YOLOX frame skipped",
              error: null,
            })
          ),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify(
          makeSnapshot({
            active: false,
            status: "stopped",
          })
        ),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchSpy);

    await useAuroraStore.getState().startContinuousSession({
      bytes: new Uint8Array([1, 2]),
      contentType: "video/mp4",
    });

    // 1st poll fails transiently -> RECONNECTING
    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    expect(useAuroraStore.getState().continuousVideo.connectionState).toBe(
      "RECONNECTING"
    );
    expect(useAuroraStore.getState().continuousVideo.pollFailures).toBe(1);

    // 2nd poll succeeds with inference_error only -> CONNECTED, sourceError null
    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    const afterRecover = useAuroraStore.getState().continuousVideo;
    expect(afterRecover.connectionState).toBe("CONNECTED");
    expect(afterRecover.pollFailures).toBe(0);
    expect(afterRecover.sourceError).toBeNull();
    expect(afterRecover.inferenceError).toBe("YOLOX frame skipped");

    // 3rd poll reports backend stopped -> DISCONNECTED and stops polling
    await useAuroraStore.getState().pollContinuousSnapshotOnce();
    expect(useAuroraStore.getState().continuousVideo.connectionState).toBe(
      "DISCONNECTED"
    );
    expect(useAuroraStore.getState().continuousVideo.isPolling).toBe(false);

    // Explicit stop on an active session calls DELETE
    await useAuroraStore.getState().startContinuousSession({
      bytes: new Uint8Array([1, 2]),
      contentType: "video/mp4",
    });
    await useAuroraStore.getState().stopContinuousSession();
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === "DELETE")
    ).toBe(true);
    expect(useAuroraStore.getState().continuousVideo.activeSourceId).toBeNull();
  });

  it("loads ledger settings, sessions, and deletes saved sessions in store", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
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
        if (url.includes("/ledger/sessions/s1") && init?.method === "DELETE") {
          return new Response(null, { status: 204 });
        }
        if (url.includes("/ledger/sessions")) {
          return new Response(
            JSON.stringify({
              items: [
                {
                  id: "s1",
                  source_id: "src-1",
                  source: "RECORDED",
                  mode: "urban",
                  started_at: "2026-12-18T17:00:00Z",
                  ended_at: "2026-12-18T17:01:00Z",
                  status: "stopped",
                },
              ],
              next_offset: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response("{}", { status: 200 });
      })
    );

    await useAuroraStore.getState().fetchLedgerSettings();
    await useAuroraStore.getState().fetchLedgerSessions();
    expect(useAuroraStore.getState().continuousVideo.ledger.settings?.permanent_available).toBe(true);
    expect(useAuroraStore.getState().continuousVideo.ledger.sessions).toHaveLength(1);

    const deleted = await useAuroraStore.getState().deleteLedgerSession("s1");
    expect(deleted).toBe(true);
    expect(useAuroraStore.getState().continuousVideo.ledger.sessions).toHaveLength(0);
  });
});
