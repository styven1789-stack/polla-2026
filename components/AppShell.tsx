"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
  Trophy,
  Users2,
} from "lucide-react";
import { Dashboard } from "./Dashboard";
import { PredictionsTab } from "./PredictionsTab";
import { GroupsTab } from "./GroupsTab";
import { AdminModal } from "./AdminModal";
import { UserSwitcher } from "./UserSwitcher";

type Tab = "dashboard" | "predictions" | "groups";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Tabla", icon: LayoutDashboard },
  { id: "predictions", label: "Pronósticos", icon: ListChecks },
  { id: "groups", label: "Grupos", icon: Users2 },
];

export function AppShell() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [adminOpen, setAdminOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.12),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(217,70,239,0.1),transparent_50%)]" />

      <header className="relative border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-cyan-400/40 bg-cyan-500/10 p-1.5 text-cyan-300 shadow-[0_0_20px_-5px_rgba(34,211,238,0.7)]">
              <Trophy className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-black tracking-tight text-slate-50">
                Polla <span className="text-cyan-300">29</span>
              </h1>
              <p className="text-[9px] uppercase tracking-[0.2em] text-slate-500">
                Mundial 2026
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 p-2 text-fuchsia-200 hover:bg-fuchsia-500/20"
            aria-label="Admin"
            title="Admin"
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto max-w-md px-4 pb-3">
          {hydrated && <UserSwitcher />}
        </div>
      </header>

      <main className="relative mx-auto max-w-md px-4 py-4 pb-28">
        {!hydrated ? (
          <div className="animate-pulse text-sm text-slate-500">
            Cargando estado local…
          </div>
        ) : (
          <>
            {tab === "dashboard" && <Dashboard />}
            {tab === "predictions" && <PredictionsTab />}
            {tab === "groups" && <GroupsTab />}
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-cyan-500/20 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-md">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex flex-1 flex-col items-center gap-1 px-2 py-3 text-[11px] font-bold transition ${
                  active
                    ? "text-cyan-300"
                    : "text-slate-500 hover:text-slate-200"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-5 w-5" />
                {t.label}
                {active && (
                  <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-lime-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}
