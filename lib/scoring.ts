import type { Group, GroupPrediction, Match, MatchPrediction } from "./types";

/**
 * Devuelve signo (-1, 0, 1) de (a - b). Usado como tendencia.
 */
function trend(a: number, b: number): number {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

/**
 * Calcula los puntos de una predicción contra un resultado real.
 * Reglas:
 *   - Marcador exacto: 5
 *   - Misma tendencia + misma diferencia: 4 (2 + 2)
 *   - Misma tendencia: 2
 *   - Caso contrario: 0
 */
export function scoreMatchPrediction(
  prediction: MatchPrediction | undefined,
  actualA: number | null,
  actualB: number | null,
): number {
  if (!prediction) return 0;
  if (actualA == null || actualB == null) return 0;

  const { score_a: pa, score_b: pb } = prediction;

  if (pa === actualA && pb === actualB) return 5;

  const predTrend = trend(pa, pb);
  const realTrend = trend(actualA, actualB);
  if (predTrend !== realTrend) return 0;

  const predDiff = pa - pb;
  const realDiff = actualA - actualB;
  if (predDiff === realDiff) return 4;

  return 2;
}

/**
 * Resuelve el 1° y 2° real de un grupo según los partidos finalizados.
 * Regla clásica: puntos -> diferencia de goles -> goles a favor.
 * Sólo debe llamarse cuando el grupo está bloqueado (is_locked = true).
 */
export function resolveGroupStandings(
  group: Group,
  matches: Match[],
): { first: string; second: string } | null {
  const finished = matches.filter(
    (m) => m.groupId === group.id && m.status === "finished",
  );
  if (finished.length === 0) return null;

  type Row = { team: string; pts: number; gd: number; gf: number };
  const table: Record<string, Row> = Object.fromEntries(
    group.teams.map((t) => [t, { team: t, pts: 0, gd: 0, gf: 0 }]),
  );

  for (const m of finished) {
    const a = m.final_score_a ?? 0;
    const b = m.final_score_b ?? 0;
    const home = table[m.home];
    const away = table[m.away];
    if (!home || !away) continue;
    home.gf += a;
    away.gf += b;
    home.gd += a - b;
    away.gd += b - a;
    if (a > b) home.pts += 3;
    else if (a < b) away.pts += 3;
    else {
      home.pts += 1;
      away.pts += 1;
    }
  }

  const sorted = Object.values(table).sort((x, y) => {
    if (y.pts !== x.pts) return y.pts - x.pts;
    if (y.gd !== x.gd) return y.gd - x.gd;
    return y.gf - x.gf;
  });

  return { first: sorted[0].team, second: sorted[1].team };
}

/**
 * Calcula los puntos de una predicción de grupo contra el orden real.
 *   - Orden exacto: 15
 *   - Orden invertido (mismos equipos): 7
 *   - Caso contrario: 0
 */
export function scoreGroupPrediction(
  prediction: GroupPrediction | undefined,
  actual: { first: string; second: string } | null,
): number {
  if (!prediction || !actual) return 0;
  if (prediction.first === actual.first && prediction.second === actual.second)
    return 15;
  if (prediction.first === actual.second && prediction.second === actual.first)
    return 7;
  return 0;
}
