import { useMemo } from "react";
import { addAlarm, cancelOwner, cancelPending, parseAlarms, type Alarm } from "@/lib/alarms";

const KEY = "spiral:alarmes";

export function loadAlarms(): Alarm[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === null ? [] : parseAlarms(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveAlarms(list: readonly Alarm[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // armazenamento bloqueado: o aviso simplesmente não acontece
  }
}

/** grava direto no navegador, sem estado do React: quem lê a agenda é o AlarmWatcher, acima de todas as páginas. */
export function useAlarms() {
  return useMemo(() => ({
    schedule: (alarm: Alarm) => saveAlarms(addAlarm(loadAlarms(), alarm)),
    cancel: (owner: string) => saveAlarms(cancelOwner(loadAlarms(), owner)),
    cancelPending: (owner: string) => saveAlarms(cancelPending(loadAlarms(), owner, Date.now())),
  }), []);
}
