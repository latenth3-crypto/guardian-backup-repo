import {
  continuousVideoClient,
  type ContinuousVideoStartRequest,
} from "@/lib/api/continuousVideoClient";
import type {
  ApiResult,
  CameraSourceKind,
  ContinuousCombinedModels,
  ContinuousConnectionState,
  ContinuousPrediction,
  ContinuousVideoAnalysisMode,
  ContinuousVideoBackendStatus,
  ContinuousVideoFrame,
  ContinuousVideoSnapshot,
  ContinuousVideoStartParams,
  ContinuousVideoStartResponse,
  ContinuousVideoStorageMode,
  LedgerEvent,
  LedgerEventListParams,
  LedgerPage,
  LedgerSessionEventsParams,
  LedgerSessionExport,
  LedgerSessionListParams,
  LedgerSessionMetadata,
  LedgerSettings,
} from "@/lib/api/types";
import {
  canConnectCameraSource,
  DEFAULT_EMULATOR_CONFIG,
  isBackendContinuousSource,
  sanitizeEmulatorConfig,
  type EmulatorFaultConfig,
} from "@/lib/video/cameraSources";

export const DEFAULT_CONTINUOUS_POLL_INTERVAL_MS = 350;
export const MIN_CONTINUOUS_POLL_INTERVAL_MS = 250;
export const MAX_CONTINUOUS_POLL_INTERVAL_MS = 5000;
export const MAX_TRANSIENT_POLL_FAILURES = 3;

export interface ContinuousVideoMetrics {
  fps: number | null;
  inferenceFps: number | null;
  dropped: number | null;
  transportDrops: number | null;
  frameAgeMs: number | null;
  predictionLatencyMs: number | null;
}

export interface ContinuousLedgerState {
  settings: LedgerSettings | null;
  settingsLoading: boolean;
  sessions: LedgerSessionMetadata[];
  sessionsNextOffset: number | null;
  sessionsLoading: boolean;
  events: LedgerEvent[];
  eventsNextOffset: number | null;
  eventsLoading: boolean;
  selectedSession: LedgerSessionMetadata | null;
  selectedSessionEvents: LedgerEvent[];
  selectedSessionEventsNextOffset: number | null;
  selectedSessionLoading: boolean;
  exportedSession: LedgerSessionExport | null;
  exportLoading: boolean;
  error: string | null;
}

export interface ContinuousVideoDomainState {
  selectedSource: CameraSourceKind;
  analysisMode: ContinuousVideoAnalysisMode;
  storageMode: ContinuousVideoStorageMode;
  evidenceEnabled: boolean;
  sampleFps: number;
  urbanFps: number;
  waterFps: number;
  analysisEnabled: boolean;
  emulatorConfig: EmulatorFaultConfig;

  connectionState: ContinuousConnectionState;
  backendStatus: ContinuousVideoBackendStatus | null;
  activeSourceId: string | null;
  activeSessionId: string | null;
  activeSourceLabel: string | null;
  recordingSha256: string | null;
  isEmulated: boolean;

  currentFrame: ContinuousVideoFrame | null;
  matchedPrediction: ContinuousPrediction | null;
  matchedModels: ContinuousCombinedModels | null;
  metrics: ContinuousVideoMetrics;

  isPolling: boolean;
  pollIntervalMs: number;
  pollFailures: number;
  sourceError: string | null;
  inferenceError: string | null;
  lastError: string | null;

  ledger: ContinuousLedgerState;
}

export interface StartContinuousSessionInput {
  bytes?: ContinuousVideoStartRequest["bytes"];
  contentType?: string;
  sampleFps?: number;
  urbanFps?: number;
  waterFps?: number;
  storage?: ContinuousVideoStorageMode;
  evidence?: boolean;
  analysisEnabled?: boolean;
}

export interface ContinuousVideoSliceActions {
  setContinuousSelectedSource: (source: CameraSourceKind) => void;
  setContinuousAnalysisMode: (mode: ContinuousVideoAnalysisMode) => void;
  setContinuousStorageMode: (storage: ContinuousVideoStorageMode) => void;
  setContinuousEvidenceEnabled: (enabled: boolean) => void;
  setContinuousSampleFps: (fps: number) => void;
  setContinuousEmulatorConfig: (config: Partial<EmulatorFaultConfig>) => void;
  setContinuousPollIntervalMs: (intervalMs: number) => void;

