import { requestApi, type BinaryUploadBody } from "./httpTransport";
import type {
  ApiResult,
  ContinuousAnalysisToggleResponse,
  ContinuousVideoSnapshot,
  ContinuousVideoStartParams,
  ContinuousVideoStartResponse,
  LedgerEvent,
  LedgerEventListParams,
  LedgerPage,
  LedgerSessionEventsParams,
  LedgerSessionExport,
  LedgerSessionListParams,
  LedgerSessionMetadata,
  LedgerSettings,
  RequestOptions,
} from "./types";

export const CONTINUOUS_VIDEO_HEADER_NAME = "X-Guardian";
export const CONTINUOUS_VIDEO_HEADER_VALUE = "continuous-video";

function withContinuousHeaders(
  options?: RequestOptions,
  extraHeaders?: Record<string, string>
): RequestOptions {
  return {
    ...options,
    headers: {
      ...options?.headers,
      ...extraHeaders,
      [CONTINUOUS_VIDEO_HEADER_NAME]: CONTINUOUS_VIDEO_HEADER_VALUE,
    },
  };
}

export interface ContinuousVideoStartRequest {
  params: ContinuousVideoStartParams;
  bytes?: BinaryUploadBody;
  contentType?: string;
}

export const continuousVideoClient = {
  startSession: (
    request: ContinuousVideoStartRequest,
    options?: RequestOptions
  ): Promise<ApiResult<ContinuousVideoStartResponse>> => {
    const { params, bytes, contentType } = request;
    const resolvedContentType =
      contentType ??
      (typeof Blob !== "undefined" && bytes instanceof Blob && bytes.type
        ? bytes.type
        : undefined);

    return requestApi<ContinuousVideoStartResponse>("/api/video/continuous", {
      ...withContinuousHeaders(options),
      method: "POST",
      query: {
        source: params.source,
        sample_fps: params.sample_fps,
        delay_ms: params.delay_ms,
        drop_every: params.drop_every,
        disconnect_after: params.disconnect_after,
        mode: params.mode,
        urban_fps: params.urban_fps,
        water_fps: params.water_fps,
        storage: params.storage,
        evidence: params.evidence,
        analysis_enabled: params.analysis_enabled,
      },
      body: bytes,
      contentType: resolvedContentType,
      timeoutMs: options?.timeoutMs ?? 35_000,
      responseKind: "object",
    });
  },

  getSnapshot: (
    sourceId: string,
    options?: RequestOptions
  ): Promise<ApiResult<ContinuousVideoSnapshot>> =>
    requestApi<ContinuousVideoSnapshot>(
      `/api/video/continuous/${encodeURIComponent(sourceId)}`,
      {
        ...withContinuousHeaders(options, { "Cache-Control": "no-store" }),
        responseKind: "object",
      }
    ),

  setAnalysisEnabled: (
    sourceId: string,
    enabled: boolean,
    options?: RequestOptions
  ): Promise<ApiResult<ContinuousAnalysisToggleResponse>> =>
    requestApi<ContinuousAnalysisToggleResponse>(
      `/api/video/continuous/${encodeURIComponent(sourceId)}/analysis`,
      {
        ...withContinuousHeaders(options),
        method: "PUT",
        query: { enabled },
        responseKind: "object",
      }
    ),

  stopSession: (
    sourceId: string,
    options?: RequestOptions
  ): Promise<ApiResult<void>> =>
    requestApi<void>(`/api/video/continuous/${encodeURIComponent(sourceId)}`, {
      ...withContinuousHeaders(options),
      method: "DELETE",
      responseKind: "void",
    }),

  getLedgerSettings: (
    options?: RequestOptions
  ): Promise<ApiResult<LedgerSettings>> =>
    requestApi<LedgerSettings>("/api/video/continuous/ledger/settings", {
      ...withContinuousHeaders(options),
      responseKind: "object",
    }),

  listLedgerSessions: (
    params: LedgerSessionListParams = {},
    options?: RequestOptions
  ): Promise<ApiResult<LedgerPage<LedgerSessionMetadata>>> =>
    requestApi<LedgerPage<LedgerSessionMetadata>>(
      "/api/video/continuous/ledger/sessions",
      {
        ...withContinuousHeaders(options),
        query: {
          source: params.source,
          limit: params.limit,
          offset: params.offset,
        },
        responseKind: "object",
      }
    ),

  listLedgerEvents: (
    params: LedgerEventListParams = {},
    options?: RequestOptions
  ): Promise<ApiResult<LedgerPage<LedgerEvent>>> =>
    requestApi<LedgerPage<LedgerEvent>>(
      "/api/video/continuous/ledger/events",
      {
        ...withContinuousHeaders(options),
        query: {
          source: params.source,
          model: params.model,
          event_type: params.event_type,
          since: params.since,
          until: params.until,
          limit: params.limit,
          offset: params.offset,
        },
        responseKind: "object",
      }
    ),

  getLedgerSession: (
    sessionId: string,
    options?: RequestOptions
  ): Promise<ApiResult<LedgerSessionMetadata>> =>
    requestApi<LedgerSessionMetadata>(
      `/api/video/continuous/ledger/sessions/${encodeURIComponent(sessionId)}`,
      {
        ...withContinuousHeaders(options),
        responseKind: "object",
      }
    ),

  getLedgerSessionEvents: (
    sessionId: string,
    params: LedgerSessionEventsParams = {},
    options?: RequestOptions
  ): Promise<ApiResult<LedgerPage<LedgerEvent>>> =>
    requestApi<LedgerPage<LedgerEvent>>(
      `/api/video/continuous/ledger/sessions/${encodeURIComponent(sessionId)}/events`,
      {
        ...withContinuousHeaders(options),
        query: {
          model: params.model,
          event_type: params.event_type,
          since: params.since,
          until: params.until,
          limit: params.limit,
          offset: params.offset,
        },
        responseKind: "object",
      }
    ),

  exportLedgerSession: (
    sessionId: string,
    options?: RequestOptions
  ): Promise<ApiResult<LedgerSessionExport>> =>
    requestApi<LedgerSessionExport>(
      `/api/video/continuous/ledger/sessions/${encodeURIComponent(sessionId)}/export`,
      {
        ...withContinuousHeaders(options),
        responseKind: "object",
      }
    ),

  deleteLedgerSession: (
    sessionId: string,
    options?: RequestOptions
  ): Promise<ApiResult<void>> =>
    requestApi<void>(
      `/api/video/continuous/ledger/sessions/${encodeURIComponent(sessionId)}`,
      {
        ...withContinuousHeaders(options),
        method: "DELETE",
        responseKind: "void",
      }
    ),
};
