import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONTINUOUS_VIDEO_HEADER_NAME,
  CONTINUOUS_VIDEO_HEADER_VALUE,
  continuousVideoClient,
} from "@/lib/api";

function stubFetch(
  handler: (
    url: string,
    init?: RequestInit
  ) => { status?: number; body?: unknown }
) {
  const spy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const { status = 200, body } = handler(String(input), init);
    if (status === 204) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", spy);
  return spy;
}

describe("continuousVideoClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends X-Guardian: continuous-video and preserves binary MIME type on startSession", async () => {
    const spy = stubFetch(() => ({
      status: 200,
      body: { id: "src-1", session_id: "sess-1", storage: "session" },
    }));

    const payload = new Blob([new Uint8Array([1, 2, 3, 4])], {
      type: "video/webm",
    });

    const result = await continuousVideoClient.startSession({
      params: {
        source: "emulated",
        mode: "combined",
        sample_fps: 2,
        urban_fps: 3,
        water_fps: 0.5,
        delay_ms: 150,
        drop_every: 5,
        disconnect_after: 20,
        storage: "session",
        evidence: false,
        analysis_enabled: true,
      },
      bytes: payload,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual({
      id: "src-1",
      session_id: "sess-1",
      storage: "session",
    });

    const [url, init] = spy.mock.calls[0];
    expect(String(url)).toContain("/api/video/continuous?");
    expect(String(url)).toContain("source=emulated");
    expect(String(url)).toContain("mode=combined");
    expect(String(url)).toContain("delay_ms=150");
    expect(String(url)).toContain("drop_every=5");
    expect(String(url)).toContain("disconnect_after=20");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(payload);

    const headers = init?.headers as Headers;
    expect(headers.get(CONTINUOUS_VIDEO_HEADER_NAME)).toBe(
      CONTINUOUS_VIDEO_HEADER_VALUE
    );
    expect(headers.get("Content-Type")).toBe("video/webm");
  });

  it("requests snapshots with Cache-Control: no-store and parses detections/tracks", async () => {
    const spy = stubFetch(() => ({
      body: {
        source: "EMULATED",
        source_id: "src-1",
        status: "running",
        session_id: "sess-1",
        analysis_enabled: true,
        active: true,
        recording_sha256: "abc123",
        transport_drops: 1,
        fps: 2.0,
        inference_fps: 1.5,
        dropped: 0,
        error: null,
        inference_error: null,
        prediction: {
          origin: "REAL MODEL",
          review_status: "UNREVIEWED",
          source: "EMULATED",
          source_id: "src-1",
          sequence: 4,
          frame_id: "src-1:4",
          received_utc: "2026-12-18T17:00:00Z",
          media_seconds: 2.0,
          latency_ms: 42.5,
          result: {
            kind: "urban_detection",
            is_simulated: false,
            model: "YOLOX-Nano",
            model_sha256: "sha",
            execution_provider: "CPUExecutionProvider",
            width: 640,
            height: 360,
            inference_ms: 35.1,
            detections: [
              {
                label: "person",
                confidence: 0.91,
                xyxy: [10, 20, 50, 90],
                track_id: 7,
              },
            ],
            visible_counts: { person: 1 },
            tracks_started: 1,
            retained_tracks: [
              { track_id: 3, label: "car", last_seen_age_seconds: 1.2 },
            ],
          },
        },
        models: null,
        frame: {
          sequence: 4,
          received_utc: "2026-12-18T17:00:00Z",
          frame_id: "src-1:4",
          media_seconds: 2.0,
          age_ms: 15,
          jpeg: "AAAA",
        },
      },
    }));

    const result = await continuousVideoClient.getSnapshot("src-1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.frame?.frame_id).toBe("src-1:4");
    expect(result.data.prediction?.result.kind).toBe("urban_detection");

    const [, init] = spy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(init?.cache).toBe("no-store");
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get(CONTINUOUS_VIDEO_HEADER_NAME)).toBe(
      CONTINUOUS_VIDEO_HEADER_VALUE
    );
  });

  it("handles toggle analysis, stopSession 204, and AbortSignal cancellation", async () => {
    const spy = stubFetch((url, init) => {
      if (init?.method === "DELETE") return { status: 204 };
      if (url.includes("/analysis")) return { body: { analysis_enabled: false } };
      return { body: {} };
    });

    const toggle = await continuousVideoClient.setAnalysisEnabled("src-1", false);
    expect(toggle.ok).toBe(true);
    if (toggle.ok) {
      expect(toggle.data.analysis_enabled).toBe(false);
    }

    const stopped = await continuousVideoClient.stopSession("src-1");
    expect(stopped.ok).toBe(true);
    expect(spy.mock.calls[1][1]?.method).toBe("DELETE");

    const ac = new AbortController();
    ac.abort("cancelled-by-test");
    const aborted = await continuousVideoClient.getSnapshot("src-1", {
      signal: ac.signal,
    });
    expect(aborted.ok).toBe(false);
    if (!aborted.ok) {
      expect(aborted.aborted).toBe(true);
    }
  });

  it("supports all H6 ledger endpoints with X-Guardian header and surfaces backend errors", async () => {
    const spy = stubFetch((url, init) => {
      if (url.endsWith("/ledger/settings")) {
        return {
          body: {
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
          },
        };
      }
      if (url.includes("/ledger/sessions/s1/export")) {
        return {
          status: 409,
          body: { detail: "Stop the saved session and wait for pending writes" },
        };
      }
      if (url.includes("/ledger/sessions/s1/events")) {
        return { body: { items: [{ id: "e1", type: "detections" }], next_offset: null } };
      }
      if (url.includes("/ledger/sessions/s1") && init?.method === "DELETE") {
        return { status: 204 };
      }
      if (url.includes("/ledger/sessions/s1")) {
        return { body: { id: "s1", source_id: "src-1", source: "RECORDED", mode: "urban", started_at: "2026-12-18T17:00:00Z", ended_at: "2026-12-18T17:01:00Z", status: "stopped" } };
      }
      if (url.includes("/ledger/sessions")) {
        return { body: { items: [], next_offset: null } };
      }
      if (url.includes("/ledger/events")) {
        return { body: { items: [], next_offset: null } };
      }
      return { status: 404, body: { detail: "Not found" } };
    });

    const settings = await continuousVideoClient.getLedgerSettings();
    const sessions = await continuousVideoClient.listLedgerSessions({ limit: 10, offset: 0 });
    const events = await continuousVideoClient.listLedgerEvents({ model: "YOLOX-Nano" });
    const detail = await continuousVideoClient.getLedgerSession("s1");
    const sessionEvents = await continuousVideoClient.getLedgerSessionEvents("s1", { limit: 20 });
    const exported = await continuousVideoClient.exportLedgerSession("s1");
    const deleted = await continuousVideoClient.deleteLedgerSession("s1");

    expect(settings.ok).toBe(true);
    expect(sessions.ok).toBe(true);
    expect(events.ok).toBe(true);
    expect(detail.ok).toBe(true);
    expect(sessionEvents.ok).toBe(true);
    expect(exported.ok).toBe(false);
    if (!exported.ok) {
      expect(exported.status).toBe(409);
      expect(exported.error).toContain("Stop the saved session");
    }
    expect(deleted.ok).toBe(true);

    for (const [, init] of spy.mock.calls) {
      const headers = init?.headers as Headers;
      expect(headers.get(CONTINUOUS_VIDEO_HEADER_NAME)).toBe(
        CONTINUOUS_VIDEO_HEADER_VALUE
      );
    }
  });
});