  startContinuousSession: (
    input?: StartContinuousSessionInput
  ) => Promise<ApiResult<ContinuousVideoStartResponse> | null>;
  pollContinuousSnapshotOnce: () => Promise<ApiResult<ContinuousVideoSnapshot> | null>;
  toggleContinuousAnalysis: (enabled: boolean) => Promise<boolean>;
  stopContinuousSession: () => Promise<void>;
  clearContinuousErrors: () => void;

  fetchLedgerSettings: () => Promise<ApiResult<LedgerSettings> | null>;
  fetchLedgerSessions: (
    params?: LedgerSessionListParams
  ) => Promise<ApiResult<LedgerPage<LedgerSessionMetadata>> | null>;
  fetchLedgerEvents: (
    params?: LedgerEventListParams
  ) => Promise<ApiResult<LedgerPage<LedgerEvent>> | null>;
  fetchLedgerSessionDetail: (
    sessionId: string
  ) => Promise<ApiResult<LedgerSessionMetadata> | null>;
  fetchLedgerSessionEvents: (
    sessionId: string,
    params?: LedgerSessionEventsParams
  ) => Promise<ApiResult<LedgerPage<LedgerEvent>> | null>;
  exportLedgerSession: (
    sessionId: string
  ) => Promise<ApiResult<LedgerSessionExport> | null>;
  deleteLedgerSession: (sessionId: string) => Promise<boolean>;
}

const EMPTY_METRICS: ContinuousVideoMetrics = {
  fps: null,
  inferenceFps: null,
  dropped: null,
  transportDrops: null,
  frameAgeMs: null,
  predictionLatencyMs: null,
};

export const INITIAL_CONTINUOUS_LEDGER_STATE: ContinuousLedgerState = {
  settings: null,
  settingsLoading: false,
  sessions: [],
  sessionsNextOffset: null,
  sessionsLoading: false,
  events: [],
  eventsNextOffset: null,
  eventsLoading: false,
  selectedSession: null,
  selectedSessionEvents: [],
  selectedSessionEventsNextOffset: null,
  selectedSessionLoading: false,
  exportedSession: null,
  exportLoading: false,
  error: null,
};

export const INITIAL_CONTINUOUS_VIDEO_STATE: ContinuousVideoDomainState = {
  selectedSource: "recorded",
  analysisMode: "classification",
  storageMode: "session",
  evidenceEnabled: false,
  sampleFps: 1,
  urbanFps: 2,
  waterFps: 0.5,
  analysisEnabled: true,
  emulatorConfig: { ...DEFAULT_EMULATOR_CONFIG },

  connectionState: "DISCONNECTED",
  backendStatus: null,
  activeSourceId: null,
  activeSessionId: null,
  activeSourceLabel: null,
  recordingSha256: null,
  isEmulated: false,

  currentFrame: null,
  matchedPrediction: null,
  matchedModels: null,
  metrics: { ...EMPTY_METRICS },

  isPolling: false,
  pollIntervalMs: DEFAULT_CONTINUOUS_POLL_INTERVAL_MS,
  pollFailures: 0,
  sourceError: null,
  inferenceError: null,
  lastError: null,

  ledger: { ...INITIAL_CONTINUOUS_LEDGER_STATE },
};

// ---------------------------------------------------------------------------
// Frame/Prediction Matching & Stale Protection Helpers
// ---------------------------------------------------------------------------

export function matchPredictionToFrame<
  TPred extends ContinuousPrediction = ContinuousPrediction,
>(
  frame: ContinuousVideoFrame | null,
  prediction: TPred | null | undefined
): TPred | null {
  if (!frame || !prediction) return null;
  if (
    prediction.frame_id !== frame.frame_id ||
    prediction.sequence !== frame.sequence
  ) {
    return null;
  }
  return prediction;
}

export function matchModelsToFrame(
  frame: ContinuousVideoFrame | null,
  models: ContinuousCombinedModels | null
): ContinuousCombinedModels | null {
  if (!models) return null;
  const matched: ContinuousCombinedModels = {};
  if (models.urban) {
    matched.urban = {
      ...models.urban,
      prediction: matchPredictionToFrame(frame, models.urban.prediction),
    };
  }
  if (models.water) {
    matched.water = {
      ...models.water,
      prediction: matchPredictionToFrame(frame, models.water.prediction),
    };
  }
  return matched;
}

function isTerminalBackendStatus(status: ContinuousVideoBackendStatus): boolean {
  return (
    status === "stopped" ||
    status === "ended" ||
    status === "unavailable" ||
    status === "failed"
  );
}

