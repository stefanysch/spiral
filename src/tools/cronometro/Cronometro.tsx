import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Spiral } from "@/components/brand/Spiral";
import { TerminalScreen } from "@/components/brand/TerminalScreen";
import { useLiveTitle } from "@/hooks/useBlinkingTitle";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import { ZERO_CLOCK, elapsed, formatDuration, isRunning, pauseClock, startClock } from "@/lib/clock";
import { addLap, formatLaps, lapExtremes, sanitizeCronState, sulco, windProgress, type CronState } from "./logic";

/** com o foco no menu lateral ou em outro lugar fora da página, as teclas não são do cronômetro */
function inContent(target: EventTarget | null): boolean {
  return target === document.body || (target instanceof Element && target.closest("#conteudo") !== null);
}

function typingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export default function Cronometro() {
  const [saved, setSaved] = useLocalStorage<unknown>("cronometro", null);
  const { clock, laps } = sanitizeCronState(saved);
  const running = isRunning(clock);
  const now = useNow(running, 40);
  const ms = elapsed(clock, now);
  const { fastest, slowest } = lapExtremes(laps);

  const save = (next: CronState) => setSaved(next);
  const toggle = () => {
    const t = Date.now();
    save({ clock: running ? pauseClock(clock, t) : startClock(clock, t), laps });
  };
  const lap = () => {
    if (running) save({ clock, laps: addLap(laps, elapsed(clock, Date.now())) });
  };
  const reset = () => save({ clock: ZERO_CLOCK, laps: [] });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !inContent(e.target) || typingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const onButton = e.target instanceof HTMLButtonElement;
      if (e.key === " " && !onButton) {
        e.preventDefault();
        toggle();
      } else if (e.key.toLowerCase() === "v") {
        lap();
      } else if (e.key === "Escape") {
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useLiveTitle(running ? `${formatDuration(ms)} · cronômetro` : undefined);

  const startLabel = running ? "pausar" : ms > 0 ? "continuar" : "iniciar";

  return (
    <>
      <TerminalScreen
        topLeft={running ? "REC ● 33⅓ RPM" : "PAUSA ‖"}
        topRight={`SULCO ${sulco(ms)}`}
        bottomLeft="> ./cronometro">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-12">
          <Spiral direction="wind" turns={10} progress={windProgress(ms)} />
          <output aria-live="off" className="block font-mono text-3xl tabular-nums text-[#F1EBFF]/75">
            {formatDuration(ms, { centis: true })}
          </output>
        </div>
      </TerminalScreen>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={toggle}>{startLabel}</Button>
        <Button onClick={lap} disabled={!running}>volta</Button>
        <Button variant="ghost" onClick={reset} disabled={ms === 0 && laps.length === 0}>zerar</Button>
        <p className="font-mono text-xs text-muted">espaço inicia e pausa · v volta · esc zera</p>
      </div>

      {laps.length > 0 && (
        <section aria-label="voltas" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-sans text-sm font-medium tracking-normal">voltas</h2>
            <CopyButton value={formatLaps(laps)} size="sm" />
          </div>
          <ol className="flex flex-col gap-1 font-mono text-sm tabular-nums">
            {[...laps].reverse().map((l) => (
              <li key={l.n} className="grid grid-cols-[2.5rem_1fr_1fr_auto] items-center gap-3">
                <span className="text-muted">{String(l.n).padStart(2, "0")}</span>
                <span>{formatDuration(l.lapMs, { centis: true })}</span>
                <span className="text-muted">{formatDuration(l.totalMs, { centis: true })}</span>
                <span className="text-xs text-muted">{l.n === fastest ? "mais rápida" : l.n === slowest ? "mais lenta" : ""}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
