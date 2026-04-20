import type { Group, Match } from "./types";

const GROUP_DEFS: { id: string; teams: [string, string, string, string] }[] = [
  { id: "A", teams: ["Argentina", "México", "Polonia", "Arabia Saudita"] },
  { id: "B", teams: ["Inglaterra", "Estados Unidos", "Irán", "Gales"] },
  { id: "C", teams: ["Francia", "Dinamarca", "Túnez", "Australia"] },
  { id: "D", teams: ["España", "Alemania", "Japón", "Costa Rica"] },
  { id: "E", teams: ["Bélgica", "Croacia", "Marruecos", "Canadá"] },
  { id: "F", teams: ["Brasil", "Suiza", "Serbia", "Camerún"] },
  { id: "G", teams: ["Portugal", "Uruguay", "Corea del Sur", "Ghana"] },
  { id: "H", teams: ["Países Bajos", "Ecuador", "Senegal", "Qatar"] },
];

/**
 * Genera los 6 partidos de un grupo de 4 equipos (round-robin).
 */
function roundRobin(groupId: string, teams: string[]): Match[] {
  const pairs: [string, string][] = [
    [teams[0], teams[1]],
    [teams[2], teams[3]],
    [teams[0], teams[2]],
    [teams[1], teams[3]],
    [teams[0], teams[3]],
    [teams[1], teams[2]],
  ];
  return pairs.map((pair, idx) => ({
    id: `${groupId}-${idx + 1}`,
    groupId,
    home: pair[0],
    away: pair[1],
    status: "pending",
    live_score_a: null,
    live_score_b: null,
    final_score_a: null,
    final_score_b: null,
  }));
}

export function buildSeedGroups(): Group[] {
  return GROUP_DEFS.map((g) => ({
    id: g.id,
    teams: [...g.teams],
    match_count: 0,
    is_locked: false,
  }));
}

export function buildSeedMatches(): Match[] {
  return GROUP_DEFS.flatMap((g) => roundRobin(g.id, g.teams));
}
