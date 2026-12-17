import { useEffect, useRef } from "react";
import { computeTitle, type TitleState } from "@/lib/title";

const state: TitleState = { page: null, live: null, message: null, showMessage: false };

function apply() {
  document.title = computeTitle(state);
}

/** chamado pelo useDocumentTitle: o título da página atual. */
export function setPageTitle(title: string): void {
  state.page = title;
  apply();
}

/** recebe o título sem o " · spiral", que é acrescentado aqui. undefined volta ao título da página. */
export function useLiveTitle(title: string | undefined): void {
  useEffect(() => {
    state.live = title ? `${title} · spiral` : null;
    apply();
  }, [title]);

  useEffect(() => () => {
    state.live = null;
    apply();
  }, []);
}

/** a mensagem alterna a cada 1 s com o título normal; para na primeira interação com a aba visível. */
export function useBlinkingTitle(message: string | null, onStop?: () => void): void {
  const stopRef = useRef(onStop);
  stopRef.current = onStop;

  useEffect(() => {
    if (!message) return;
    state.message = message;
    state.showMessage = true;
    apply();

    const id = setInterval(() => {
      state.showMessage = !state.showMessage;
      apply();
    }, 1000);
    const stop = () => {
      if (document.visibilityState === "visible") stopRef.current?.();
    };
    window.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);

    return () => {
      clearInterval(id);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("keydown", stop);
      state.message = null;
      state.showMessage = false;
      apply();
    };
  }, [message]);
}
