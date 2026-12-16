"use client";

import { formatClock, type RestTimerStatus } from "@/hooks/useRestTimer";

/**
 * Barra flotante del descanso, justo encima de las pestañas (zona del pulgar).
 * No bloquea nada: puedes seguir escribiendo series mientras corre.
 */
export function RestTimerBar({
  status,
  remainingMs,
  totalMs,
  onPause,
  onResume,
  onReset,
  onSkip,
}: {
  status: RestTimerStatus;
  remainingMs: number;
  totalMs: number;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSkip: () => void;
}) {
  if (status === "idle") return null;

  if (status === "done") {
    return (
      <div
        role="status"
        className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4 pb-[env(safe-area-inset-bottom)]"
      >
        <button
          type="button"
          onClick={onSkip}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/90 px-4 py-3 text-sm font-semibold text-emerald-300 shadow-xl backdrop-blur"
        >
          ✓ Descanso terminado · ¡a por la siguiente serie!
        </button>
      </div>
    );
  }

  const pct = totalMs > 0 ? (remainingMs / totalMs) * 100 : 0;
  const btn = "h-11 rounded-xl px-3 text-xs font-semibold active:opacity-80";

  return (
    <div className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4 pb-[env(safe-area-inset-bottom)]">
      <div className="overflow-hidden rounded-2xl border border-indigo-500/40 bg-slate-900/95 shadow-xl backdrop-blur">
        <div className="h-1 bg-slate-800">
          <div className="h-full bg-indigo-400 transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-2 p-2">
          <div className="flex-1 pl-2" aria-live="off">
            <span className="block text-[10px] uppercase tracking-wide text-slate-400">
              {status === "paused" ? "Pausado" : "Descanso"}
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-100">{formatClock(remainingMs)}</span>
          </div>
          {status === "running" ? (
            <button type="button" onClick={onPause} className={`${btn} bg-slate-800 text-slate-200`}>
              Pausa
            </button>
          ) : (
            <button type="button" onClick={onResume} className={`${btn} bg-indigo-500 text-white`}>
              Seguir
            </button>
          )}
          <button type="button" onClick={onReset} className={`${btn} bg-slate-800 text-slate-200`} aria-label="Reiniciar a 3:00">
            ↺
          </button>
          <button type="button" onClick={onSkip} className={`${btn} bg-slate-800 text-slate-200`}>
            Saltar
          </button>
        </div>
      </div>
    </div>
  );
}
