"use client";

import { useMemo } from "react";
import { useAppStore } from "./store";
import {
  resolveGroupStandings,
  scoreGroupPrediction,
  scoreMatchPrediction,
} from "./scoring";
import type { LeaderboardRow } from "./types";

/**
 * Hook de leaderboard en vivo.
 * - Puntos finales: partidos con status === 'finished' (usa final_score).
 * - Puntos live: proyección con live_score de partidos 'live'.
 * - Puntos de grupo: sólo cuando el grupo está bloqueado (is_locked).
 */
export function useLeaderboard(): LeaderboardRow[] {
  const users = useAppStore((s) => s.users);
  const matches = useAppStore((s) => s.matches);
  const groups = useAppStore((s) => s.groups);

  return useMemo<LeaderboardRow[]>(() => {
    const groupStandings = groups.map((g) => ({
      group: g,
      actual: g.is_locked ? resolveGroupStandings(g, matches) : null,
    }));

    const rows: LeaderboardRow[] = users.map((u) => {
      let finalPoints = 0;
      let livePoints = 0;
      let groupPoints = 0;

      for (const m of matches) {
        const pred = u.matchPredictions[m.id];
        if (!pred) continue;
        if (m.status === "finished") {
          finalPoints += scoreMatchPrediction(
            pred,
            m.final_score_a,
            m.final_score_b,
          );
        } else if (m.status === "live") {
          livePoints += scoreMatchPrediction(
            pred,
            m.live_score_a,
            m.live_score_b,
          );
        }
      }

      for (const { group, actual } of groupStandings) {
        if (!actual) continue;
        const pred = u.groupPredictions[group.id];
        groupPoints += scoreGroupPrediction(pred, actual);
      }

      const totalPoints = finalPoints + groupPoints;
      return {
        userId: u.id,
        name: u.name,
        finalPoints,
        livePoints,
        groupPoints,
        totalPoints,
        projectedTotal: totalPoints + livePoints,
      };
    });

    rows.sort((a, b) => {
      if (b.projectedTotal !== a.projectedTotal)
        return b.projectedTotal - a.projectedTotal;
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return a.name.localeCompare(b.name);
    });

    return rows;
  }, [users, matches, groups]);
}
