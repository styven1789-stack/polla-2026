"use client";

import { useState } from "react";
import { UserPlus, Users, X } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function UserSwitcher() {
  const users = useAppStore((s) => s.users);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const addUser = useAppStore((s) => s.addUser);
  const removeUser = useAppStore((s) => s.removeUser);

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  const handleAdd = () => {
    if (!name.trim()) return;
    addUser(name);
    setName("");
    setAdding(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Users className="h-4 w-4 text-cyan-400" />
        Jugador:
      </div>
      <select
        value={currentUserId ?? ""}
        onChange={(e) => setCurrentUser(e.target.value || null)}
        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-cyan-400"
      >
        <option value="">— selecciona —</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
      {currentUserId && (
        <button
          type="button"
          onClick={() => {
            if (confirm("¿Eliminar este jugador?")) removeUser(currentUserId);
          }}
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
          aria-label="Eliminar jugador"
          title="Eliminar jugador actual"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      {adding ? (
        <div className="flex items-center gap-1">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAdd();
              if (e.key === "Escape") setAdding(false);
            }}
            placeholder="Nombre"
            className="w-36 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="rounded-lg bg-cyan-500 px-2 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            OK
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Nuevo
        </button>
      )}
    </div>
  );
}
