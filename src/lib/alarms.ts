export type Alarm = {
  id: string;
  at: number;
  message: string;
  /** slug da ferramenta que agendou */
  owner: string;
};

export function addAlarm(list: readonly Alarm[], alarm: Alarm): Alarm[] {
  return [...list.filter((a) => a.id !== alarm.id), alarm];
}

export function cancelOwner(list: readonly Alarm[], owner: string): Alarm[] {
  return list.filter((a) => a.owner !== owner);
}

export function splitDue(list: readonly Alarm[], now: number): { due: Alarm[]; pending: Alarm[] } {
  return {
    due: list.filter((a) => a.at <= now),
    pending: list.filter((a) => a.at > now),
  };
}

/** entre vários vencidos, só o mais recente merece avisar. */
export function latestDue(due: readonly Alarm[]): Alarm | undefined {
  return due.reduce<Alarm | undefined>((best, a) => (best === undefined || a.at > best.at ? a : best), undefined);
}

function isAlarm(x: unknown): x is Alarm {
  if (typeof x !== "object" || x === null) return false;
  const a = x as Record<string, unknown>;
  return typeof a.id === "string" && typeof a.message === "string" && typeof a.owner === "string"
    && typeof a.at === "number" && Number.isFinite(a.at);
}

export function parseAlarms(raw: unknown): Alarm[] {
  return Array.isArray(raw) ? raw.filter(isAlarm) : [];
}

/** cancela só os alarmes futuros do dono: os já vencidos ficam para o vigia avisar. */
export function cancelPending(list: readonly Alarm[], owner: string, now: number): Alarm[] {
  return list.filter((a) => a.owner !== owner || a.at <= now);
}
