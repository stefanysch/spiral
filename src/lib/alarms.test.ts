import { describe, expect, it } from "vitest";
import { addAlarm, cancelOwner, cancelPending, latestDue, parseAlarms, splitDue, type Alarm } from "./alarms";

const alarm = (id: string, at: number, owner = "timer", message = "⏰ acabou!"): Alarm => ({ id, at, message, owner });

describe("addAlarm", () => {
  it("um alarme com o mesmo id substitui o anterior em vez de duplicar", () => {
    const list = addAlarm([alarm("a", 100)], alarm("a", 200));
    expect(list).toEqual([alarm("a", 200)]);
  });

  it("alarmes de ids diferentes convivem", () => {
    expect(addAlarm([alarm("a", 100)], alarm("b", 200))).toHaveLength(2);
  });
});

describe("cancelOwner", () => {
  it("remove só os alarmes do dono pedido", () => {
    const list = [alarm("a", 1, "timer"), alarm("b", 2, "pomodoro"), alarm("c", 3, "timer")];
    expect(cancelOwner(list, "timer")).toEqual([alarm("b", 2, "pomodoro")]);
  });
});

describe("splitDue", () => {
  it("at igual a now já conta como vencido e a ordem dos pendentes se mantém", () => {
    const list = [alarm("a", 50), alarm("b", 100), alarm("c", 300), alarm("d", 200)];
    const { due, pending } = splitDue(list, 100);
    expect(due.map((a) => a.id)).toEqual(["a", "b"]);
    expect(pending.map((a) => a.id)).toEqual(["c", "d"]);
  });
});

describe("vários alarmes vencidos de uma vez", () => {
  it("latestDue escolhe o de maior at e a agenda restante não repete", () => {
    const list = [alarm("a", 10), alarm("b", 30), alarm("c", 20)];
    const { due, pending } = splitDue(list, 1000);
    expect(latestDue(due)?.id).toBe("b");
    expect(splitDue(pending, 2000).due).toEqual([]);
  });

  it("sem vencidos não há o que piscar", () => {
    expect(latestDue([])).toBeUndefined();
  });
});

describe("parseAlarms", () => {
  it("lixo vira lista vazia", () => {
    for (const raw of [null, "x", {}, 42, undefined]) expect(parseAlarms(raw)).toEqual([]);
  });

  it("descarta itens inválidos e mantém os válidos", () => {
    const good = alarm("ok", 5);
    expect(parseAlarms([{ id: 1 }, good, null, { id: "x", at: "5", message: "m", owner: "o" }])).toEqual([good]);
  });
});

describe("cancelPending", () => {
  it("cancela só os alarmes futuros do dono e deixa os vencidos para o vigia avisar", () => {
    const list = [alarm("a", 10, "pomodoro"), alarm("b", 50, "pomodoro"), alarm("c", 60, "timer")];
    expect(cancelPending(list, "pomodoro", 20).map((x) => x.id)).toEqual(["a", "c"]);
  });
});