// ---------------------------------------------------------------------------
// Module-scoped polling & request lifecycle (independent of React renders)
// ---------------------------------------------------------------------------

interface ContinuousRuntime {
  sessionEpoch: number;
  lastAcceptedSequence: number;
  inFlightPoll: boolean;
  pollTimer: ReturnType<typeof setTimeout> | null;
  pollController: AbortController | null;
  startController: AbortController | null;
  ledgerControllers: Map<string, AbortController>;
}

const runtime: ContinuousRuntime = {
  sessionEpoch: 0,
  lastAcceptedSequence: -1,
  inFlightPoll: false,
  pollTimer: null,
  pollController: null,
  startController: null,
  ledgerControllers: new Map(),
};

function clearPollTimer() {
  if (runtime.pollTimer !== null) {
    clearTimeout(runtime.pollTimer);
    runtime.pollTimer = null;
  }
}

function abortActivePoll() {
  if (runtime.pollController) {
    runtime.pollController.abort("superseded");
    runtime.pollController = null;
  }
  runtime.inFlightPoll = false;
}

function beginLedgerRequest(key: string): AbortController {
  const existing = runtime.ledgerControllers.get(key);
  if (existing) existing.abort("superseded");
  const next = new AbortController();
  runtime.ledgerControllers.set(key, next);
  return next;
}

export function resetContinuousVideoRuntimeForTests(): void {
  runtime.sessionEpoch += 1;
  runtime.lastAcceptedSequence = -1;
  clearPollTimer();
  abortActivePoll();
  if (runtime.startController) {
    runtime.startController.abort("reset");
    runtime.startController = null;
  }
  for (const controller of runtime.ledgerControllers.values()) {
    controller.abort("reset");
  }
  runtime.ledgerControllers.clear();
}

// ---------------------------------------------------------------------------
// Slice Factory
// ---------------------------------------------------------------------------

type StoreWithContinuous = {
  continuousVideo: ContinuousVideoDomainState;
};

type SetState<TState> = (
  updater: Partial<TState> | ((state: TState) => Partial<TState>)
) => void;

