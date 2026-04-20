import { z } from "zod";

export const matchStatusSchema = z.enum(["pending", "live", "finished"]);

export const matchPredictionSchema = z.object({
  score_a: z.number().int().min(0).max(99),
  score_b: z.number().int().min(0).max(99),
});

export const groupPredictionSchema = z.object({
  first: z.string().min(1),
  second: z.string().min(1),
});

export const userSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  matchPredictions: z.record(z.string(), matchPredictionSchema),
  groupPredictions: z.record(z.string(), groupPredictionSchema),
});

export const matchSchema = z.object({
  id: z.string().min(1),
  groupId: z.string().min(1),
  home: z.string().min(1),
  away: z.string().min(1),
  status: matchStatusSchema,
  live_score_a: z.number().int().min(0).max(99).nullable(),
  live_score_b: z.number().int().min(0).max(99).nullable(),
  final_score_a: z.number().int().min(0).max(99).nullable(),
  final_score_b: z.number().int().min(0).max(99).nullable(),
  kickoff: z.string().optional(),
});

export const groupSchema = z.object({
  id: z.string().min(1),
  teams: z.array(z.string().min(1)),
  match_count: z.number().int().min(0),
  is_locked: z.boolean(),
});

export const appStateSchema = z.object({
  users: z.array(userSchema),
  matches: z.array(matchSchema),
  groups: z.array(groupSchema),
  currentUserId: z.string().nullable(),
  version: z.number().int().min(1),
});

export type AppStateParsed = z.infer<typeof appStateSchema>;

export const userExportSchema = z.object({
  schema: z.literal("polla-2026-user-v1"),
  exportedAt: z.string(),
  user: userSchema,
});

export type UserExport = z.infer<typeof userExportSchema>;

/**
 * Formatea un ZodError en un mensaje corto y legible para la UI.
 */
export function formatZodError(err: z.ZodError): string {
  const first = err.issues[0];
  if (!first) return "JSON inválido";
  const path = first.path.join(".") || "(raíz)";
  return `${path}: ${first.message}`;
}
