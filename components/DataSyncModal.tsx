"use client";

import { useRef, useState } from "react";
import { Download, Upload, X, AlertTriangle } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { downloadJson } from "@/lib/download";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function DataSyncModal({ open, onClose }: Props) {
  const exportState = useAppStore((s) => s.exportState);
  const importState = useAppStore((s) => s.importState);
  const importUserPredictions = useAppStore((s) => s.importUserPredictions);
  const resetAll = useAppStore((s) => s.resetAll);

  const [message, setMessage] = useState<
    { kind: "ok" | "err"; text: string } | null
  >(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleDownload = () => {
    const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
    downloadJson(exportState(), `polla-2026-${stamp}.json`);
    setMessage({ kind: "ok", text: "Estado completo descargado." });
  };

  const handleFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { schema?: unknown };
      if (parsed?.schema === "polla-2026-user-v1") {
        const res = importUserPredictions(parsed);
        if (res.ok)
          setMessage({
            kind: "ok",
            text: `Pronósticos de "${res.userName}" cargados.`,
          });
        else setMessage({ kind: "err", text: res.error });
        return;
      }
      const res = importState(parsed);
      if (res.ok)
        setMessage({ kind: "ok", text: "Estado completo importado." });
      else setMessage({ kind: "err", text: res.error });
    } catch {
      setMessage({ kind: "err", text: "No se pudo leer el archivo JSON." });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-950 shadow-[0_0_40px_-10px_rgba(34,211,238,0.5)]">
        <header className="flex items-center justify-between border-b border-cyan-500/20 bg-slate-900/60 px-5 py-3">
          <h2 className="text-lg font-bold text-cyan-200">Sincronización de datos</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          <p className="text-sm text-slate-300">
            Exporta el estado completo o carga un archivo. El sistema detecta
            automáticamente si es un estado completo o la polla de un jugador.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Download className="h-4 w-4" />
              Descargar JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-lime-400/40 bg-lime-400/10 px-4 py-3 text-sm font-bold text-lime-300 transition hover:bg-lime-400/20"
            >
              <Upload className="h-4 w-4" />
              Cargar JSON
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />

          {message && (
            <div
              className={`rounded-lg border px-3 py-2 text-sm ${
                message.kind === "ok"
                  ? "border-lime-400/30 bg-lime-400/10 text-lime-200"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
            <div className="flex items-center gap-2 text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Zona peligrosa
              </span>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-2 text-xs text-rose-200 underline underline-offset-2 hover:text-rose-100"
              >
                Restablecer estado (borra todo)
              </button>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-rose-200">¿Seguro?</span>
                <button
                  type="button"
                  onClick={() => {
                    resetAll();
                    setConfirmReset(false);
                    setMessage({ kind: "ok", text: "Estado reiniciado." });
                  }}
                  className="rounded-md bg-rose-500 px-2 py-1 text-xs font-bold text-white hover:bg-rose-400"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