export function createContinuousVideoSlice<TState extends StoreWithContinuous>(
  set: SetState<TState>,
  get: () => TState
): ContinuousVideoSliceActions {
  const patch = (
    updater:
      | Partial<ContinuousVideoDomainState>
      | ((prev: ContinuousVideoDomainState) => Partial<ContinuousVideoDomainState>)
  ) => {
    set((state) => {
      const next =
        typeof updater === "function"
          ? updater(state.continuousVideo)
          : updater;
      return {
        continuousVideo: {
          ...state.continuousVideo,
          ...next,
        },
      } as Partial<TState>;
    });
  };

  const patchLedger = (
    updater:
      | Partial<ContinuousLedgerState>
      | ((prev: ContinuousLedgerState) => Partial<ContinuousLedgerState>)
  ) => {
    patch((prev) => ({
      ledger: {
        ...prev.ledger,
        ...(typeof updater === "function" ? updater(prev.ledger) : updater),
      },
    }));
  };

  const scheduleNextPoll = (expectedEpoch: number) => {
    clearPollTimer();
    const state = get().continuousVideo;
    if (
      expectedEpoch !== runtime.sessionEpoch ||
      !state.activeSourceId ||
      !state.isPolling
    ) {
      return;
    }
    const delay = Math.min(
      MAX_CONTINUOUS_POLL_INTERVAL_MS,
      Math.max(MIN_CONTINUOUS_POLL_INTERVAL_MS, state.pollIntervalMs)
    );
    runtime.pollTimer = setTimeout(() => {
      runtime.pollTimer = null;
      if (expectedEpoch !== runtime.sessionEpoch) return;
      void runPollCycle(expectedEpoch);
    }, delay);
  };

  const runPollCycle = async (
    expectedEpoch: number
  ): Promise<ApiResult<ContinuousVideoSnapshot> | null> => {
    if (expectedEpoch !== runtime.sessionEpoch) return null;
    const current = get().continuousVideo;
    const sourceId = current.activeSourceId;
    if (!sourceId || runtime.inFlightPoll) {
      return null;
    }

    runtime.inFlightPoll = true;
    const controller = new AbortController();
    runtime.pollController = controller;

    let result: ApiResult<ContinuousVideoSnapshot>;
    try {
      result = await continuousVideoClient.getSnapshot(sourceId, {
        signal: controller.signal,
      });
    } finally {
      if (runtime.pollController === controller) {
        runtime.pollController = null;
      }
      runtime.inFlightPoll = false;
    }

    if (expectedEpoch !== runtime.sessionEpoch) {
      return result;
    }

    if (!result.ok) {
      if (result.aborted) {
        return result;
      }
      const nextFailures = get().continuousVideo.pollFailures + 1;
      const isGone = result.status === 404;
      const exhausted = isGone || nextFailures >= MAX_TRANSIENT_POLL_FAILURES;

      if (exhausted) {
        clearPollTimer();
        patch({
          connectionState: "FAILED",
          isPolling: false,
          pollFailures: nextFailures,
          sourceError: result.error,
          lastError: result.error,
        });
      } else {
        patch({
          connectionState: "RECONNECTING",
          pollFailures: nextFailures,
          sourceError: result.error,
          lastError: result.error,
        });
        scheduleNextPoll(expectedEpoch);
      }
      return result;
    }

    const snapshot = result.data;
    const incomingSeq = snapshot.frame?.sequence ?? null;
    const isStaleSequence =
      incomingSeq !== null && incomingSeq < runtime.lastAcceptedSequence;

    if (incomingSeq !== null && !isStaleSequence) {
      runtime.lastAcceptedSequence = incomingSeq;
    }

    const frameToApply = isStaleSequence
      ? get().continuousVideo.currentFrame
      : snapshot.frame;
    const matchedPrediction = isStaleSequence
      ? get().continuousVideo.matchedPrediction
      : matchPredictionToFrame(frameToApply, snapshot.prediction);
    const matchedModels = isStaleSequence
      ? get().continuousVideo.matchedModels
      : matchModelsToFrame(frameToApply, snapshot.models);

    const terminal =
      !snapshot.active || isTerminalBackendStatus(snapshot.status);
    const failedTerminal =
      snapshot.status === "unavailable" ||
      snapshot.status === "failed" ||
      (terminal && Boolean(snapshot.error));

    const nextConnectionState: ContinuousConnectionState = terminal
      ? failedTerminal
        ? "FAILED"
        : "DISCONNECTED"
      : "CONNECTED";

    if (terminal) {
      clearPollTimer();
    }

    const combinedInferenceError =
      snapshot.inference_error ??
      snapshot.models?.urban?.error ??
      snapshot.models?.water?.error ??
      null;

    patch({
      connectionState: nextConnectionState,
      backendStatus: snapshot.status,
      activeSourceLabel: snapshot.source,
      analysisEnabled: snapshot.analysis_enabled,
      recordingSha256: snapshot.recording_sha256,
      isPolling: !terminal && get().continuousVideo.isPolling,
      pollFailures: 0,
      sourceError: snapshot.error,
      inferenceError: combinedInferenceError,
      lastError: snapshot.error ?? combinedInferenceError,
      currentFrame: frameToApply,
      matchedPrediction,
      matchedModels,
      metrics: {
        fps: snapshot.fps,
        inferenceFps: snapshot.inference_fps,
        dropped: snapshot.dropped,
        transportDrops: snapshot.transport_drops,
        frameAgeMs: frameToApply ? frameToApply.age_ms : null,
        predictionLatencyMs: matchedPrediction
          ? matchedPrediction.latency_ms
          : null,
      },
    });

    if (!terminal && get().continuousVideo.isPolling) {
      scheduleNextPoll(expectedEpoch);
    }

    return result;
  };

  return {
    setContinuousSelectedSource: (source) => {
      patch({ selectedSource: source, sourceError: null, lastError: null });
    },

    setContinuousAnalysisMode: (mode) => {
      patch({ analysisMode: mode });
    },

    setContinuousStorageMode: (storage) => {
      patch((prev) => ({
        storageMode: storage,
        evidenceEnabled: storage === "permanent" ? prev.evidenceEnabled : false,
      }));
    },

    setContinuousEvidenceEnabled: (enabled) => {
      patch((prev) => ({
        evidenceEnabled: prev.storageMode === "permanent" ? enabled : false,
      }));
    },

    setContinuousSampleFps: (fps) => {
      const clamped = Number.isFinite(fps)
        ? Math.min(5, Math.max(0.2, fps))
        : 1;
      patch({ sampleFps: clamped });
    },

    setContinuousEmulatorConfig: (config) => {
      patch((prev) => ({
        emulatorConfig: sanitizeEmulatorConfig({
          ...prev.emulatorConfig,
          ...config,
        }),
      }));
    },

    setContinuousPollIntervalMs: (intervalMs) => {
      const clamped = Number.isFinite(intervalMs)
        ? Math.min(
            MAX_CONTINUOUS_POLL_INTERVAL_MS,
            Math.max(MIN_CONTINUOUS_POLL_INTERVAL_MS, Math.round(intervalMs))
          )
        : DEFAULT_CONTINUOUS_POLL_INTERVAL_MS;
      patch({ pollIntervalMs: clamped });
    },

    startContinuousSession: async (input = {}) => {
      const state = get().continuousVideo;

      // Prevent duplicate active or in-flight sessions.
      if (
        state.connectionState === "CONNECTING" ||
        state.connectionState === "CONNECTED" ||
        state.connectionState === "RECONNECTING"
      ) {
        const message =
          "An active continuous video session is already running. Stop it before starting another.";
        patch({ sourceError: message, lastError: message });
        return null;
      }

      const access = canConnectCameraSource(state.selectedSource);
      if (!access.allowed || !isBackendContinuousSource(state.selectedSource)) {
        const reason = access.allowed
          ? "Selected camera source is not supported."
          : access.reason;
        patch({
          connectionState: "FAILED",
          sourceError: reason,
          lastError: reason,
        });
        return null;
      }

      const storage = input.storage ?? state.storageMode;
      const evidence =
        storage === "permanent"
          ? (input.evidence ?? state.evidenceEnabled)
          : false;
      const sanitizedEmulator = sanitizeEmulatorConfig(state.emulatorConfig);

      const params: ContinuousVideoStartParams = {
        source: state.selectedSource,
        mode: state.analysisMode,
        sample_fps: input.sampleFps ?? state.sampleFps,
        urban_fps: input.urbanFps ?? state.urbanFps,
        water_fps: input.waterFps ?? state.waterFps,
        storage,
        evidence,
        analysis_enabled: input.analysisEnabled ?? state.analysisEnabled,
        ...(state.selectedSource === "emulated" ? sanitizedEmulator : {}),
      };

      runtime.sessionEpoch += 1;
      const epoch = runtime.sessionEpoch;
      runtime.lastAcceptedSequence = -1;
      clearPollTimer();
      abortActivePoll();
      if (runtime.startController) {
        runtime.startController.abort("superseded");
      }
      const startController = new AbortController();
      runtime.startController = startController;

      patch({
        connectionState: "CONNECTING",
        backendStatus: "starting",
        activeSourceId: null,
        activeSessionId: null,
        activeSourceLabel: null,
        recordingSha256: null,
        isEmulated: state.selectedSource === "emulated",
        currentFrame: null,
        matchedPrediction: null,
        matchedModels: null,
        metrics: { ...EMPTY_METRICS },
        isPolling: false,
        pollFailures: 0,
        sourceError: null,
        inferenceError: null,
        lastError: null,
      });

      const result = await continuousVideoClient.startSession(
        {
          params,
          bytes: input.bytes,
          contentType: input.contentType,
        },
        { signal: startController.signal }
      );

      if (runtime.startController === startController) {
        runtime.startController = null;
      }

      if (epoch !== runtime.sessionEpoch) {
        return result;
      }

      if (!result.ok) {
        if (result.aborted) {
          patch({
            connectionState: "DISCONNECTED",
            backendStatus: null,
            isPolling: false,
          });
          return result;
        }
        patch({
          connectionState: "FAILED",
          backendStatus: "failed",
          isPolling: false,
          sourceError: result.error,
          lastError: result.error,
        });
        return result;
      }

      patch({
        connectionState: "CONNECTED",
        backendStatus: "running",
        activeSourceId: result.data.id,
        activeSessionId: result.data.session_id,
        storageMode: result.data.storage,
        isPolling: true,
        pollFailures: 0,
        sourceError: null,
        lastError: null,
      });

      scheduleNextPoll(epoch);
      return result;
    },

    pollContinuousSnapshotOnce: async () => {
      return runPollCycle(runtime.sessionEpoch);
    },

    toggleContinuousAnalysis: async (enabled) => {
      const sourceId = get().continuousVideo.activeSourceId;
      if (!sourceId) {
        patch({ analysisEnabled: enabled });
        return true;
      }
      const result = await continuousVideoClient.setAnalysisEnabled(
        sourceId,
        enabled
      );
      if (!result.ok) {
        patch({
          inferenceError: result.error,
          lastError: result.error,
        });
        return false;
      }
      patch({
        analysisEnabled: result.data.analysis_enabled,
        inferenceError: null,
      });
      return true;
    },

    stopContinuousSession: async () => {
      const activeSourceId = get().continuousVideo.activeSourceId;
      runtime.sessionEpoch += 1;
      runtime.lastAcceptedSequence = -1;
      clearPollTimer();
      abortActivePoll();
      if (runtime.startController) {
        runtime.startController.abort("stopped");
        runtime.startController = null;
      }

      patch({
        connectionState: "DISCONNECTED",
        backendStatus: activeSourceId ? "stopped" : null,
        activeSourceId: null,
        isPolling: false,
        pollFailures: 0,
        currentFrame: null,
        matchedPrediction: null,
        matchedModels: null,
        metrics: { ...EMPTY_METRICS },
      });

      if (activeSourceId) {
        const result = await continuousVideoClient.stopSession(activeSourceId);
        if (!result.ok && !result.aborted && result.status !== 404) {
          patch({
            sourceError: result.error,
            lastError: result.error,
          });
        }
      }
    },

    clearContinuousErrors: () => {
      patch({
        sourceError: null,
        inferenceError: null,
        lastError: null,
      });
    },

    fetchLedgerSettings: async () => {
      const controller = beginLedgerRequest("settings");
      patchLedger({ settingsLoading: true, error: null });
      const result = await continuousVideoClient.getLedgerSettings({
        signal: controller.signal,
      });
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ settingsLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        settings: result.data,
        settingsLoading: false,
        error: null,
      });
      return result;
    },

    fetchLedgerSessions: async (params = {}) => {
      const controller = beginLedgerRequest("sessions");
      patchLedger({ sessionsLoading: true, error: null });
      const result = await continuousVideoClient.listLedgerSessions(params, {
        signal: controller.signal,
      });
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ sessionsLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        sessions: result.data.items,
        sessionsNextOffset: result.data.next_offset,
        sessionsLoading: false,
        error: null,
      });
      return result;
    },

    fetchLedgerEvents: async (params = {}) => {
      const controller = beginLedgerRequest("events");
      patchLedger({ eventsLoading: true, error: null });
      const result = await continuousVideoClient.listLedgerEvents(params, {
        signal: controller.signal,
      });
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ eventsLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        events: result.data.items,
        eventsNextOffset: result.data.next_offset,
        eventsLoading: false,
        error: null,
      });
      return result;
    },

    fetchLedgerSessionDetail: async (sessionId) => {
      const controller = beginLedgerRequest("sessionDetail");
      patchLedger({ selectedSessionLoading: true, error: null });
      const result = await continuousVideoClient.getLedgerSession(sessionId, {
        signal: controller.signal,
      });
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ selectedSessionLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        selectedSession: result.data,
        selectedSessionLoading: false,
        error: null,
      });
      return result;
    },

    fetchLedgerSessionEvents: async (sessionId, params = {}) => {
      const controller = beginLedgerRequest("sessionEvents");
      patchLedger({ selectedSessionLoading: true, error: null });
      const result = await continuousVideoClient.getLedgerSessionEvents(
        sessionId,
        params,
        { signal: controller.signal }
      );
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ selectedSessionLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        selectedSessionEvents: result.data.items,
        selectedSessionEventsNextOffset: result.data.next_offset,
        selectedSessionLoading: false,
        error: null,
      });
      return result;
    },

    exportLedgerSession: async (sessionId) => {
      const controller = beginLedgerRequest("export");
      patchLedger({ exportLoading: true, error: null });
      const result = await continuousVideoClient.exportLedgerSession(
        sessionId,
        { signal: controller.signal }
      );
      if (!result.ok) {
        if (!result.aborted) {
          patchLedger({ exportLoading: false, error: result.error });
        }
        return result;
      }
      patchLedger({
        exportedSession: result.data,
        exportLoading: false,
        error: null,
      });
      return result;
    },

    deleteLedgerSession: async (sessionId) => {
      const result = await continuousVideoClient.deleteLedgerSession(sessionId);
      if (!result.ok) {
        patchLedger({ error: result.error });
        return false;
      }
      patchLedger((prev) => ({
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
        selectedSession:
          prev.selectedSession?.id === sessionId ? null : prev.selectedSession,
        selectedSessionEvents:
          prev.selectedSession?.id === sessionId ? [] : prev.selectedSessionEvents,
        exportedSession:
          prev.exportedSession?.session.id === sessionId
            ? null
            : prev.exportedSession,
        error: null,
      }));
      return true;
    },
  };
}
