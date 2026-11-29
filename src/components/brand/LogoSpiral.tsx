import type { CSSProperties } from "react";
import { coilPath } from "@/lib/spiral";

const PATH = coilPath(14);

/** a cobrinha: três traços terminando no mesmo ponto, o mais longo é o mais apagado, para o rabo sumir aos poucos. */
const SNAKE = [
  { length: 0.16, opacity: 0.22 },
  { length: 0.09, opacity: 0.5 },
  { length: 0.04, opacity: 1 },
] as const;

type LogoSpiralProps = {
  /** quanto da fase já passou, de 0 a 1: aparece como um rastro bem apagado */
  progress: number;
  /** a cobrinha desliza enquanto roda e fica parada quando pausa */
  running: boolean;
  /** muda a cada fase e reinicia a animação */
  phaseKey: string;
  stroke?: string;
  size?: number;
};

/** a espiral da logo (semicírculos, traço e vão iguais) com uma cobrinha deslizando pelo caminho. */
export function LogoSpiral({ progress, running, phaseKey, stroke = "var(--spiral-brand)", size = 240 }: LogoSpiralProps) {
  const passed = Math.min(1, Math.max(0, progress));

  return (
    <div key={phaseKey} className="animate-coil-in shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="-14.5 -15.5 31 31" width={size} height={size} aria-hidden="true"
        style={{ filter: "drop-shadow(0 0 2px var(--spiral-glow))" }}>
        <path d={PATH} fill="none" stroke="var(--spiral-border)" strokeWidth={1} />
        <path d={PATH} pathLength={1} fill="none" stroke={stroke} strokeOpacity={0.35} strokeWidth={1}
          strokeDasharray={`${passed} 2`} style={{ transition: "stroke-dasharray 0.25s linear" }} />
        {SNAKE.map((part) => (
          <path key={part.length} d={PATH} pathLength={1} fill="none" stroke={stroke} strokeOpacity={part.opacity} strokeWidth={1}
            strokeDasharray={`${part.length} 2`} className="animate-coil-glide motion-reduce:animate-none"
            style={{ "--l": part.length, animationPlayState: running ? "running" : "paused" } as CSSProperties} />
        ))}
      </svg>
    </div>
  );
}
