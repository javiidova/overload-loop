"use client";

import { Fragment, useOptimistic, useTransition } from "react";
import type { GhostExercise, RoutineExercise, SetLog } from "@/types/domain";
import { adviseNextSet, ghostLabel, recommend, type RecommendationKind } from "@/lib/progression";
import { Icon, type IconName } from "@/components/ui/Icon";
import { SetRow } from "@/components/workout/SetRow";
import { setUnilateral } from "@/app/(app)/workout/actions";

const REC_STYLE: Record<RecommendationKind, { icon: IconName; cls: string }> = {
  increase: { icon: "arrowUp", cls: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
  hold: { icon: "target", cls: "border-indigo-400/30 bg-indigo-400/10 text-indigo-200" },
  deload: { icon: "arrowDown", cls: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  first: { icon: "sparkles", cls: "border-white/10 bg-white/5 text-slate-200" },
};

/**
 * Un ejercicio: prescripción, lo que hiciste la última vez (Ghost Mode),
 * la recomendación de hoy (doble progresión) y una fila por serie.
 */
export function ExerciseCard({
  exercise,
  sets,
  ghost: ghostBilateral,
  ghostUnilateral,
  onSave,
  onSetCompleted,
}: {
  exercise: RoutineExercise;
  sets: SetLog[];
  /** Última vez a 2 manos. */
  ghost: GhostExercise | undefined;
  /** Última vez a 1 mano. */
  ghostUnilateral: GhostExercise | undefined;
  onSave: (
    setNumber: number,
    v: { weightKg: number | null; reps: number | null; repsLeft: number | null; unilateral: boolean; completed: boolean },
  ) => Promise<void>;
  onSetCompleted: (restSeconds: number) => void;
}) {
  const bySet = new Map(sets.map((s) => [s.set_number, s]));
  const doneCount = sets.filter((s) => s.completed).length;
  const complete = doneCount >= exercise.sets;
  const numbers = Array.from({ length: exercise.sets }, (_, i) => i + 1);
  // Optimista: el interruptor cambia al instante y se guarda en segundo plano.
  const [unilateral, setUnilateralOptimistic] = useOptimistic(exercise.is_unilateral);
  // Solo se compara contra el mismo modo: 15 kg a una mano no es "bajar" desde 47 kg a dos.
  const last = unilateral ? ghostUnilateral : ghostBilateral;
  // Y en máquinas, solo contra el mismo gimnasio: lo del otro queda como referencia.
  const ghost = last?.other_gym ? undefined : last;
  const rec = recommend(exercise, ghost);
  const [, startTransition] = useTransition();
  function toggleUnilateral(next: boolean) {
    if (next === unilateral) return;
    startTransition(async () => {
      setUnilateralOptimistic(next);
      try {
        await setUnilateral(exercise.id, next);
      } catch {
        // Sin señal: el cambio no se guardó y el interruptor vuelve a su estado real.
      }
    });
  }
  const style = REC_STYLE[rec.kind];

  return (
    <section
      className={`rounded-2xl border bg-slate-900/70 p-4 shadow-xl shadow-black/20 transition ${
        complete ? "border-emerald-400/30" : "border-white/[0.06]"
      }`}
    >
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-tight text-white">{exercise.name}</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {exercise.sets} series · {exercise.min_reps}–{exercise.max_reps} reps · {Math.round(exercise.rest_seconds / 60 * 10) / 10} min
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Unilateral: chip discreto. Activo = reps por lado (Der./Izq.) en cada serie. */}
          <button
            type="button"
            aria-pressed={unilateral}
            aria-label="Unilateral"
            title={unilateral ? "Unilateral: reps por lado. Toca para volver a normal" : "Toca si lo haces unilateral (un brazo/pierna a la vez)"}
            onClick={() => toggleUnilateral(!unilateral)}
            className={`rounded-full border px-2 py-1 text-[10px] font-bold tracking-wide transition active:scale-95 ${
              unilateral
                ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                : "border-white/10 text-slate-500 hover:text-slate-300"
            }`}
          >
            UNI
          </button>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              complete ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-slate-400"
            }`}
          >
            {complete && <Icon name="check" size={12} strokeWidth={3} />}
            {doneCount}/{exercise.sets}
          </span>
        </div>
      </header>

      {/* Ghost Mode: la última vez que hiciste este ejercicio en este mismo modo */}
      {ghost && (
        <p className="mb-2 flex items-center gap-2 text-xs text-slate-400">
          <Icon name="history" size={14} className="shrink-0 text-slate-500" />
          <span>
            {unilateral ? "Última vez (a 1 mano)" : "Última vez"}: <span className="font-semibold text-slate-200">{ghostLabel(ghost)}</span>
          </span>
        </p>
      )}

      {last?.other_gym && (
        <p className="mb-2 flex items-center gap-2 text-xs text-slate-500">
          <Icon name="history" size={14} className="shrink-0" />
          <span>
            Referencia de {last.gym_name ?? "otro gimnasio"}: {ghostLabel(last)}
          </span>
        </p>
      )}

      {/* Recomendación de hoy */}
      <div className={`mb-3 flex gap-2.5 rounded-xl border px-3 py-2 ${style.cls}`}>
        <Icon name={style.icon} size={16} className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{last?.other_gym ? "Primera vez en este gimnasio" : rec.title}</p>
          <p className="text-[11px] leading-snug opacity-80">{last?.other_gym ? `Es otra máquina, así que el peso puede cambiar. ${rec.reason}` : rec.reason}</p>
        </div>
      </div>

      <div className="mb-1 flex items-center gap-2 px-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
        <span className="w-8 text-center">Serie</span>
        <span className="flex-1 text-center">kg</span>
        {unilateral ? (
          <>
            <span className="flex-1 text-center">Der.</span>
            <span className="flex-1 text-center">Izq.</span>
          </>
        ) : (
          <span className="flex-1 text-center">Reps</span>
        )}
        <span className="w-12" />
        <span className="w-14" />
      </div>
      <ul className="space-y-2">
        {numbers.map((n) => {
          const ghostSet = ghost?.sets.find((s) => s.set_number === n);
          // Ajuste en vivo: si ya hiciste la serie anterior y esta no, mira cómo te fue.
          const prev = bySet.get(n - 1);
          const current = bySet.get(n);
          const advice =
            prev?.completed && prev.reps !== null && !current?.completed
              ? adviseNextSet(exercise, {
                  weight_kg: prev.weight_kg,
                  reps: unilateral && prev.reps_left !== null ? Math.min(prev.reps, prev.reps_left) : prev.reps,
                })
              : null;
          // kg sugerido: el ajuste en vivo; si no, la recomendación del día; si no, tu serie anterior.
          const suggestedKg =
            advice?.weight_kg ?? rec.weight_kg ?? ghostSet?.weight_kg ?? prev?.weight_kg ?? null;
          return (
            <Fragment key={n}>
              {advice && advice.kind !== "keep" && (
                <li
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug ${
                    advice.kind === "up" ? "bg-amber-400/10 text-amber-200" : "bg-sky-400/10 text-sky-200"
                  }`}
                >
                  <Icon name={advice.kind === "up" ? "arrowUp" : "arrowDown"} size={13} className="mt-0.5 shrink-0" />
                  <span>
                    <span className="font-semibold">S{n}: {advice.title}.</span>{" "}
                    <span className="opacity-80">{advice.reason}</span>
                  </span>
                </li>
              )}
            <SetRow
              setNumber={n}
              unilateral={unilateral}
              initial={bySet.get(n)}
              ghost={ghostSet}
              suggestedKg={suggestedKg}
              targetReps={rec.target_reps[n - 1] ?? null}
              onSave={(v) => onSave(n, { ...v, unilateral })}
              onCompleted={() => onSetCompleted(exercise.rest_seconds)}
            />
            </Fragment>
          );
        })}
      </ul>
    </section>
  );
}
