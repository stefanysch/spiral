import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { LogoSpiral } from "@/components/brand/LogoSpiral";
import { TerminalScreen } from "@/components/brand/TerminalScreen";
import { useAlarms } from "@/hooks/useAlarms";
import { useLiveTitle } from "@/hooks/useBlinkingTitle";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import { elapsed, formatDuration, isRunning, pauseClock, startClock } from "@/lib/clock";
import {
  LIMITS, advanceTo, doneTracks, hudRight, initialState, isIdle, parseBounded, sanitizeConfig,
  sanitizePomoState, skipPhase, upcomingSwitches, type Phase, type PomoConfig, type PomoState,
} from "./logic";

const FIELDS = [
  { key: "focusMin", label: "foco (min)", ...LIMITS.minutes },
  { key: "shortMin", label: "pausa curta (min)", ...LIMITS.minutes },
  { key: "longMin", label: "pausa longa (min)", ...LIMITS.minutes },
  { key: "tracks", label: "faixas por lado", ...LIMITS.tracks },
] as const;

const PHASE_WORD: Record<Phase, string> = { focus: "foco", short: "pausa", long: "pausa longa" };
const FOCUS_COLOR = "var(--spiral-brand)";
const BREAK_COLOR = "#2BF0FF";

/** o aviso de troca de fase não mora aqui: a tela agenda alarmes e o AlarmWatcher faz o título piscar em qualquer página. */
export default function Pomodoro() {
  const [savedConfig, setSavedConfig] = useLocalStorage<unknown>("pomodoro-config", null);
  const config = sanitizeConfig(savedConfig);
  const [savedState, setSavedState] = useLocalStorage<unknown>("pomodoro", null);
  const stored = sanitizePomoState(savedState, config);
  const state = isIdle(stored) ? initialState(config) : stored;
  const running = isRunning(state.clock);
  const alarms = useAlarms();

  const [texts, setTexts] = useState<Record<keyof PomoConfig, string>>(() => ({
    focusMin: String(config.focusMin), shortMin: String(config.shortMin),
    longMin: String(config.longMin), tracks: String(config.tracks),
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof PomoConfig, string>>>({});

  const now = useNow(running, 250);
  const { state: view, switches } = advanceTo(state, config, now);
  const left = Math.max(0, view.phaseMs - elapsed(view.clock, now));
  const accent = view.phase === "focus" ? FOCUS_COLOR : BREAK_COLOR;

  const syncAlarms = (s: PomoState, cfg: PomoConfig) => {
    alarms.cancelPending("pomodoro");
    upcomingSwitches(s, cfg).forEach((sw) =>
      alarms.schedule({ id: `pomodoro-${sw.at}`, owner: "pomodoro", at: sw.at, message: sw.message }));
  };

  // passou de fase sozinho: grava a nova fase e renova os alarmes
  useEffect(() => {
    if (switches.length === 0) return;
    setSavedState(view);
    syncAlarms(view, config);
  });

  // voltou para a página com o pomodoro rodando: garante os alarmes a partir do relógio salvo
  useEffect(() => {
    if (running) syncAlarms(view, config);
  }, []);

  const toggle = () => {
    const t = Date.now();
    const cur = advanceTo(state, config, t).state;
    if (running) {
      setSavedState({ ...cur, clock: pauseClock(cur.clock, t) });
      alarms.cancel("pomodoro");
      return;
    }
    const next = { ...cur, clock: startClock(cur.clock, t) };
    setSavedState(next);
    syncAlarms(next, config);
  };

  const skip = () => {
    const t = Date.now();
    const next = skipPhase(advanceTo(state, config, t).state, config, t);
    setSavedState(next);
    if (isRunning(next.clock)) syncAlarms(next, config);
    else alarms.cancel("pomodoro");
  };

  const reset = () => {
    setSavedState(initialState(config));
    alarms.cancel("pomodoro");
  };

  const onField = (key: keyof PomoConfig, min: number, max: number, value: string) => {
    setTexts((prev) => ({ ...prev, [key]: value }));
    const n = parseBounded(value, min, max);
    if (n === null) {
      setErrors((prev) => ({ ...prev, [key]: `use um número de ${min} a ${max}.` }));
      return;
    }
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    const next = { ...config, [key]: n };
    setSavedConfig(next);
    if (running) syncAlarms(view, next);
  };

  useLiveTitle(running ? `${view.phase === "focus" ? "▶" : "☕"} ${formatDuration(left, { round: "ceil" })} · pomodoro` : undefined);

  const done = doneTracks(view, config);
  const startLabel = running ? "pausar" : isIdle(state) ? "iniciar" : "continuar";

  return (
    <>
      <TerminalScreen topLeft="// POMODORO" topRight={hudRight(view, config)} bottomLeft={`> ${PHASE_WORD[view.phase]}`}>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-12">
          <LogoSpiral progress={1 - left / view.phaseMs} running={running} phaseKey={`${view.phase}-${view.track}`} stroke={accent} />
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <output aria-live="off" className="block font-mono text-3xl tabular-nums text-[#F1EBFF]/75">
              {formatDuration(left, { round: "ceil" })}
            </output>
            <div role="img" aria-label={`${done} de ${config.tracks} faixas concluídas`} className="flex gap-1.5">
              {Array.from({ length: config.tracks }, (_, i) => (
                <i key={i} className="size-2 rounded-full border"
                  style={i < done ? { background: accent, borderColor: accent } : { borderColor: accent, opacity: 0.5 }} />
              ))}
            </div>
          </div>
        </div>
      </TerminalScreen>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={toggle}>{startLabel}</Button>
        <Button onClick={skip} disabled={isIdle(state)}>pular fase</Button>
        <Button variant="ghost" onClick={reset} disabled={isIdle(state)}>zerar</Button>
      </div>

      <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-4">
        {FIELDS.map((f) => (
          <TextField key={f.key} label={f.label} mono inputMode="numeric" value={texts[f.key]} error={errors[f.key]}
            onChange={(e) => onField(f.key, f.min, f.max, e.target.value)} />
        ))}
      </div>
    </>
  );
}
