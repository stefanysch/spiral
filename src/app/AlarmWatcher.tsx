import { useEffect, useState } from "react";
import { latestDue, splitDue } from "@/lib/alarms";
import { loadAlarms, saveAlarms } from "@/hooks/useAlarms";
import { useBlinkingTitle } from "@/hooks/useBlinkingTitle";

/**
 * montado uma vez, acima das rotas, para o aviso funcionar em qualquer página.
 * se vários alarmes venceram (site fechado por horas), pisca uma vez só, com o mais recente.
 */
export function AlarmWatcher() {
  const [message, setMessage] = useState<string | null>(null);
  useBlinkingTitle(message, () => setMessage(null));

  useEffect(() => {
    const check = () => {
      const { due, pending } = splitDue(loadAlarms(), Date.now());
      if (due.length === 0) return;
      saveAlarms(pending);
      const latest = latestDue(due);
      if (latest) setMessage(latest.message);
    };
    check();
    const id = setInterval(check, 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return null;
}
