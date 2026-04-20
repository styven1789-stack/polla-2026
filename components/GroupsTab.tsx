"use client";

import { Check, Lock, Unlock } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function GroupsTab() {
  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const groups = useAppStore((s) => s.groups);
  const setGroupPrediction = useAppStore((s) => s.setGroupPrediction);

  const user = users.find((u) => u.id === currentUserId) ?? null;

  if (!user) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 text-center text-amber-200">
        Selecciona o crea un jugador para cargar tus pronósticos de grupo.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => {
        const pred = user.groupPredictions[g.id];
        const first = pred?.first ?? "";
        const second = pred?.second ?? "";
        const locked = g.is_locked;

        const handlePick = (position: "first" | "second", team: string) => {
          if (locked) return;
          const toggled = pred?.[position] === team ? "" : team;
          setGroupPrediction(user.id, g.id, {
            first: position === "first" ? toggled : first,
            second: position === "second" ? toggled : second,
          });
        };

        return (
          <div
            key={g.id}
            className={`rounded-2xl border p-4 shadow-lg transition ${
              locked
                ? "border-fuchsia-500/40 bg-fuchsia-500/5"
                : "border-cyan-500/20 bg-slate-900/60"
            }`}
          >
            <header className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-100">
                Grupo {g.id}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  locked
                    ? "bg-fuchsia-500/20 text-fuchsia-300"
                    : "bg-lime-400/15 text-lime-300"
                }`}
              >
                {locked ? (
                  <>
                    <Lock className="h-3 w-3" />
                    Bloqueado
                  </>
                ) : (
                  <>
                    <Unlock className="h-3 w-3" />
                    {g.match_count}/4
                  </>
                )}
              </span>
            </header>

            <PositionRow
              label="1° puesto"
              accentClass="text-amber-300"
              selected={first}
              disabledTeam={second}
              teams={g.teams}
              locked={locked}
              onPick={(team) => handlePick("first", team)}
            />

            <div className="my-4 border-t border-slate-800" />

            <PositionRow
              label="2° puesto"
              accentClass="text-slate-300"
              selected={second}
              disabledTeam={first}
              teams={g.teams}
              locked={locked}
              onPick={(team) => handlePick("second", team)}
            />

            {locked && (
              <p className="mt-3 text-center text-[10px] uppercase tracking-[0.15em] text-fuchsia-300/80">
                Grupo bloqueado · sin ediciones
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PositionRow({
  label,
  accentClass,
  selected,
  disabledTeam,
  teams,
  locked,
  onPick,
}: {
  label: string;
  accentClass: string;
  selected: string;
  disabledTeam: string;
  teams: string[];
  locked: boolean;
  onPick: (team: string) => void;
}) {
  return (
    <div>
      <p
        className={`mb-2 text-[10px] font-black uppercase tracking-[0.2em] ${accentClass}`}
      >
        {label}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {teams.map((t) => {
          const isSelected = selected === t;
          const isDisabled = locked || (disabledTeam === t && !isSelected);
          return (
            <TeamTile
              key={t}
              team={t}
              selected={isSelected}
              disabled={isDisabled}
              onClick={() => onPick(t)}
            />
          );
        })}
      </div>
    </div>
  );
}

function TeamTile({
  team,
  selected,
  disabled,
  onClick,
}: {
  team: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled && !selected}
      onClick={onClick}
      className={`relative flex min-h-[56px] items-center justify-center rounded-xl border px-2 py-2 text-xs font-bold transition active:scale-95 ${
        selected
          ? "border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_20px_-6px_rgba(34,211,238,0.8)]"
          : disabled
            ? "border-slate-800 bg-slate-900/40 text-slate-600 opacity-40"
            : "border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-200"
      }`}
    >
      {selected && (
        <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-cyan-300" />
      )}
      <span className="text-center leading-tight">{team}</span>
    </button>
  );
}
