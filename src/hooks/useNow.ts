import { useEffect, useState } from "react";

/** Date.now() atualizado a cada everyMs enquanto active. só serve para redesenhar: a conta do tempo vem de lib/clock. */
export function useNow(active: boolean, everyMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [active, everyMs]);
  return now;
}
