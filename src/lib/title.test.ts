import { describe, expect, it } from "vitest";
import { computeTitle, type TitleState } from "./title";

const base: TitleState = { page: null, live: null, message: null, showMessage: false };

describe("computeTitle", () => {
  it("sem nada definido, é só spiral", () => {
    expect(computeTitle(base)).toBe("spiral");
  });

  it("usa o título da página", () => {
    expect(computeTitle({ ...base, page: "timer · spiral" })).toBe("timer · spiral");
  });

  it("o título vivo vale mais que o da página", () => {
    expect(computeTitle({ ...base, page: "timer · spiral", live: "04:12 · timer · spiral" })).toBe("04:12 · timer · spiral");
  });

  it("com aviso, alterna entre a mensagem e o título de base", () => {
    const s = { ...base, page: "timer · spiral", message: "⏰ acabou!" };
    expect(computeTitle({ ...s, showMessage: true })).toBe("⏰ acabou!");
    expect(computeTitle({ ...s, showMessage: false })).toBe("timer · spiral");
  });

  it("se a página muda durante o aviso, o título de base acompanha", () => {
    const s = { ...base, message: "⏰ acabou!", showMessage: false };
    expect(computeTitle({ ...s, page: "timer · spiral" })).toBe("timer · spiral");
    expect(computeTitle({ ...s, page: "cronômetro · spiral" })).toBe("cronômetro · spiral");
  });

  it("quando o título vivo some, volta ao da página", () => {
    expect(computeTitle({ ...base, page: "timer · spiral", live: null })).toBe("timer · spiral");
  });

  it("sem mensagem definida, showMessage não escreve nada vazio", () => {
    expect(computeTitle({ ...base, page: "x · spiral", showMessage: true })).toBe("x · spiral");
  });
});
