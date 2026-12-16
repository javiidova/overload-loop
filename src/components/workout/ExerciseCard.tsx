"use client";

import type { GhostExercise, RoutineExercise, SetLog } from "@/types/domain";
import { ghostLabel } from "@/lib/progression";
import { SetRow } from "@/components/workout/SetRow";

/**
 * Un ejercicio con su prescripción, la línea fantasma de la semana pasada
 * y una fila por serie (S1, S2, ...).
 */
export function ExerciseCard({
  exercise,
  sets,
  ghost,
  onSave,
  onSetCompleted,
}: {
  exercise: RoutineExercise;
  sets: SetLog[];
  ghost: GhostExercise | undefined;
  onSave: (
    setNumber: number,
    v: { weightKg: number | null; reps: number | null; completed: boolean },
  ) => Promise<void>;
  onSetCompleted: (restSeconds: number) => void;
}) {
  const bySet = new Map(sets.map((s) => [s.set_number, s]));
  const doneCount = sets.filter((s) => s.completed).length;
  const numbers = Array.from({ length: exercise.sets }, (_, i) => i + 1);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3 shadow-lg">
      <header className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">{exercise.name}</h3>
          <p className="text-[11px] text-slate-500">
            {exercise.sets} × {exercise.min_reps}–{exercise.max_reps} reps
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            doneCount >= exercise.sets ? "bg-emerald-400/15 text-emerald-300" : "bg-slate-800 text-slate-400"
          }`}
        >
          {doneCount}/{exercise.sets}
        </span>
      </header>

      {/* Ghost Mode */}
      <p className="mb-2 rounded-lg bg-slate-950/60 px-2 py-1.5 text-[11px] text-slate-400">
        👻 {ghost ? <>Semana pasada: <span className="font-semibold text-slate-300">{ghostLabel(ghost)}</span></> : "Primera vez: hoy marcas la base."}
      </p>

      <ul className="space-y-2">
        {numbers.map((n) => {
          const ghostSet = ghost?.sets.find((s) => s.set_number === n);
          // Sugerencia de kg: lo de la semana pasada en esa serie, si no, tu serie anterior de hoy.
          const suggestedKg = ghostSet?.weight_kg ?? bySet.get(n - 1)?.weight_kg ?? null;
          return (
            <SetRow
              key={n}
              setNumber={n}
              initial={bySet.get(n)}
              ghost={ghostSet}
              suggestedKg={suggestedKg}
              onSave={(v) => onSave(n, v)}
              onCompleted={() => onSetCompleted(exercise.rest_seconds)}
            />
          );
        })}
      </ul>
    </section>
  );
}
