"use client";

import { useState } from "react";
import { CloudUpload, Radio, ShieldCheck, X } from "lucide-react";
import { ADMIN_PIN, useAppStore } from "@/lib/store";
import type { Match } from "@/lib/types";
import { DataSyncModal } from "./DataSyncModal";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AdminModal({ open, onClose }: Props) {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "live" | "finished">(
    "all",
  );

  const matches = useAppStore((s) => s.matches);
  const adminSetStatus = useAppStore((s) => s.adminSetStatus);
  const adminSetLiveScore = useAppStore((s) => s.adminSetLiveScore);
  const adminFinalizeMatch = useAppStore((s) => s.adminFinalizeMatch);

  if (!open) return null;

  const visible =
    filter === "all" ? matches : matches.filter((m) => m.status === filter);

  const handleClose = () => {
    setPin("");
    setAuthed(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-md overflow-hidden rounded-2xl border border-fuchsia-500/30 bg-slate-950 shadow-[0_0_40px_-10px_rgba(217,70,239,0.5)]">
        <header className="flex items-center justify-between border-b border-fuchsia-500/20 bg-slate-900/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-fuchsia-400" />
            <h2 className="text-lg font-bold text-fuchsia-200">
              Panel Administrador
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {!authed ? (
          <div className="p-8">
            <p className="mb-4 text-sm text-slate-300">
              Ingresa el PIN de administrador para continuar.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (pin === ADMIN_PIN) setAuthed(true);
                else setPin("");
              }}
              className="flex gap-3"
            >
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="PIN"
                className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-lg tracking-widest text-cyan-200 outline-none focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-500/40"
              />
              <button
                type="submit"
                className="rounded-lg bg-fuchsia-500 px-4 py-2 text-sm font-bold text-white hover:bg-fuchsia-400"
              >
                Entrar
              </button>
            </form>
          </div>
        ) : (
          <div className="flex max-h-[calc(90vh-60px)] flex-col">
            <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-3">
              <button
                type="button"
                onClick={() => setSyncOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Sincronización
              </button>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-800 px-5 py-3">
              {(["all", "pending", "live", "finished"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    filter === f
                      ? "bg-fuchsia-500/20 text-fuchsia-200"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-2">
                {visible.map((m) => (
                  <AdminMatchRow
                    key={m.id}
                    match={m}
                    onSetStatus={adminSetStatus}
                    onSetLive={adminSetLiveScore}
                    onFinalize={adminFinalizeMatch}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <DataSyncModal open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
}

function AdminMatchRow({
  match,
  onSetStatus,
  onSetLive,
  onFinalize,
}: {
  match: Match;
  onSetStatus: (id: string, s: "pending" | "live" | "finished") => void;
  onSetLive: (id: string, a: number | null, b: number | null) => void;
  onFinalize: (id: string, a: number, b: number) => void;
}) {
  const [a, setA] = useState<number>(
    match.live_score_a ?? match.final_score_a ?? 0,
  );
  const [b, setB] = useState<number>(
    match.live_score_b ?? match.final_score_b ?? 0,
  );

  const locked = match.status === "finished";

  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border p-3 md:flex-row md:items-center md:justify-between ${
        match.status === "live"
          ? "border-fuchsia-500/40 bg-fuchsia-500/5"
          : match.status === "finished"
            ? "border-lime-400/30 bg-slate-900/60"
            : "border-slate-800 bg-slate-900/60"
      }`}
    >
      <div className="flex-1">
        <p className="text-xs uppercase tracking-wider text-slate-500">
          Grupo {match.groupId} · {match.id}
        </p>
        <p className="text-sm font-semibold text-slate-100">
          {match.home} <span className="text-slate-500">vs</span> {match.away}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          disabled={locked}
          value={a}
          onChange={(e) => {
            const v = Math.max(0, Number(e.target.value) || 0);
            setA(v);
            if (match.status === "live") onSetLive(match.id, v, b);
          }}
          className="h-9 w-14 rounded-lg border border-slate-700 bg-slate-950 text-center font-mono text-sm text-cyan-200 outline-none focus:border-cyan-400 disabled:opacity-50"
        />
        <span className="text-slate-500">:</span>
        <input
          type="number"
          min={0}
          disabled={locked}
          value={b}
          onChange={(e) => {
            const v = Math.max(0, Number(e.target.value) || 0);
            setB(v);
            if (match.status === "live") onSetLive(match.id, a, v);
          }}
          className="h-9 w-14 rounded-lg border border-slate-700 bg-slate-950 text-center font-mono text-sm text-cyan-200 outline-none focus:border-cyan-400 disabled:opacity-50"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {match.status !== "live" && match.status !== "finished" && (
          <button
            type="button"
            onClick={() => {
              onSetStatus(match.id, "live");
              onSetLive(match.id, a, b);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-500/20 px-3 py-1.5 text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-500/30"
          >
            <Radio className="h-3 w-3" />
            Iniciar Live
          </button>
        )}
        {match.status === "live" && (
          <button
            type="button"
            onClick={() => onFinalize(match.id, a, b)}
            className="rounded-lg bg-lime-400/20 px-3 py-1.5 text-xs font-bold text-lime-300 hover:bg-lime-400/30"
          >
            Finalizar
          </button>
        )}
        {match.status === "finished" && (
          <button
            type="button"
            onClick={() => onSetStatus(match.id, "live")}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
          >
            Reabrir
          </button>
        )}
      </div>
    </div>
  );
}
