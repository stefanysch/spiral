import { useMemo, type ReactNode } from "react";
import { spiralPath } from "@/lib/spiral";
import { CLEF_INNER } from "./paths";

type SpiralProps = {
  progress: number;
  /** "wind" cresce do centro para fora; "unwind" some a partir do centro */
  direction: "wind" | "unwind";
  turns: number;
  size?: number;
  stroke?: string;
  clef?: boolean;
  children?: ReactNode;
};

const RADIUS = 132;

export function Spiral({ progress, direction, turns, size = 280, stroke = "var(--spiral-brand)", clef = false, children }: SpiralProps) {
  const ghost = useMemo(() => spiralPath(turns, RADIUS, 0, 1), [turns]);
  const p = Math.min(1, Math.max(0, progress));
  const live = direction === "wind" ? spiralPath(turns, RADIUS, 0, p) : spiralPath(turns, RADIUS, 1 - p, 1);

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="-140 -140 280 280" width={size} height={size} className="absolute inset-0" aria-hidden="true">
        <path d={ghost} fill="none" stroke="var(--spiral-border)" strokeWidth={1.2} />
        <path d={live} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 4px var(--spiral-glow))" }} />
        {clef && (
          <g className="animate-spiral-clef" color="#F1EBFF">
            <g transform="translate(0 -62) scale(4)" dangerouslySetInnerHTML={{ __html: CLEF_INNER }} />
          </g>
        )}
      </svg>
      <div className="relative z-10 text-center">{children}</div>
    </div>
  );
}
