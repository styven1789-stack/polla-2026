import { describe, it, expect } from "vitest";
import {
  scoreMatchPrediction,
  resolveGroupStandings,
  scoreGroupPrediction,
} from "@/lib/scoring";
import type { Group, Match } from "@/lib/types";

function makeMatch(partial: Partial<Match> & Pick<Match, "id" | "groupId" | "home" | "away">): Match {
  return {
    status: "finished",
    live_score_a: null,
    live_score_b: null,
    final_score_a: null,
    final_score_b: null,
    ...partial,
  };
}

describe("scoreMatchPrediction", () => {
  it("devuelve 5 cuando el marcador es exacto", () => {
    expect(scoreMatchPrediction({ score_a: 2, score_b: 1 }, 2, 1)).toBe(5);
  });

  it("devuelve 5 en empate exacto", () => {
    expect(scoreMatchPrediction({ score_a: 0, score_b: 0 }, 0, 0)).toBe(5);
  });

  it("devuelve 4 cuando coincide tendencia y diferencia (no exacto)", () => {
    expect(scoreMatchPrediction({ score_a: 2, score_b: 1 }, 3, 2)).toBe(4);
  });

  it("devuelve 2 cuando sólo coincide tendencia local", () => {
    expect(scoreMatchPrediction({ score_a: 3, score_b: 1 }, 1, 0)).toBe(2);
  });

  it("devuelve 2 cuando sólo coincide tendencia visitante", () => {
    expect(scoreMatchPrediction({ score_a: 0, score_b: 2 }, 1, 4)).toBe(2);
  });

  it("devuelve 0 cuando la tendencia es opuesta", () => {
    expect(scoreMatchPrediction({ score_a: 2, score_b: 1 }, 1, 2)).toBe(0);
  });

  it("devuelve 0 si predice empate y gana alguno", () => {
    expect(scoreMatchPrediction({ score_a: 1, score_b: 1 }, 2, 1)).toBe(0);
  });

  it("devuelve 0 si predice victoria y hay empate", () => {
    expect(scoreMatchPrediction({ score_a: 2, score_b: 0 }, 1, 1)).toBe(0);
  });

  it("no suma cuando no hay predicción", () => {
    expect(scoreMatchPrediction(undefined, 1, 0)).toBe(0);
  });

  it("no suma cuando el marcador real es nulo", () => {
    expect(scoreMatchPrediction({ score_a: 1, score_b: 0 }, null, null)).toBe(0);
    expect(scoreMatchPrediction({ score_a: 1, score_b: 0 }, 1, null)).toBe(0);
    expect(scoreMatchPrediction({ score_a: 1, score_b: 0 }, null, 0)).toBe(0);
  });

  it("no degrada 5 a 4 por la misma diferencia", () => {
    expect(scoreMatchPrediction({ score_a: 1, score_b: 0 }, 1, 0)).toBe(5);
  });
});

describe("resolveGroupStandings", () => {
  const group: Group = {
    id: "A",
    teams: ["ARG", "BRA", "COL", "URU"],
    match_count: 6,
    is_locked: true,
  };

  it("ordena por puntos desc", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", groupId: "A", home: "ARG", away: "BRA", final_score_a: 2, final_score_b: 0 }),
      makeMatch({ id: "2", groupId: "A", home: "COL", away: "URU", final_score_a: 1, final_score_b: 0 }),
      makeMatch({ id: "3", groupId: "A", home: "ARG", away: "COL", final_score_a: 1, final_score_b: 0 }),
      makeMatch({ id: "4", groupId: "A", home: "BRA", away: "URU", final_score_a: 2, final_score_b: 2 }),
      makeMatch({ id: "5", groupId: "A", home: "ARG", away: "URU", final_score_a: 0, final_score_b: 0 }),
      makeMatch({ id: "6", groupId: "A", home: "BRA", away: "COL", final_score_a: 1, final_score_b: 3 }),
    ];
    const standings = resolveGroupStandings(group, matches);
    expect(standings).toEqual({ first: "ARG", second: "COL" });
  });

  it("aplica desempate por diferencia de goles", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", groupId: "A", home: "ARG", away: "BRA", final_score_a: 5, final_score_b: 0 }),
      makeMatch({ id: "2", groupId: "A", home: "COL", away: "URU", final_score_a: 1, final_score_b: 0 }),
    ];
    const standings = resolveGroupStandings(group, matches);
    expect(standings?.first).toBe("ARG");
    expect(standings?.second).toBe("COL");
  });

  it("aplica desempate por goles a favor cuando puntos y diferencia empatan", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", groupId: "A", home: "ARG", away: "URU", final_score_a: 3, final_score_b: 1 }),
      makeMatch({ id: "2", groupId: "A", home: "BRA", away: "COL", final_score_a: 2, final_score_b: 0 }),
    ];
    const standings = resolveGroupStandings(group, matches);
    expect(standings?.first).toBe("ARG");
    expect(standings?.second).toBe("BRA");
  });

  it("ignora partidos de otro grupo", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", groupId: "A", home: "ARG", away: "BRA", final_score_a: 1, final_score_b: 0 }),
      makeMatch({ id: "x", groupId: "B", home: "ESP", away: "FRA", final_score_a: 9, final_score_b: 0 }),
    ];
    const standings = resolveGroupStandings(group, matches);
    expect(standings?.first).toBe("ARG");
  });

  it("ignora partidos no finalizados (no inflan goles con live_score)", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", groupId: "A", home: "ARG", away: "BRA", final_score_a: 1, final_score_b: 0 }),
      makeMatch({ id: "2", groupId: "A", home: "BRA", away: "URU", final_score_a: 2, final_score_b: 1 }),
      makeMatch({
        id: "3",
        groupId: "A",
        home: "COL",
        away: "URU",
        status: "live",
        live_score_a: 9,
        live_score_b: 0,
      }),
    ];
    const standings = resolveGroupStandings(group, matches);
    expect(standings).toEqual({ first: "ARG", second: "BRA" });
  });

  it("devuelve null si no hay partidos finalizados", () => {
    expect(resolveGroupStandings(group, [])).toBeNull();
  });
});

describe("scoreGroupPrediction", () => {
  const actual = { first: "ARG", second: "COL" };

  it("devuelve 15 en orden exacto", () => {
    expect(scoreGroupPrediction({ first: "ARG", second: "COL" }, actual)).toBe(15);
  });

  it("devuelve 7 en orden invertido", () => {
    expect(scoreGroupPrediction({ first: "COL", second: "ARG" }, actual)).toBe(7);
  });

  it("devuelve 0 si un equipo no coincide", () => {
    expect(scoreGroupPrediction({ first: "ARG", second: "BRA" }, actual)).toBe(0);
  });

  it("devuelve 0 si ambos equipos son incorrectos", () => {
    expect(scoreGroupPrediction({ first: "BRA", second: "URU" }, actual)).toBe(0);
  });

  it("devuelve 0 sin predicción", () => {
    expect(scoreGroupPrediction(undefined, actual)).toBe(0);
  });

  it("devuelve 0 sin resultado real (grupo aún no bloqueado)", () => {
    expect(scoreGroupPrediction({ first: "ARG", second: "COL" }, null)).toBe(0);
  });
});
