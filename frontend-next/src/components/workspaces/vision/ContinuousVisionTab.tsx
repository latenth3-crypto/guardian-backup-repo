"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  CameraSourceKind,
  ContinuousClassificationResult,
  ContinuousVideoAnalysisMode,
  ContinuousVideoStorageMode,
  ContinuousWaterResult,
  UrbanResult,
} from "@/lib/api/types";
import {
  CAMERA_SOURCE_CATALOG,
  canConnectCameraSource,
  EMULATOR_LIMITS,
  getCameraSourceDescriptor,
} from "@/lib/video/cameraSources";
import { useAuroraStore } from "@/store/useAuroraStore";

const SOURCE_ORDER: readonly CameraSourceKind[] = [
  "recorded",
  "webcam",
  "emulated",
  "physical_drone",
];

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

export function ContinuousVisionTab() {
  const cv = useAuroraStore((s) => s.continuousVideo);
  const setSelectedSource = useAuroraStore((s) => s.setContinuousSelectedSource);
  const setAnalysisMode = useAuroraStore((s) => s.setContinuousAnalysisMode);
  const setStorageMode = useAuroraStore((s) => s.setContinuousStorageMode);
  const setEvidenceEnabled = useAuroraStore(
    (s) => s.setContinuousEvidenceEnabled
  );
  const setSampleFps = useAuroraStore((s) => s.setContinuousSampleFps);
  const setEmulatorConfig = useAuroraStore(
    (s) => s.setContinuousEmulatorConfig
  );
  const startSession = useAuroraStore((s) => s.startContinuousSession);
  const toggleAnalysis = useAuroraStore((s) => s.toggleContinuousAnalysis);
  const stopSession = useAuroraStore((s) => s.stopContinuousSession);
  const clearErrors = useAuroraStore((s) => s.clearContinuousErrors);
  const fetchLedgerSettings = useAuroraStore((s) => s.fetchLedgerSettings);
  const fetchLedgerSessions = useAuroraStore((s) => s.fetchLedgerSessions);
  const fetchLedgerSessionEvents = useAuroraStore(
    (s) => s.fetchLedgerSessionEvents
  );
  const exportLedgerSession = useAuroraStore((s) => s.exportLedgerSession);
  const deleteLedgerSession = useAuroraStore((s) => s.deleteLedgerSession);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);

  useEffect(() => {
    void fetchLedgerSettings();
    void fetchLedgerSessions({ limit: 10, offset: 0 });
  }, [fetchLedgerSessions, fetchLedgerSettings]);

  const sourceDesc = getCameraSourceDescriptor(cv.selectedSource);
  const sourceAccess = canConnectCameraSource(cv.selectedSource);
  const isSessionActive =
    cv.connectionState === "CONNECTING" ||
    cv.connectionState === "CONNECTED" ||
    cv.connectionState === "RECONNECTING";

  const urbanResult: UrbanResult | null = useMemo(() => {
    if (cv.matchedModels?.urban?.prediction?.result.kind === "urban_detection") {
      return cv.matchedModels.urban.prediction.result;
    }
    if (cv.matchedPrediction?.result.kind === "urban_detection") {
      return cv.matchedPrediction.result;
    }
    return null;
  }, [cv.matchedModels, cv.matchedPrediction]);

  const waterResult: ContinuousWaterResult | null = useMemo(() => {
    if (
      cv.matchedModels?.water?.prediction?.result.kind ===
      "continuous_water_segmentation"
    ) {
      return cv.matchedModels.water.prediction.result;
    }
    if (
      cv.matchedPrediction?.result.kind === "continuous_water_segmentation"
    ) {
      return cv.matchedPrediction.result;
    }
    return null;
  }, [cv.matchedModels, cv.matchedPrediction]);

  const classificationResult: ContinuousClassificationResult | null =
    useMemo(() => {
      if (cv.matchedPrediction?.result.kind === "image_classification") {
        return cv.matchedPrediction.result;
      }
      return null;
    }, [cv.matchedPrediction]);

  const canStart =
    !isSessionActive &&
    sourceAccess.allowed &&
    (!sourceDesc.requiresFileUpload || selectedFile !== null);

  const handleStart = async () => {
    if (!canStart) return;
    await startSession(
      sourceDesc.requiresFileUpload && selectedFile
        ? {
            bytes: selectedFile,
            contentType: selectedFile.type || "video/mp4",
          }
        : undefined
    );
  };

  const handleExportSession = async (sessionId: string) => {
    const res = await exportLedgerSession(sessionId);
    if (res?.ok && typeof window !== "undefined") {
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `guardian-session-${sessionId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Source & Session Controls */}
        <section className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-elevated)] p-4 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h3 className="text-sm font-medium text-[var(--aurora-text-primary)]">
                Continuous Stream Controls
              </h3>
              <p className="text-[11px] text-[var(--aurora-text-secondary)]">
                Select source, AI mode, and session storage.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(cv.isEmulated || cv.selectedSource === "emulated") && (
                <span className="aurora-mono border border-[#c69a52]/45 bg-[#c69a52]/10 px-1.5 py-0.5 text-[10px] text-[#e3c083]">
                  EMULATED
                </span>
              )}
              {cv.selectedSource === "physical_drone" && (
                <span className="aurora-mono border border-[#ff5768]/40 bg-[#ff5768]/10 px-1.5 py-0.5 text-[10px] text-[#ffb8bf]">
                  UNVERIFIED
                </span>
              )}
              <span className="aurora-mono border border-white/15 px-2 py-0.5 text-[10px] text-[var(--aurora-text-secondary)]">
                {cv.connectionState}
              </span>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SOURCE_ORDER.map((kind) => {
                const desc = CAMERA_SOURCE_CATALOG[kind];
                const selected = cv.selectedSource === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={isSessionActive}
                    onClick={() => setSelectedSource(kind)}
                    className={`cursor-pointer border p-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      selected
                        ? "border-[var(--aurora-border-active)] bg-[var(--aurora-bg-surface)]"
                        : "border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] hover:border-[var(--aurora-border-active)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-medium text-[var(--aurora-text-primary)]">
                        {desc.label}
                      </span>
                      {desc.badge && (
                        <span
                          className={`aurora-mono border px-1.5 py-0.5 text-[9px] ${
                            desc.badge === "UNVERIFIED"
                              ? "border-[#ff5768]/40 text-[#ffb8bf]"
                              : "border-[#c69a52]/40 text-[#e3c083]"
                          }`}
                        >
                          {desc.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--aurora-text-muted)]">
                      {desc.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {cv.selectedSource === "physical_drone" && (
              <div
                role="status"
                className="border border-[#ff5768]/35 bg-[#ff5768]/10 p-3 text-xs text-[#ffb8bf]"
              >
                <div className="font-medium">
                  Physical E88 Hardware Unverified
                </div>
                <p className="mt-1 text-[11px] text-[var(--aurora-text-secondary)]">
                  {sourceDesc.disabledReason}
                </p>
              </div>
            )}

            {sourceDesc.requiresFileUpload && (
              <div>
                <label
                  htmlFor="vision-continuous-file"
                  className="mb-1 block text-xs font-medium text-[var(--aurora-text-secondary)]"
                >
                  Video File (MP4 / WebM)
                </label>
                <input
                  id="vision-continuous-file"
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  disabled={isSessionActive}
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] ?? null)
                  }
                  className="block w-full cursor-pointer border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2.5 py-1.5 text-xs text-[var(--aurora-text-secondary)]"
                />
              </div>
            )}

            {sourceDesc.supportsFaultControls && (
              <div className="border border-[#c69a52]/35 bg-[#c69a52]/5 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--aurora-text-primary)]">
                  <span>Emulator Fault Parameters</span>
                  <span className="aurora-mono text-[10px] text-[#e3c083]">
                    EMULATED
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                    Delay (ms)
                    <input
                      type="number"
                      min={EMULATOR_LIMITS.delay_ms.min}
                      max={EMULATOR_LIMITS.delay_ms.max}
                      disabled={isSessionActive}
                      value={cv.emulatorConfig.delay_ms}
                      onChange={(e) =>
                        setEmulatorConfig({
                          delay_ms: Number(e.target.value),
                        })
                      }
                      className="aurora-mono mt-1 w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs text-[var(--aurora-text-primary)]"
                    />
                  </label>
                  <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                    Drop every N
                    <input
                      type="number"
                      min={EMULATOR_LIMITS.drop_every.min}
                      max={EMULATOR_LIMITS.drop_every.max}
                      disabled={isSessionActive}
                      value={cv.emulatorConfig.drop_every}
                      onChange={(e) =>
                        setEmulatorConfig({
                          drop_every: Number(e.target.value),
                        })
                      }
                      className="aurora-mono mt-1 w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs text-[var(--aurora-text-primary)]"
                    />
                  </label>
                  <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                    Disconnect after
                    <input
                      type="number"
                      min={EMULATOR_LIMITS.disconnect_after.min}
                      max={EMULATOR_LIMITS.disconnect_after.max}
                      disabled={isSessionActive}
                      value={cv.emulatorConfig.disconnect_after}
                      onChange={(e) =>
                        setEmulatorConfig({
                          disconnect_after: Number(e.target.value),
                        })
                      }
                      className="aurora-mono mt-1 w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs text-[var(--aurora-text-primary)]"
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                AI Mode
                <select
                  disabled={isSessionActive}
                  value={cv.analysisMode}
                  onChange={(e) =>
                    setAnalysisMode(
                      e.target.value as ContinuousVideoAnalysisMode
                    )
                  }
                  className="mt-1 min-h-[30px] w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs text-[var(--aurora-text-primary)]"
                >
                  <option value="classification">Classification</option>
                  <option value="urban">Urban (YOLOX)</option>
                  <option value="water">Water (Exp)</option>
                  <option value="combined">Combined</option>
                </select>
              </label>

              <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                Sample FPS
                <input
                  type="number"
                  min={0.2}
                  max={5}
                  step={0.2}
                  disabled={isSessionActive}
                  value={cv.sampleFps}
                  onChange={(e) => setSampleFps(Number(e.target.value))}
                  className="aurora-mono mt-1 min-h-[30px] w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs text-[var(--aurora-text-primary)]"
                />
              </label>

              <label className="text-[11px] text-[var(--aurora-text-secondary)]">
                Storage
                <select
                  disabled={isSessionActive}
                  value={cv.storageMode}
                  onChange={(e) =>
                    setStorageMode(e.target.value as ContinuousVideoStorageMode)
                  }
                  className="mt-1 min-h-[30px] w-full border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2 py-1 text-xs leading-normal text-[var(--aurora-text-primary)]"
                >
                  <option value="session">Session (ephemeral)</option>
                  <option value="permanent">Permanent (SQLite)</option>
                </select>
              </label>
            </div>

            {cv.storageMode === "permanent" && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--aurora-text-secondary)]">
                <input
                  type="checkbox"
                  disabled={isSessionActive}
                  checked={cv.evidenceEnabled}
                  onChange={(e) => setEvidenceEnabled(e.target.checked)}
                />
                <span>Capture sampled evidence snapshots</span>
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!canStart}
                onClick={() => void handleStart()}
                className="cursor-pointer border border-[#83b9dc]/45 bg-[#173b5c] px-3.5 py-1.5 text-xs font-medium text-[var(--aurora-text-primary)] hover:bg-[#28618d] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {cv.connectionState === "CONNECTING"
                  ? "Connecting..."
                  : "Start stream"}
              </button>

              {isSessionActive && (
                <>
                  <button
                    type="button"
                    onClick={() => void toggleAnalysis(!cv.analysisEnabled)}
                    className="cursor-pointer border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-3 py-1.5 text-xs text-[var(--aurora-text-secondary)] hover:text-[var(--aurora-text-primary)]"
                  >
                    {cv.analysisEnabled ? "Pause AI" : "Resume AI"}
                  </button>
                  {!confirmStop ? (
                    <button
                      type="button"
                      onClick={() => setConfirmStop(true)}
                      className="cursor-pointer border border-[#ff5768]/45 bg-[#ff5768]/10 px-3 py-1.5 text-xs text-[#ffb8bf]"
                    >
                      Stop stream
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmStop(false);
                          void stopSession();
                        }}
                        className="cursor-pointer border border-[#ff5768]/60 bg-[#ff5768]/20 px-2.5 py-1 text-xs font-medium text-[#ffb8bf]"
                      >
                        Confirm stop
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmStop(false)}
                        className="cursor-pointer border border-[var(--aurora-border-hairline)] px-2 py-1 text-xs text-[var(--aurora-text-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {cv.sourceError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 border border-[#ff5768]/45 bg-[#ff5768]/10 px-3 py-2 text-xs text-[#ffb8bf]"
              >
                <span>Source error: {cv.sourceError}</span>
                <button
                  type="button"
                  onClick={clearErrors}
                  className="cursor-pointer text-[11px] underline"
                >
                  Dismiss
                </button>
              </div>
            )}
            {cv.inferenceError && (
              <div
                role="alert"
                className="border border-[#c69a52]/45 bg-[#c69a52]/10 px-3 py-2 text-xs text-[#e3c083]"
              >
                AI processing unavailable: {cv.inferenceError}
              </div>
            )}
          </div>
        </section>

        {/* Live Frame & Frame-Matched Detections */}
        <section className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-elevated)] p-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h3 className="text-sm font-medium text-[var(--aurora-text-primary)]">
                Live Frame &amp; Detection Overlay
              </h3>
              <p className="aurora-mono text-[11px] text-[var(--aurora-text-muted)]">
                {cv.currentFrame
                  ? `Frame ${cv.currentFrame.frame_id} · Seq ${cv.currentFrame.sequence}`
                  : "No active frame received"}
              </p>
            </div>
            <div className="aurora-mono text-[11px] text-[var(--aurora-text-secondary)]">
              FPS: {cv.metrics.fps !== null ? cv.metrics.fps.toFixed(1) : "—"} ·
              Infer:{" "}
              {cv.metrics.inferenceFps !== null
                ? cv.metrics.inferenceFps.toFixed(1)
                : "—"}{" "}
              · Drops: {cv.metrics.dropped ?? 0}
            </div>
          </div>

          <div className="mt-3 space-y-3">
            <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-void)]">
              {cv.currentFrame ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`data:image/jpeg;base64,${cv.currentFrame.jpeg}`}
                    alt={`Continuous frame ${cv.currentFrame.frame_id}`}
                    className="h-full w-full object-contain"
                  />
                  {urbanResult && urbanResult.detections.length > 0 && (
                    <svg
                      viewBox={`0 0 ${urbanResult.width} ${urbanResult.height}`}
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      aria-label="Frame-matched detection overlays"
                    >
                      {urbanResult.detections.map((det, idx) => {
                        const [x1, y1, x2, y2] = det.xyxy;
                        return (
                          <g key={`${det.track_id ?? "det"}-${idx}`}>
                            <rect
                              x={x1}
                              y={y1}
                              width={Math.max(1, x2 - x1)}
                              height={Math.max(1, y2 - y1)}
                              fill="none"
                              stroke="#83b9dc"
                              strokeWidth={2}
                            />
                            <text
                              x={x1}
                              y={Math.max(12, y1 - 4)}
                              fill="#e7ebef"
                              fontSize="12"
                              fontFamily="monospace"
                            >
                              {det.label}
                              {det.track_id !== null ? ` #${det.track_id}` : ""}{" "}
                              {Math.round(det.confidence * 100)}%
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </>
              ) : (
                <p className="px-4 text-center text-xs text-[var(--aurora-text-muted)]">
                  {isSessionActive
                    ? "Waiting for first decoded frame..."
                    : "Select a verified source and click Start stream."}
                </p>
              )}
            </div>

            {urbanResult && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] p-3 text-xs">
                  <div className="font-medium text-[var(--aurora-text-primary)]">
                    Current Frame Detections ({urbanResult.detections.length})
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--aurora-text-secondary)]">
                    {urbanResult.detections.map((d, i) => (
                      <li key={i} className="flex justify-between">
                        <span>
                          {d.label}
                          {d.track_id !== null ? ` #${d.track_id}` : ""}
                        </span>
                        <span className="aurora-mono">
                          {Math.round(d.confidence * 100)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] p-3 text-xs">
                  <div className="font-medium text-[var(--aurora-text-primary)]">
                    Retained Tracks ({urbanResult.retained_tracks.length})
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--aurora-text-secondary)]">
                    {urbanResult.retained_tracks.map((t) => (
                      <li key={t.track_id} className="flex justify-between">
                        <span>
                          {t.label} #{t.track_id}
                        </span>
                        <span className="aurora-mono">
                          {t.last_seen_age_seconds.toFixed(1)}s ago
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {waterResult && (
              <div className="border border-[#c69a52]/35 bg-[var(--aurora-bg-space)] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--aurora-text-primary)]">
                    SkyWater Visible-Water Coverage
                  </span>
                  <span className="aurora-mono text-[10px] text-[#d9b87c]">
                    EXPERIMENTAL
                  </span>
                </div>
                <div className="aurora-mono mt-1 text-sm text-[var(--aurora-text-primary)]">
                  {waterResult.visible_water_percent.toFixed(1)}% visible water
                </div>
              </div>
            )}

            {classificationResult && (
              <div className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] p-3 text-xs">
                <div className="font-medium text-[var(--aurora-text-primary)]">
                  Frame Classification ({classificationResult.model.name})
                </div>
                <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--aurora-text-secondary)]">
                  {classificationResult.predictions.map((p) => (
                    <li key={p.class_id} className="flex justify-between">
                      <span>{p.label}</span>
                      <span className="aurora-mono">
                        {Math.round(p.score * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Compact H6 Intelligence Ledger */}
      <section className="border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-elevated)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
          <div>
            <h3 className="text-sm font-medium text-[var(--aurora-text-primary)]">
              Continuous Intelligence Ledger
            </h3>
            <p className="aurora-mono text-[11px] text-[var(--aurora-text-muted)]">
              {cv.ledger.settings
                ? `Permanent: ${cv.ledger.settings.permanent_available ? "Available" : "Unavailable"} · Retention: ${cv.ledger.settings.retention_days}d`
                : "Ledger settings"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void fetchLedgerSettings();
              void fetchLedgerSessions({ limit: 10, offset: 0 });
            }}
            className="cursor-pointer border border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] px-2.5 py-1 text-xs text-[var(--aurora-text-secondary)] hover:text-[var(--aurora-text-primary)]"
          >
            Refresh ledger
          </button>
        </div>

        {cv.ledger.error && (
          <p role="alert" className="mt-2 text-xs text-[#ffb8bf]">
            Ledger error: {cv.ledger.error}
          </p>
        )}

        {cv.ledger.sessions.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--aurora-text-muted)]">
            No saved continuous-video ledger sessions.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto border border-[var(--aurora-border-hairline)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-[var(--aurora-border-hairline)] bg-[var(--aurora-bg-space)] text-[11px] text-[var(--aurora-text-muted)]">
                <tr>
                  <th className="px-3 py-1.5 font-medium">Session</th>
                  <th className="px-3 py-1.5 font-medium">Source</th>
                  <th className="px-3 py-1.5 font-medium">Mode</th>
                  <th className="px-3 py-1.5 font-medium">Status</th>
                  <th className="px-3 py-1.5 font-medium">Started</th>
                  <th className="px-3 py-1.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aurora-border-hairline)]">
                {cv.ledger.sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="aurora-mono px-3 py-1.5 text-[11px]">
                      {s.id.slice(0, 8)}
                    </td>
                    <td className="px-3 py-1.5">{s.source}</td>
                    <td className="px-3 py-1.5">{s.mode}</td>
                    <td className="px-3 py-1.5">{s.status}</td>
                    <td className="aurora-mono px-3 py-1.5 text-[11px]">
                      {formatTime(s.started_at)}
                    </td>
                    <td className="px-3 py-1.5">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void fetchLedgerSessionEvents(s.id, { limit: 20 })
                          }
                          className="cursor-pointer border border-[var(--aurora-border-hairline)] px-2 py-0.5 text-[11px]"
                        >
                          Events
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExportSession(s.id)}
                          className="cursor-pointer border border-[var(--aurora-border-hairline)] px-2 py-0.5 text-[11px]"
                        >
                          Export
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteLedgerSession(s.id)}
                          className="cursor-pointer border border-[#ff5768]/35 px-2 py-0.5 text-[11px] text-[#ffb8bf]"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
