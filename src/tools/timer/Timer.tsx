import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Spiral } from "@/components/brand/Spiral";
import { TerminalScreen } from "@/components/brand/TerminalScreen";
import { useAlarms } from "@/hooks/useAlarms";
import { useLiveTitle } from "@/hooks/useBlinkingTitle";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import { ZERO_CLOCK, formatDuration, isRunning, pauseClock, startClock } from "@/lib/clock";
import { MAX_MS, PRESETS_MIN, extendTimer, parseDuration, pauseAtEnd, remaining, sanitizeTimerState, timerStatus, unwindProgress, type TimerState } from "./logic";

const ERROR_TEXT = "use mm:ss, h:mm:ss ou só os minutos (de 00:01 até 23:59:59).";
const STATUS_LABEL = { idle: "PRONTO", running: "RODANDO", paused: "PAUSA", done: "ACABOU ♪" } as const;

/** o aviso de fim não mora aqui: a tela agenda um alarme e o AlarmWatcher faz o título piscar em qualquer página. */
export default function Timer() {
  const [saved, setSaved] = useLocalStorage<unknown>("timer", null);
  const { clock, durationMs } = sanitizeTimerState(saved);
  const [text, setText] = useState(() => formatDuration(durationMs));
  const [error, setError] = useState<string>();
  const alarms = useAlarms();

  const now = useNow(isRunning(clock), 250);
  const status = timerStatus(clock, durationMs, now);
  const left = remaining(clock, durationMs, now);

  const save = (next: TimerState) => setSaved(next);
  const scheduleEnd = (c: TimerState["clock"], d: number) => {
    const t = Date.now();
    alarms.schedule({ id: "timer-fim", owner: "timer", at: t + remaining(c, d, t), message: "⏰ acabou!" });
  };

  // voltou para a página com o timer rodando: garante o alarme a partir do relógio salvo
  useEffect(() => {
    if (status === "running") scheduleEnd(clock, durationMs);
  }, []);

  // chegou ao zero: para o relógio, senão o intervalo continua rodando à toa
  useEffect(() => {
    if (status === "done" && isRunning(clock)) save({ clock: pauseAtEnd(clock, durationMs, Date.now()), durationMs });
  }, [status]);

  const toggle = () => {
    const t = Date.now();
    if (status === "running") {
      save({ clock: pauseClock(clock, t), durationMs });
      alarms.cancel("timer");
      return;
    }
    if (status === "done") return;
    let d = durationMs;
    if (status === "idle") {
      const parsed = parseDuration(text);
      if (parsed === null) return setError(ERROR_TEXT);
      d = parsed;
    }
    const next = startClock(clock, t);
    save({ clock: next, durationMs: d });
    scheduleEnd(next, d);
  };

  const plusMinute = () => {
    const next = extendTimer({ clock, durationMs }, Date.now());
    setText(formatDuration(next.durationMs));
    save(next);
    if (isRunning(next.clock)) scheduleEnd(next.clock, next.durationMs);
  };

  const reset = () => {
    save({ clock: ZERO_CLOCK, durationMs });
    alarms.cancel("timer");
    setText(formatDuration(durationMs));
    setError(undefined);
  };

  const preset = (min: number) => {
    setText(formatDuration(min * 60_000));
    setError(undefined);
    save({ clock: ZERO_CLOCK, durationMs: min * 60_000 });
  };

  const onType = (value: string) => {
    setText(value);
    const parsed = parseDuration(value);
    if (parsed === null) return setError(ERROR_TEXT);
    setError(undefined);
    save({ clock: ZERO_CLOCK, durationMs: parsed });
  };

  useLiveTitle(status === "running" ? `${formatDuration(left, { round: "ceil" })} · timer` : undefined);

  const startLabel = status === "running" ? "pausar" : status === "paused" ? "continuar" : "iniciar";

  return (
    <>
      <TerminalScreen
        topLeft={`// TIMER ${formatDuration(durationMs)}`}
        topRight={STATUS_LABEL[status]}
        bottomLeft="> ./timer">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-12">
          <Spiral direction="unwind" turns={6} progress={unwindProgress(clock, durationMs, now)} clef={status === "done"} />
          <output aria-live="off" className="block font-mono text-3xl tabular-nums text-[#F1EBFF]/75">
            {formatDuration(left, { round: "ceil" })}
          </output>
        </div>
      </TerminalScreen>

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="sm:w-48">
            <TextField label="duração" mono value={text} error={error}
              disabled={status !== "idle"} onChange={(e) => onType(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && toggle()} />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="atalhos de duração">
            {PRESETS_MIN.map((min) => (
              <Button key={min} size="sm" disabled={status !== "idle"} onClick={() => preset(min)}>{min} min</Button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={toggle} disabled={status === "done"}>{startLabel}</Button>
        <Button onClick={plusMinute} disabled={durationMs >= MAX_MS}>+1 min</Button>
        <Button variant="ghost" onClick={reset} disabled={status === "idle"}>zerar</Button>
      </div>
    </>
  );
}
