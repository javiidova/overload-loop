import type { SupabaseClient } from "@supabase/supabase-js";
import type { GhostExercise, ISODate, RoutineDay, SetLog, WeekSummary, WorkoutDay } from "@/types/domain";
import { addDays, routineDayFor } from "@/lib/dates";

/**
 * Lecturas del módulo de Rutina. Solo leen; las escrituras viven en
 * app/(app)/workout/actions.ts. El RLS garantiza que solo vuelven TUS filas.
 *
 * ¿Qué día de rutina se muestra?
 *   1. El que elijas en la pantalla (?day=1..7), si lo elegiste.
 *   2. Si ya entrenaste esa fecha, el día que registraste.
 *   3. Si no, el que toca por calendario (lunes = D1 ... domingo = D7).
 */
export async function getWorkoutDay(
  supabase: SupabaseClient,
  date: ISODate,
  dayOverride: number | null,
): Promise<WorkoutDay> {
  const weekStart = addDays(date, 1 - routineDayFor(date));

  const [daysRes, sessionRes, weekRes] = await Promise.all([
    supabase
      .from("routine_days")
      .select(
        "id, day_number, name, is_rest, exercises:routine_exercises(id, position, sets, min_reps, max_reps, rest_seconds, exercise:exercises(id, name))",
      )
      .order("day_number"),
    supabase.from("workout_sessions").select("id, routine_day_id").eq("session_date", date).maybeSingle(),
    // La vista calendar_days ya resume cada fecha: ¿hubo comida? ¿hubo entreno?
    supabase
      .from("calendar_days")
      .select("log_date, has_food, has_workout")
      .gte("log_date", weekStart)
      .lte("log_date", addDays(weekStart, 6)),
  ]);
  if (daysRes.error) throw daysRes.error;
  if (sessionRes.error) throw sessionRes.error;
  if (weekRes.error) throw weekRes.error;

  const days: RoutineDay[] = (daysRes.data ?? []).map((d) => ({
    id: d.id,
    day_number: d.day_number,
    name: d.name,
    is_rest: d.is_rest,
    exercises: (d.exercises ?? [])
      .map((re) => {
        // PostgREST devuelve la relación "muchos a uno" como objeto.
        const ex = re.exercise as unknown as { id: string; name: string };
        return {
          id: re.id,
          exercise_id: ex.id,
          name: ex.name,
          position: re.position,
          sets: re.sets,
          min_reps: re.min_reps,
          max_reps: re.max_reps,
          rest_seconds: re.rest_seconds,
        };
      })
      .sort((a, b) => a.position - b.position),
  }));

  const session = sessionRes.data;
  const day =
    days.find((d) => d.day_number === dayOverride) ??
    days.find((d) => d.id === session?.routine_day_id) ??
    days.find((d) => d.day_number === routineDayFor(date)) ??
    null;

  const [sets, ghost] = await Promise.all([
    session ? getSets(supabase, session.id) : Promise.resolve([]),
    day && !day.is_rest ? getGhost(supabase, day.id, date) : Promise.resolve({}),
  ]);

  const weekRows = weekRes.data ?? [];
  const week: WeekSummary = {
    week_start: weekStart,
    workouts_done: weekRows.filter((r) => r.has_workout).length,
    workouts_planned: days.filter((d) => !d.is_rest).length,
    food_days: weekRows.filter((r) => r.has_food).length,
    days_elapsed: routineDayFor(date),
  };

  return {
    date,
    days: days.map(({ id, day_number, name, is_rest }) => ({ id, day_number, name, is_rest })),
    day,
    sets,
    ghost,
    week,
  };
}

async function getSets(supabase: SupabaseClient, sessionId: string): Promise<SetLog[]> {
  const { data, error } = await supabase
    .from("set_logs")
    .select("exercise_id, set_number, weight_kg, reps, completed_at")
    .eq("session_id", sessionId);
  if (error) throw error;
  return (data ?? []).map((s) => ({
    exercise_id: s.exercise_id,
    set_number: s.set_number,
    weight_kg: s.weight_kg === null ? null : Number(s.weight_kg),
    reps: s.reps,
    completed: s.completed_at !== null,
  }));
}

/** Ghost Mode: llama a la función SQL get_ghost_sets y agrupa por ejercicio. */
async function getGhost(
  supabase: SupabaseClient,
  routineDayId: string,
  before: ISODate,
): Promise<Record<string, GhostExercise>> {
  const { data, error } = await supabase.rpc("get_ghost_sets", {
    p_routine_day_id: routineDayId,
    p_before: before,
  });
  if (error) throw error;

  const ghost: Record<string, GhostExercise> = {};
  for (const row of (data ?? []) as {
    exercise_id: string;
    session_date: string;
    set_number: number;
    weight_kg: number | string | null;
    reps: number;
  }[]) {
    ghost[row.exercise_id] ??= { session_date: row.session_date, sets: [] };
    ghost[row.exercise_id].sets.push({
      set_number: row.set_number,
      weight_kg: row.weight_kg === null ? null : Number(row.weight_kg),
      reps: row.reps,
    });
  }
  return ghost;
}
