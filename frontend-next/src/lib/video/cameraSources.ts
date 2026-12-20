import type {
  CameraSourceKind,
  ContinuousVideoSourceKind,
} from "@/lib/api/types";

export interface EmulatorFaultConfig {
  delay_ms: number;
  drop_every: number;
  disconnect_after: number;
}

export const DEFAULT_EMULATOR_CONFIG: EmulatorFaultConfig = {
  delay_ms: 0,
  drop_every: 0,
  disconnect_after: 0,
};

export const EMULATOR_LIMITS = {
  delay_ms: { min: 0, max: 2000 },
  drop_every: { min: 0, max: 1000 },
  disconnect_after: { min: 0, max: 10000 },
} as const;

export type CameraSourceVerificationStatus =
  | "VERIFIED"
  | "EMULATED"
  | "UNVERIFIED";

export interface CameraSourceDescriptor {
  kind: CameraSourceKind;
  label: string;
  description: string;
  badge: "EMULATED" | "UNVERIFIED" | null;
  verificationStatus: CameraSourceVerificationStatus;
  connectable: boolean;
  requiresFileUpload: boolean;
  supportsFaultControls: boolean;
  disabledReason: string | null;
}

export const CAMERA_SOURCE_CATALOG: Record<
  CameraSourceKind,
  CameraSourceDescriptor
> = {
  recorded: {
    kind: "recorded",
    label: "Recorded Video",
    description:
      "Stream a local MP4 or WebM recording through the continuous analysis pipeline.",
    badge: null,
    verificationStatus: "VERIFIED",
    connectable: true,
    requiresFileUpload: true,
    supportsFaultControls: false,
    disabledReason: null,
  },
  webcam: {
    kind: "webcam",
    label: "Local Webcam",
    description:
      "Capture live frames from a local camera when enabled on the development backend.",
    badge: null,
    verificationStatus: "VERIFIED",
    connectable: true,
    requiresFileUpload: false,
    supportsFaultControls: false,
    disabledReason: null,
  },
  emulated: {
    kind: "emulated",
    label: "Emulated Drone",
    description:
      "Loopback drone-video emulator replaying recorded footage with configurable transport faults.",
    badge: "EMULATED",
    verificationStatus: "EMULATED",
    connectable: true,
    requiresFileUpload: true,
    supportsFaultControls: true,
    disabledReason: null,
  },
  physical_drone: {
    kind: "physical_drone",
    label: "Physical Drone",
    description:
      "External drone camera transport adapter (hardware integration pending verification).",
    badge: "UNVERIFIED",
    verificationStatus: "UNVERIFIED",
    connectable: false,
    requiresFileUpload: false,
    supportsFaultControls: false,
    disabledReason:
      "Physical drone camera hardware and video transport are unverified; connection is disabled.",
  },
};

export function getCameraSourceDescriptor(
  kind: CameraSourceKind
): CameraSourceDescriptor {
  return CAMERA_SOURCE_CATALOG[kind];
}

export function isBackendContinuousSource(
  kind: CameraSourceKind
): kind is ContinuousVideoSourceKind {
  return kind === "recorded" || kind === "webcam" || kind === "emulated";
}

export function canConnectCameraSource(
  kind: CameraSourceKind
): { allowed: true } | { allowed: false; reason: string } {
  const descriptor = CAMERA_SOURCE_CATALOG[kind];
  if (!descriptor.connectable) {
    return {
      allowed: false,
      reason:
        descriptor.disabledReason ??
        "This camera source is unverified and cannot connect.",
    };
  }
  return { allowed: true };
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function sanitizeEmulatorConfig(
  config: Partial<EmulatorFaultConfig> = {}
): EmulatorFaultConfig {
  return {
    delay_ms: clampInt(
      config.delay_ms ?? DEFAULT_EMULATOR_CONFIG.delay_ms,
      EMULATOR_LIMITS.delay_ms.min,
      EMULATOR_LIMITS.delay_ms.max
    ),
    drop_every: clampInt(
      config.drop_every ?? DEFAULT_EMULATOR_CONFIG.drop_every,
      EMULATOR_LIMITS.drop_every.min,
      EMULATOR_LIMITS.drop_every.max
    ),
    disconnect_after: clampInt(
      config.disconnect_after ?? DEFAULT_EMULATOR_CONFIG.disconnect_after,
      EMULATOR_LIMITS.disconnect_after.min,
      EMULATOR_LIMITS.disconnect_after.max
    ),
  };
}
