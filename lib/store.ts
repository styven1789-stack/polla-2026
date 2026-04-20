"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  AppState,
  Group,
  GroupPrediction,
  Match,
  MatchPrediction,
  MatchStatus,
  User,
} from "./types";
import { buildSeedGroups, buildSeedMatches } from "./seed";
import { appStateSchema, formatZodError, userExportSchema } from "./schemas";

const STATE_VERSION = 1;
const LOCK_THRESHOLD = 4;

export const ADMIN_PIN = "2929";

export interface StoreActions {
  addUser: (name: string) => string;
  removeUser: (id: string) => void;
  setCurrentUser: (id: string | null) => void;
  setMatchPrediction: (
    userId: string,
    matchId: string,
    prediction: MatchPrediction,
  ) => void;
  setGroupPrediction: (
    userId: string,
    groupId: string,
    prediction: GroupPrediction,
  ) => void;
  adminSetStatus: (matchId: string, status: MatchStatus) => void;
  adminSetLiveScore: (
    matchId: string,
    scoreA: number | null,
    scoreB: number | null,
  ) => void;
  adminFinalizeMatch: (matchId: string, scoreA: number, scoreB: number) => void;
  resetAll: () => void;
  importState: (raw: unknown) => { ok: true } | { ok: false; error: string };
  importUserPredictions: (
    raw: unknown,
  ) => { ok: true; userName: string } | { ok: false; error: string };
  exportState: () => AppState;
}

export type Store = AppState & StoreActions;

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function buildInitialState(): AppState {
  return {
    users: [],
    matches: buildSeedMatches(),
    groups: buildSeedGroups(),
    currentUserId: null,
    version: STATE_VERSION,
  };
}

/**
 * Recalcula match_count e is_locked para cada grupo a partir de los matches.
 */
function recomputeGroups(groups: Group[], matches: Match[]): Group[] {
  return groups.map((g) => {
    const count = matches.filter(
      (m) => m.groupId === g.id && m.status === "finished",
    ).length;
    return {
      ...g,
      match_count: count,
      is_locked: count >= LOCK_THRESHOLD,
    };
  });
}

export const useAppStore = create<Store>()(
  persist(
    (set, get) => ({
      ...buildInitialState(),

      addUser: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return "";
        const id = uid("u");
        const user: User = {
          id,
          name: trimmed,
          matchPredictions: {},
          groupPredictions: {},
        };
        set((s) => ({
          users: [...s.users, user],
          currentUserId: s.currentUserId ?? id,
        }));
        return id;
      },

      removeUser: (id) =>
        set((s) => ({
          users: s.users.filter((u) => u.id !== id),
          currentUserId: s.currentUserId === id ? null : s.currentUserId,
        })),

      setCurrentUser: (id) => set(() => ({ currentUserId: id })),

      setMatchPrediction: (userId, matchId, prediction) =>
        set((s) => ({
          users: s.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  matchPredictions: {
                    ...u.matchPredictions,
                    [matchId]: prediction,
                  },
                }
              : u,
          ),
        })),

      setGroupPrediction: (userId, groupId, prediction) => {
        const group = get().groups.find((g) => g.id === groupId);
        if (!group || group.is_locked) return;
        set((s) => ({
          users: s.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  groupPredictions: {
                    ...u.groupPredictions,
                    [groupId]: prediction,
                  },
                }
              : u,
          ),
        }));
      },

      adminSetStatus: (matchId, status) =>
        set((s) => {
          const matches = s.matches.map((m) => {
            if (m.id !== matchId) return m;
            if (status === "live" && m.status !== "live") {
              return {
                ...m,
                status,
                live_score_a: m.live_score_a ?? 0,
                live_score_b: m.live_score_b ?? 0,
              };
            }
            return { ...m, status };
          });
          return { matches, groups: recomputeGroups(s.groups, matches) };
        }),

      adminSetLiveScore: (matchId, scoreA, scoreB) =>
        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === matchId
              ? { ...m, live_score_a: scoreA, live_score_b: scoreB }
              : m,
          ),
        })),

      adminFinalizeMatch: (matchId, scoreA, scoreB) =>
        set((s) => {
          const matches = s.matches.map((m) =>
            m.id === matchId
              ? {
                  ...m,
                  status: "finished" as MatchStatus,
                  final_score_a: scoreA,
                  final_score_b: scoreB,
                  live_score_a: scoreA,
                  live_score_b: scoreB,
                }
              : m,
          );
          return { matches, groups: recomputeGroups(s.groups, matches) };
        }),

      resetAll: () => set(() => buildInitialState()),

      importState: (raw) => {
        const result = appStateSchema.safeParse(raw);
        if (!result.success) {
          return { ok: false, error: formatZodError(result.error) };
        }
        const { users, matches, groups, currentUserId } = result.data;
        const matchIds = new Set(matches.map((m) => m.id));
        const groupIds = new Set(groups.map((g) => g.id));
        for (const m of matches) {
          if (!groupIds.has(m.groupId)) {
            return { ok: false, error: `Partido ${m.id} referencia grupo inexistente ${m.groupId}` };
          }
        }
        for (const u of users) {
          for (const mid of Object.keys(u.matchPredictions)) {
            if (!matchIds.has(mid)) {
              return { ok: false, error: `Usuario ${u.name}: predicción a partido inexistente ${mid}` };
            }
          }
          for (const gid of Object.keys(u.groupPredictions)) {
            if (!groupIds.has(gid)) {
              return { ok: false, error: `Usuario ${u.name}: predicción a grupo inexistente ${gid}` };
            }
          }
        }
        set(() => ({
          users,
          matches,
          groups: recomputeGroups(groups, matches),
          currentUserId: currentUserId ?? null,
          version: STATE_VERSION,
        }));
        return { ok: true };
      },

      importUserPredictions: (raw) => {
        const r = userExportSchema.safeParse(raw);
        if (!r.success) return { ok: false, error: formatZodError(r.error) };
        const incoming = r.data.user;
        set((s) => {
          const idx = s.users.findIndex(
            (u) =>
              u.id === incoming.id ||
              u.name.trim().toLowerCase() === incoming.name.trim().toLowerCase(),
          );
          if (idx >= 0) {
            const updated = [...s.users];
            updated[idx] = {
              ...updated[idx],
              name: incoming.name,
              matchPredictions: incoming.matchPredictions,
              groupPredictions: incoming.groupPredictions,
            };
            return { users: updated };
          }
          return { users: [...s.users, incoming] };
        });
        return { ok: true, userName: incoming.name };
      },

      exportState: () => {
        const { users, matches, groups, currentUserId, version } = get();
        return { users, matches, groups, currentUserId, version };
      },
    }),
    {
      name: "polla-2026",
      storage: createJSONStorage(() => localStorage),
      version: STATE_VERSION,
      partialize: (s) => ({
        users: s.users,
        matches: s.matches,
        groups: s.groups,
        currentUserId: s.currentUserId,
        version: s.version,
      }),
    },
  ),
);
