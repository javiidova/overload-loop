"use client";

import { formatClock, type RestTimerStatus } from "@/hooks/useRestTimer";
import { Icon } from "@/components/ui/Icon";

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
      <div role="status" className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-6 md:right-8 md:w-96 md:px-0">
        <button
          type="button"
          onClick={onSkip}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/90 px-4 py-3.5 text-sm font-semibold text-emerald-200 shadow-2xl backdrop-blur-xl"
        >
          <Icon name="check" size={18} strokeWidth={3} />
          Descanso terminado · ¡a por la siguiente serie!
        </button>
      </div>
    );
  }

  const pct = totalMs > 0 ? (remainingMs / totalMs) * 100 : 0;
  const btn =
    "flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-slate-200 transition hover:bg-white/10 active:scale-95";

  return (
    <div className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-6 md:right-8 md:w-96 md:px-0">
      <div className="overflow-hidden rounded-2xl border border-indigo-400/30 bg-slate-900/95 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="h-1 bg-white/5">
          <div className="h-full bg-indigo-400 transition-[width] duration-200 ease-linear" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-2 p-2 pl-4">
          <Icon name="timer" size={20} className="text-indigo-300" />
          <div className="flex-1" aria-live="off">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              {status === "paused" ? "Pausado" : "Descanso"}
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums leading-none text-white">
              {formatClock(remainingMs)}
            </span>
          </div>
          {status === "running" ? (
            <button type="button" onClick={onPause} aria-label="Pausar" className={btn}>
              <Icon name="pause" size={18} />
            </button>
          ) : (
            <button type="button" onClick={onResume} aria-label="Seguir" className={`${btn} bg-indigo-500 text-white hover:bg-indigo-400`}>
              <Icon name="play" size={18} />
            </button>
          )}
          <button type="button" onClick={onReset} aria-label="Reiniciar descanso" className={btn}>
            <Icon name="reset" size={18} />
          </button>
          <button type="button" onClick={onSkip} aria-label="Saltar descanso" className={btn}>
            <Icon name="skip" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
