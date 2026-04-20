"use client";

import { useMemo } from "react";
import { Check, Lock, Minus, Plus, Radio, Sparkles } from "lucide-react";
import { useAppStore } from "@/lib/store";
import type { Match, MatchPrediction } from "@/lib/types";

const MAX_SCORE = 20;

export function PredictionsTab() {
  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const matches = useAppStore((s) => s.matches);
  const groups = useAppStore((s) => s.groups);
  const setMatchPrediction = useAppStore((s) => s.setMatchPrediction);

  const user = users.find((u) => u.id === currentUserId) ?? null;

  const completed = useMemo(() => {
    if (!user) return 0;
    const validIds = new Set(matches.map((m) => m.id));
    return Object.keys(user.matchPredictions).filter((id) => validIds.has(id))
      .length;
  }, [user, matches]);

  if (!user) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 text-center text-amber-200">
        Selecciona o crea un jugador en la barra superior para cargar tus
        pronósticos.
      </div>
    );
  }

  const total = matches.length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const done = completed === total && total > 0;

  const handleStep = (
    matchId: string,
    field: "a" | "b",
    delta: number,
  ) => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        (navigator as Navigator & { vibrate?: (ms: number) => boolean }).vibrate?.(
          15,
        );
      } catch {
        /* ignore */
      }
    }
    const current: MatchPrediction =
      user.matchPredictions[matchId] ?? { score_a: 0, score_b: 0 };
    const nextValue = Math.max(
      0,
      Math.min(MAX_SCORE, (field === "a" ? current.score_a : current.score_b) + delta),
    );
    setMatchPrediction(user.id, matchId, {
      score_a: field === "a" ? nextValue : current.score_a,
      score_b: field === "b" ? nextValue : current.score_b,
    });
  };

  return (
    <div className="space-y-5">
      <ProgressBar completed={completed} total={total} pct={pct} done={done} />

      {groups.map((g) => {
        const groupMatches = matches.filter((m) => m.groupId === g.id);
        const groupDone = groupMatches.filter(
          (m) => user.matchPredictions[m.id] !== undefined,
        ).length;
        return (
          <section key={g.id} className="space-y-3">
            <header className="sticky top-20 z-10 -mx-4 flex items-center justify-between border-y border-cyan-500/10 bg-slate-950/95 px-4 py-2 backdrop-blur">
              <h2 className="text-sm font-black uppercase tracking-[0.15em] text-cyan-300">
                Grupo {g.id}
              </h2>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                {groupDone}/{groupMatches.length}
              </span>
            </header>

            <div className="space-y-3">
              {groupMatches.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  prediction={user.matchPredictions[m.id]}
                  onStep={handleStep}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ProgressBar({
  completed,
  total,
  pct,
  done,
}: {
  completed: number;
  total: number;
  pct: number;
  done: boolean;
}) {
  return (
    <div
      className={`sticky top-0 z-20 -mx-4 border-b px-4 py-3 backdrop-blur ${
        done
          ? "border-lime-400/40 bg-slate-950/95"
          : "border-cyan-500/20 bg-slate-950/95"
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
          {done ? (
            <span className="inline-flex items-center gap-1 text-lime-300">
              <Sparkles className="h-3 w-3" />
              ¡Todos los pronósticos listos!
            </span>
          ) : (
            <>Pronósticos completados</>
          )}
        </p>
        <p className="font-mono text-xs font-bold text-slate-200">
          {completed} / {total}
          <span className="ml-1 text-cyan-300">· {pct}%</span>
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            done
              ? "bg-gradient-to-r from-lime-400 to-lime-300"
              : "bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-lime-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MatchCard({
  match,
  prediction,
  onStep,
}: {
  match: Match;
  prediction: MatchPrediction | undefined;
  onStep: (matchId: string, field: "a" | "b", delta: number) => void;
}) {
  const locked = match.status !== "pending";
  const a = prediction?.score_a ?? 0;
  const b = prediction?.score_b ?? 0;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-lg transition ${
        match.status === "live"
          ? "border-fuchsia-500/40 bg-fuchsia-500/5 shadow-fuchsia-500/10"
          : match.status === "finished"
            ? "border-lime-400/30 bg-slate-900/60 shadow-lime-400/5"
            : "border-slate-800 bg-slate-900/60"
      }`}
    >
      <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-slate-500">
        <span>#{match.id}</span>
        <StatusBadge status={match.status} />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="text-right text-sm font-bold text-slate-100">
          {match.home}
        </div>

        <div className="flex flex-col items-center gap-2">
          <ScoreStepper
            value={a}
            disabled={locked}
            onStep={(delta) => onStep(match.id, "a", delta)}
            colorClass="text-cyan-200"
          />
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
            vs
          </span>
          <ScoreStepper
            value={b}
            disabled={locked}
            onStep={(delta) => onStep(match.id, "b", delta)}
            colorClass="text-fuchsia-200"
          />
        </div>

        <div className="text-left text-sm font-bold text-slate-100">
          {match.away}
        </div>
      </div>

      <div className="mt-3 min-h-[1.25rem] text-center text-xs">
        {locked ? (
          <div className="flex items-center justify-center gap-1 text-slate-400">
            <Lock className="h-3 w-3" />
            {match.status === "live"
              ? `Live ${match.live_score_a ?? 0} - ${match.live_score_b ?? 0}`
              : `Final ${match.final_score_a} - ${match.final_score_b}`}
          </div>
        ) : prediction ? (
          <div className="flex items-center justify-center gap-1 text-lime-300">
            <Check className="h-3 w-3" />
            Pronóstico guardado
          </div>
        ) : (
          <span className="text-slate-500">Toca los + / - para predecir</span>
        )}
      </div>
    </div>
  );
}

function ScoreStepper({
  value,
  onStep,
  disabled,
  colorClass,
}: {
  value: number;
  onStep: (delta: number) => void;
  disabled: boolean;
  colorClass: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={disabled || value <= 0}
        onClick={() => onStep(-1)}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 transition active:scale-95 hover:border-cyan-500/60 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Restar"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span
        className={`min-w-[2ch] text-center font-mono text-3xl font-black ${colorClass}`}
      >
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= MAX_SCORE}
        onClick={() => onStep(1)}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 transition active:scale-95 hover:border-cyan-500/60 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Sumar"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

function StatusBadge({ status }: { status: Match["status"] }) {
  if (status === "live") {
    return (
      <span className="flex items-center gap-1 rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[9px] font-bold uppercase text-fuchsia-300">
        <Radio className="h-3 w-3 animate-pulse" />
        Live
      </span>
    );
  }
  if (status === "finished") {
    return (
      <span className="rounded-full bg-lime-400/20 px-2 py-0.5 text-[9px] font-bold uppercase text-lime-300">
        Final
      </span>
    );
  }
  return (
    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-400">
      Pendiente
    </span>
  );
}

