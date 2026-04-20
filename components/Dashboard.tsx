"use client";

import { useState } from "react";
import { Crown, Download, Radio, Trophy } from "lucide-react";
import { useLeaderboard } from "@/lib/useLeaderboard";
import { useAppStore } from "@/lib/store";
import { sanitizeFilename, shareOrDownloadJson } from "@/lib/download";
import type { LeaderboardRow, User } from "@/lib/types";

const RANK_COLORS = ["text-amber-300", "text-slate-200", "text-orange-400"];

export function Dashboard() {
  const rows = useLeaderboard();
  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const matches = useAppStore((s) => s.matches);

  const liveCount = matches.filter((m) => m.status === "live").length;
  const finishedCount = matches.filter((m) => m.status === "finished").length;

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;
  const hasPredictions =
    !!currentUser &&
    (Object.keys(currentUser.matchPredictions).length > 0 ||
      Object.keys(currentUser.groupPredictions).length > 0);

  return (
    <div className="space-y-5">
      {currentUser && hasPredictions && <ExportButton user={currentUser} />}

      {!currentUser && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 text-center text-sm text-amber-200">
          Crea o selecciona un jugador arriba para empezar a pronosticar.
        </div>
      )}

      {currentUser && !hasPredictions && (
        <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-5 text-center text-sm text-slate-300">
          <Trophy className="mx-auto mb-2 h-6 w-6 text-cyan-400" />
          Empieza a cargar pronósticos en la pestaña{" "}
          <span className="font-bold text-cyan-300">Pronósticos</span> para
          activar la descarga de tu polla.
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300">
              {rows.length} jugadores
            </span>
            <span className="rounded-full border border-lime-400/40 bg-lime-400/10 px-2.5 py-1 text-lime-300">
              {finishedCount} final
            </span>
            <span className="flex items-center gap-1 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-2.5 py-1 text-fuchsia-300">
              <Radio className="h-3 w-3 animate-pulse" />
              {liveCount} live
            </span>
          </div>

          <div className="space-y-2">
            {rows.map((row, idx) => (
              <LeaderboardCard
                key={row.userId}
                row={row}
                rank={idx + 1}
                isMe={row.userId === currentUserId}
              />
            ))}
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            <span className="text-fuchsia-300">Live</span> proyecta los puntos
            de partidos en curso.{" "}
            <span className="text-lime-300">Proyectado</span> = Final + Grupos +
            Live.
          </p>
        </>
      )}

      {rows.length === 0 && (
        <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6 text-center text-slate-400">
          <Trophy className="mx-auto mb-2 h-8 w-8 text-cyan-400/70" />
          <p className="text-sm font-semibold text-slate-200">
            Aún no hay jugadores inscritos.
          </p>
        </div>
      )}
    </div>
  );
}

function ExportButton({ user }: { user: User }) {
  const [status, setStatus] = useState<
    { kind: "idle" | "ok" | "err"; text: string } | null
  >(null);

  const handleClick = async () => {
    const payload = {
      schema: "polla-2026-user-v1" as const,
      exportedAt: new Date().toISOString(),
      user: {
        id: user.id,
        name: user.name,
        matchPredictions: user.matchPredictions,
        groupPredictions: user.groupPredictions,
      },
    };
    const filename = `polla_${sanitizeFilename(user.name)}_v1.json`;
    try {
      const result = await shareOrDownloadJson(payload, filename, {
        title: "Polla Mundialista 29",
        text: `Pronósticos de ${user.name}`,
      });
      setStatus({
        kind: "ok",
        text:
          result === "shared"
            ? "Archivo listo para compartir."
            : "Descargado. Envíalo por WhatsApp al Admin.",
      });
    } catch {
      setStatus({ kind: "err", text: "No se pudo generar el archivo." });
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-lime-300 to-lime-400 px-5 py-5 text-base font-black uppercase tracking-wider text-slate-950 shadow-[0_0_30px_-5px_rgba(190,242,100,0.7)] transition active:scale-[0.98] hover:from-lime-200 hover:to-lime-300"
      >
        <Download className="h-5 w-5" />
        Listo: Descargar mi Polla
      </button>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-400">
        Descarga este archivo y envíalo por{" "}
        <span className="font-bold text-lime-300">WhatsApp</span> al
        Administrador para entrar al torneo.
      </p>
      {status && (
        <p
          className={`mt-2 text-center text-xs ${
            status.kind === "ok" ? "text-lime-300" : "text-rose-300"
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}

function LeaderboardCard({
  row,
  rank,
  isMe,
}: {
  row: LeaderboardRow;
  rank: number;
  isMe: boolean;
}) {
  const rankColor = RANK_COLORS[rank - 1] ?? "text-slate-400";
  return (
    <div
      className={`rounded-2xl border p-3 transition ${
        isMe
          ? "border-cyan-400 bg-cyan-500/10 shadow-[0_0_25px_-8px_rgba(34,211,238,0.7)]"
          : "border-slate-800 bg-slate-900/60"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`font-black ${rankColor} text-lg`}>#{rank}</span>
          {rank === 1 && <Crown className="h-4 w-4 text-amber-300" />}
          <span className="font-bold text-slate-100">{row.name}</span>
          {isMe && (
            <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase text-cyan-300">
              Tú
            </span>
          )}
        </div>
        <span className="font-mono text-lg font-black text-lime-300">
          {row.projectedTotal}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] uppercase tracking-wider">
        <Stat label="Final" value={row.finalPoints} valueClass="text-slate-200" />
        <Stat label="Grupos" value={row.groupPoints} valueClass="text-slate-200" />
        <Stat
          label="Live"
          value={row.livePoints > 0 ? `+${row.livePoints}` : "—"}
          valueClass="text-fuchsia-300"
        />
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: number | string;
  valueClass: string;
}) {
  return (
    <div className="rounded-lg bg-slate-950/60 px-2 py-1 text-center">
      <p className="text-[9px] text-slate-500">{label}</p>
      <p className={`font-mono text-sm font-bold ${valueClass}`}>{value}</p>
    </div>
  );
}
