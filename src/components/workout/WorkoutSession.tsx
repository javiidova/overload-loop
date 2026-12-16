"use client";

import type { GhostExercise, ISODate, RoutineDay, SetLog } from "@/types/domain";
import { saveSet } from "@/app/(app)/workout/actions";
import { useRestTimer } from "@/hooks/useRestTimer";
import { ExerciseCard } from "@/components/workout/ExerciseCard";
import { RestTimerBar } from "@/components/workout/RestTimerBar";

/**
 * Pantalla activa del entreno. Es el ÚNICO dueño del temporizador:
 * cualquier serie que marques con ✓ lo (re)inicia con el descanso de ese ejercicio.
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

  return (
    <>
      {/* pb-24: que la barra del temporizador no tape el último ejercicio */}
      <div className="space-y-3 pb-24">
        {day.exercises.map((ex) => (
          <ExerciseCard
            key={`${day.id}-${ex.id}`}
            exercise={ex}
            sets={sets.filter((s) => s.exercise_id === ex.exercise_id)}
            ghost={ghost[ex.exercise_id]}
            onSave={(setNumber, v) =>
              saveSet({ date, routineDayId: day.id, exerciseId: ex.exercise_id, setNumber, ...v })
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
