import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "@/lib/store";

function makeUserExport(name: string, id?: string) {
  return {
    schema: "polla-2026-user-v1",
    exportedAt: "2026-04-20T12:00:00.000Z",
    user: {
      id: id ?? "u_test_" + name.toLowerCase(),
      name,
      matchPredictions: {
        "A-1": { score_a: 2, score_b: 1 },
      },
      groupPredictions: {
        A: { first: "Argentina", second: "México" },
      },
    },
  };
}

function seedUser(name: string, id?: string) {
  const state = useAppStore.getState();
  const newId = id ?? state.addUser(name);
  return newId;
}

describe("importUserPredictions", () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  it("rechaza payload con schema inválido", () => {
    const res = useAppStore.getState().importUserPredictions({ schema: "otro" });
    expect(res.ok).toBe(false);
  });

  it("rechaza payload malformado (sin campo user)", () => {
    const res = useAppStore.getState().importUserPredictions({
      schema: "polla-2026-user-v1",
      exportedAt: "2026-04-20",
    });
    expect(res.ok).toBe(false);
  });

  it("agrega un usuario nuevo si no existe coincidencia", () => {
    const before = useAppStore.getState().users.length;
    const payload = makeUserExport("Nuevo Jugador", "u_new_1");
    const res = useAppStore.getState().importUserPredictions(payload);
    expect(res.ok).toBe(true);
    const after = useAppStore.getState().users;
    expect(after.length).toBe(before + 1);
    const added = after.find((u) => u.id === "u_new_1");
    expect(added?.name).toBe("Nuevo Jugador");
    expect(added?.matchPredictions["A-1"]).toEqual({ score_a: 2, score_b: 1 });
  });

  it("actualiza el usuario existente cuando coincide por id", () => {
    const id = seedUser("Existente");
    // overwrite con un id que matchea
    const payload = makeUserExport("Renombrado", id);
    const res = useAppStore.getState().importUserPredictions(payload);
    expect(res.ok).toBe(true);
    const users = useAppStore.getState().users;
    expect(users.length).toBe(1);
    expect(users[0].name).toBe("Renombrado");
    expect(users[0].matchPredictions["A-1"]).toEqual({ score_a: 2, score_b: 1 });
  });

  it("actualiza por name case-insensitive cuando id no matchea", () => {
    seedUser("María Gomez");
    const payload = makeUserExport("MARÍA GOMEZ", "u_external_id");
    const res = useAppStore.getState().importUserPredictions(payload);
    expect(res.ok).toBe(true);
    const users = useAppStore.getState().users;
    expect(users.length).toBe(1);
    expect(users[0].name).toBe("MARÍA GOMEZ");
    expect(users[0].matchPredictions["A-1"]).toEqual({ score_a: 2, score_b: 1 });
  });

  it("no afecta a otros usuarios al importar", () => {
    const id1 = seedUser("Alpha");
    seedUser("Beta");
    const payload = makeUserExport("Alpha", id1);
    useAppStore.getState().importUserPredictions(payload);
    const users = useAppStore.getState().users;
    expect(users.length).toBe(2);
    const beta = users.find((u) => u.name === "Beta");
    expect(beta?.matchPredictions).toEqual({});
  });

  it("devuelve el nombre del usuario importado en ok", () => {
    const payload = makeUserExport("Carlos", "u_c");
    const res = useAppStore.getState().importUserPredictions(payload);
    expect(res).toEqual({ ok: true, userName: "Carlos" });
  });
});
