"use client";

interface CelestialBackdropProps {
  /** Attenuated behind operational workspaces so data remains primary. */
  subdued?: boolean;
}

interface StarPoint {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
  tint: "soft" | "ice";
}

const STARS: readonly StarPoint[] = [
  { cx: 92, cy: 118, r: 1.0, opacity: 0.34, tint: "soft" },
  { cx: 188, cy: 76, r: 1.3, opacity: 0.44, tint: "ice" },
  { cx: 264, cy: 152, r: 0.9, opacity: 0.26, tint: "soft" },
  { cx: 342, cy: 94, r: 1.1, opacity: 0.38, tint: "soft" },
  { cx: 418, cy: 178, r: 0.85, opacity: 0.22, tint: "ice" },
  { cx: 526, cy: 62, r: 1.2, opacity: 0.36, tint: "soft" },
  { cx: 612, cy: 136, r: 0.95, opacity: 0.24, tint: "soft" },
  { cx: 716, cy: 84, r: 1.4, opacity: 0.46, tint: "ice" },
  { cx: 834, cy: 52, r: 0.9, opacity: 0.28, tint: "soft" },
  { cx: 944, cy: 122, r: 1.1, opacity: 0.34, tint: "ice" },
  { cx: 1038, cy: 74, r: 1.35, opacity: 0.42, tint: "soft" },
  { cx: 1142, cy: 148, r: 0.95, opacity: 0.28, tint: "ice" },
  { cx: 1236, cy: 88, r: 1.25, opacity: 0.4, tint: "soft" },
  { cx: 1344, cy: 164, r: 0.9, opacity: 0.24, tint: "soft" },
  { cx: 144, cy: 274, r: 0.85, opacity: 0.22, tint: "soft" },
  { cx: 298, cy: 244, r: 1.05, opacity: 0.3, tint: "ice" },
  { cx: 484, cy: 232, r: 0.9, opacity: 0.2, tint: "soft" },
  { cx: 988, cy: 246, r: 1.0, opacity: 0.28, tint: "ice" },
  { cx: 1196, cy: 228, r: 1.15, opacity: 0.32, tint: "soft" },
  { cx: 1372, cy: 286, r: 0.9, opacity: 0.22, tint: "ice" },
  { cx: 76, cy: 486, r: 0.9, opacity: 0.2, tint: "soft" },
  { cx: 214, cy: 612, r: 1.1, opacity: 0.26, tint: "ice" },
  { cx: 1288, cy: 544, r: 1.0, opacity: 0.24, tint: "soft" },
  { cx: 1368, cy: 672, r: 1.2, opacity: 0.3, tint: "ice" },
  { cx: 386, cy: 742, r: 0.9, opacity: 0.2, tint: "soft" },
  { cx: 1094, cy: 764, r: 1.0, opacity: 0.24, tint: "ice" },
];

const CONSTELLATION_SEGMENTS: readonly [number, number, number, number][] = [
  // Left upper celestial arc
  [92, 118, 188, 76],
  [188, 76, 264, 152],
  [264, 152, 342, 94],
  // Right upper celestial arc
  [1038, 74, 1142, 148],
  [1142, 148, 1236, 88],
  [1236, 88, 1344, 164],
];

/**
 * Restrained deep-space starfield and subtle constellation geometry.
 * Designed as an understated 70% deep-space / 30% aerospace-blue backdrop.
 */
export function CelestialBackdrop({ subdued = false }: CelestialBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden transition-opacity duration-500 ${
        subdued ? "opacity-45" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(ellipse 82% 58% at 50% 18%, rgba(23, 59, 92, 0.24) 0%, rgba(11, 16, 24, 0.92) 56%, #080A0D 100%)",
      }}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        {/* Subtle constellation lines */}
        <g stroke="#83B9DC" strokeWidth="0.65" strokeOpacity="0.14">
          {CONSTELLATION_SEGMENTS.map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </g>

        {/* Sparse stars */}
        {STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.cx}
            cy={star.cy}
            r={star.r}
            fill={star.tint === "ice" ? "#B3D6EE" : "#E7EBEF"}
            fillOpacity={star.opacity}
          />
        ))}
      </svg>
    </div>
  );
}
