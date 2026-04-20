export type MatchStatus = "pending" | "live" | "finished";

export interface MatchPrediction {
  score_a: number;
  score_b: number;
}

export interface GroupPrediction {
  first: string;
  second: string;
}

export interface User {
  id: string;
  name: string;
  matchPredictions: Record<string, MatchPrediction>;
  groupPredictions: Record<string, GroupPrediction>;
}

export interface Match {
  id: string;
  groupId: string;
  home: string;
  away: string;
  status: MatchStatus;
  live_score_a: number | null;
  live_score_b: number | null;
  final_score_a: number | null;
  final_score_b: number | null;
  kickoff?: string;
}

export interface Group {
  id: string;
  teams: string[];
  match_count: number;
  is_locked: boolean;
}

export interface AppState {
  users: User[];
  matches: Match[];
  groups: Group[];
  currentUserId: string | null;
  version: number;
}

export interface LeaderboardRow {
  userId: string;
  name: string;
  finalPoints: number;
  livePoints: number;
  groupPoints: number;
  totalPoints: number;
  projectedTotal: number;
}
