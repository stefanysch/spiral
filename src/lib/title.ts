export type TitleState = {
  /** título da página atual, ex.: "timer · spiral" */
  page: string | null;
  /** título com o tempo que uma ferramenta mostra enquanto roda */
  live: string | null;
  /** aviso que pisca, ex.: "⏰ acabou!" */
  message: string | null;
  showMessage: boolean;
};

/** o título é sempre recalculado destas quatro fontes, então nenhum aviso deixa um título velho para trás. */
export function computeTitle(state: TitleState): string {
  if (state.message !== null && state.showMessage) return state.message;
  return state.live ?? state.page ?? "spiral";
}
