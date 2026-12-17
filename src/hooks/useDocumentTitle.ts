import { useEffect } from "react";
import { setPageTitle } from "./useBlinkingTitle";

/** muda o título da aba: "Cara ou coroa · spiral". */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    setPageTitle(title ? `${title} · spiral` : "spiral");
  }, [title]);
}
