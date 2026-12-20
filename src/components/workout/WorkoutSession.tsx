"use client";

import type { GhostExercise, ISODate, RoutineDay, SetLog } from "@/types/domain";
import { useMemo } from "react";
import { useRestTimer } from "@/hooks/useRestTimer";
import { useSetSync } from "@/hooks/useSetSync";
import { SyncStatus } from "@/components/workout/SyncStatus";
import { ExerciseCard } from "@/components/workout/ExerciseCard";
import { RestTimerBar } from "@/components/workout/RestTimerBar";

/**
 * Pantalla activa del entreno. Es el ÚNICO dueño del temporizador:
 * cualquier serie que marques con ✓ lo (re)inicia con el descanso de ese ejercicio.
 *
 * También es dueño del guardado a prueba de mala señal (useSetSync): las series
 * sin subir se mezclan con las del servidor para que la pantalla (Ghost, ajuste
 * serie a serie) siga funcionando aunque no haya internet.
 */
export function WorkoutSession({
  date,
  day,
  sets,
  ghost,
}: {
  date: ISODate;
  day: RoutineDay;
  sets: SetLog[];
  ghost: Record<string, GhostExercise>;
}) {
  const timer = useRestTimer(180);
  const sync = useSetSync();

  // Lo pendiente en el celular gana sobre lo que dice el servidor (es más nuevo).
  const merged = useMemo(() => {
    const local = sync.pending.filter((p) => p.date === date);
    if (local.length === 0) return sets;
    const key = (exerciseId: string, n: number) => `${exerciseId}|${n}`;
    const map = new Map(sets.map((s) => [key(s.exercise_id, s.set_number), s]));
    for (const p of local) {
      map.set(key(p.exerciseId, p.setNumber), {
        exercise_id: p.exerciseId,
        set_number: p.setNumber,
        weight_kg: p.weightKg,
        reps: p.reps,
        reps_left: p.repsLeft ?? null,
        completed: p.completed,
      });
    }
    return [...map.values()];
  }, [sets, sync.pending, date]);

  return (
    <>
      {/* pb-24: que la barra del temporizador no tape el último ejercicio */}
      <SyncStatus online={sync.online} pending={sync.pending.length} syncing={sync.syncing} onRetry={sync.flush} />
      <div className="grid gap-3 pb-24 xl:grid-cols-2 xl:items-start">
        {day.exercises.map((ex) => (
          <ExerciseCard
            key={`${day.id}-${ex.id}`}
            exercise={ex}
            sets={merged.filter((s) => s.exercise_id === ex.exercise_id)}
            ghost={ghost[ex.exercise_id]}
            ghostUnilateral={ghost[`${ex.exercise_id}:uni`]}
            onSave={(setNumber, v) =>
              sync.save({ date, routineDayId: day.id, exerciseId: ex.exercise_id, setNumber, ...v })
            }
            onSetCompleted={(rest) => timer.start(rest)}
          />
        ))}
      </div>

      <RestTimerBar
        status={timer.status}
        remainingMs={timer.remainingMs}
        totalMs={timer.totalMs}
        onPause={timer.pause}
        onResume={timer.resume}
        onReset={timer.reset}
        onSkip={timer.skip}
      />
    </>
  );
}
