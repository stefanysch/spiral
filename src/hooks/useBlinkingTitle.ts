import { useEffect, useRef } from "react";

/** os dois hooks dividem o mesmo estado, para o título vivo e o aviso piscando não pisarem um no outro. */

let liveTitle: string | null = null;
let restoreTitle: string | null = null; // título de antes do vivo
let blinking = false;

function endLive() {
  if (liveTitle === null) return;
  liveTitle = null;
  if (!blinking && restoreTitle !== null) document.title = restoreTitle;
  restoreTitle = null;
}

/** recebe o título sem o " · spiral", que é acrescentado aqui. undefined devolve o título normal. */
export function useLiveTitle(title: string | undefined): void {
  useEffect(() => {
    if (!title) {
      endLive();
      return;
    }
    if (liveTitle === null && !blinking) restoreTitle = document.title;
    liveTitle = `${title} · spiral`;
    if (!blinking) document.title = liveTitle;
  }, [title]);

  // ao sair da página o título volta ao normal; o aviso continua pelo AlarmWatcher
  useEffect(() => endLive, []);
}

export function useBlinkingTitle(message: string | null, onStop?: () => void): void {
  const stopRef = useRef(onStop);
  stopRef.current = onStop;

  useEffect(() => {
    if (!message) return;
    blinking = true;
    let base = liveTitle ?? document.title;
    let showMessage = true;

    const tick = () => {
      if (showMessage) {
        // o título pode ter mudado (outra página) desde o último ciclo
        if (document.title !== message) base = liveTitle ?? document.title;
        document.title = message;
      } else {
        document.title = liveTitle ?? base;
      }
      showMessage = !showMessage;
    };

    const stop = () => {
      if (document.visibilityState !== "visible") return;
      cleanup();
      document.title = liveTitle ?? base;
      stopRef.current?.();
    };
    const events = ["pointerdown", "keydown"] as const;
    const cleanup = () => {
      clearInterval(id);
      blinking = false;
      events.forEach((e) => window.removeEventListener(e, stop));
    };

    tick();
    const id = setInterval(tick, 1000);
    events.forEach((e) => window.addEventListener(e, stop));
    return () => {
      cleanup();
      document.title = liveTitle ?? base;
    };
  }, [message]);
}
