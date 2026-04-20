import { describe, it, expect } from "vitest";
import {
  appStateSchema,
  matchPredictionSchema,
  matchSchema,
  groupSchema,
  userSchema,
  userExportSchema,
  formatZodError,
} from "@/lib/schemas";

const validMatch = {
  id: "m1",
  groupId: "A",
  home: "ARG",
  away: "BRA",
  status: "pending" as const,
  live_score_a: null,
  live_score_b: null,
  final_score_a: null,
  final_score_b: null,
};

const validGroup = {
  id: "A",
  teams: ["ARG", "BRA", "COL", "URU"],
  match_count: 0,
  is_locked: false,
};

const validUser = {
  id: "u1",
  name: "Ana",
  matchPredictions: {},
  groupPredictions: {},
};

const validState = {
  users: [validUser],
  matches: [validMatch],
  groups: [validGroup],
  currentUserId: "u1",
  version: 1,
};

describe("matchPredictionSchema", () => {
  it("acepta marcadores enteros no negativos", () => {
    expect(matchPredictionSchema.safeParse({ score_a: 0, score_b: 3 }).success).toBe(true);
  });

  it("rechaza decimales", () => {
    expect(matchPredictionSchema.safeParse({ score_a: 1.5, score_b: 0 }).success).toBe(false);
  });

  it("rechaza negativos", () => {
    expect(matchPredictionSchema.safeParse({ score_a: -1, score_b: 0 }).success).toBe(false);
  });

  it("rechaza valores absurdos", () => {
    expect(matchPredictionSchema.safeParse({ score_a: 1000, score_b: 0 }).success).toBe(false);
  });

  it("rechaza strings", () => {
    expect(matchPredictionSchema.safeParse({ score_a: "1", score_b: "0" }).success).toBe(false);
  });
});

describe("matchSchema", () => {
  it("acepta un match válido", () => {
    expect(matchSchema.safeParse(validMatch).success).toBe(true);
  });

  it("rechaza status desconocido", () => {
    expect(matchSchema.safeParse({ ...validMatch, status: "postponed" }).success).toBe(false);
  });

  it("permite scores null", () => {
    const r = matchSchema.safeParse({
      ...validMatch,
      live_score_a: null,
      final_score_a: null,
    });
    expect(r.success).toBe(true);
  });

  it("permite kickoff opcional", () => {
    const r = matchSchema.safeParse({ ...validMatch, kickoff: "2026-06-11T20:00:00Z" });
    expect(r.success).toBe(true);
  });
});

describe("groupSchema", () => {
  it("acepta un grupo válido", () => {
    expect(groupSchema.safeParse(validGroup).success).toBe(true);
  });

  it("rechaza match_count negativo", () => {
    expect(groupSchema.safeParse({ ...validGroup, match_count: -1 }).success).toBe(false);
  });
});

describe("userSchema", () => {
  it("acepta un usuario vacío de predicciones", () => {
    expect(userSchema.safeParse(validUser).success).toBe(true);
  });

  it("valida el shape de cada predicción de partido", () => {
    const bad = {
      ...validUser,
      matchPredictions: { m1: { score_a: "hola", score_b: 0 } },
    };
    expect(userSchema.safeParse(bad).success).toBe(false);
  });
});

describe("appStateSchema", () => {
  it("acepta un estado completo válido", () => {
    expect(appStateSchema.safeParse(validState).success).toBe(true);
  });

  it("rechaza si falta users", () => {
    const { users: _u, ...rest } = validState;
    expect(appStateSchema.safeParse(rest).success).toBe(false);
  });

  it("rechaza si matches no es array", () => {
    expect(appStateSchema.safeParse({ ...validState, matches: {} }).success).toBe(false);
  });

  it("rechaza si version no es entero positivo", () => {
    expect(appStateSchema.safeParse({ ...validState, version: 0 }).success).toBe(false);
  });

  it("acepta currentUserId null", () => {
    expect(appStateSchema.safeParse({ ...validState, currentUserId: null }).success).toBe(true);
  });
});

describe("userExportSchema", () => {
  const validExport = {
    schema: "polla-2026-user-v1" as const,
    exportedAt: "2026-04-20T12:00:00Z",
    user: validUser,
  };

  it("acepta payload válido", () => {
    expect(userExportSchema.safeParse(validExport).success).toBe(true);
  });

  it("rechaza schema literal incorrecto", () => {
    expect(
      userExportSchema.safeParse({ ...validExport, schema: "polla-2026-v2" })
        .success,
    ).toBe(false);
  });

  it("rechaza si falta user", () => {
    const { user: _u, ...rest } = validExport;
    expect(userExportSchema.safeParse(rest).success).toBe(false);
  });

  it("rechaza user con prediccion malformada", () => {
    const bad = {
      ...validExport,
      user: {
        ...validUser,
        matchPredictions: { "m-1": { score_a: 1.5, score_b: 0 } },
      },
    };
    expect(userExportSchema.safeParse(bad).success).toBe(false);
  });
});

describe("formatZodError", () => {
  it("devuelve path + mensaje del primer issue", () => {
    const bad = { ...validState, version: "x" };
    const r = appStateSchema.safeParse(bad);
    expect(r.success).toBe(false);
    if (!r.success) {
      const msg = formatZodError(r.error);
      expect(msg).toContain("version");
    }
  });
});
