import type { SupabaseClient } from "@supabase/supabase-js";
import type { GhostExercise, Gym, ISODate, PendingDay, RoutineDay, SetLog, WeekSummary, WorkoutDay } from "@/types/domain";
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

  const [days, gyms, sessionRes, weekRes, weekSessionsRes] = await Promise.all([
    getRoutine(supabase),
    getGyms(supabase),
    supabase.from("workout_sessions").select("id, routine_day_id, gym_id").eq("session_date", date).maybeSingle(),
    // La vista calendar_days ya resume cada fecha: ¿hubo comida? ¿hubo entreno?
    supabase
      .from("calendar_days")
      .select("log_date, has_food, has_workout")
      .gte("log_date", weekStart)
      .lte("log_date", addDays(weekStart, 6)),
    // Qué días de la rutina ya se entrenaron esta semana (en cualquier fecha).
    supabase
      .from("workout_sessions")
      .select("session_date, routine_day_id")
      .gte("session_date", weekStart)
      .lte("session_date", addDays(weekStart, 6)),
  ]);
  if (sessionRes.error) throw sessionRes.error;
  if (weekRes.error) throw weekRes.error;
  if (weekSessionsRes.error) throw weekSessionsRes.error;

  const session = sessionRes.data;
  const day =
    days.find((d) => d.day_number === dayOverride) ??
    days.find((d) => d.id === session?.routine_day_id) ??
    days.find((d) => d.day_number === routineDayFor(date)) ??
    null;

  const gymId: string | null = session?.gym_id ?? gyms.find((g) => g.is_current)?.id ?? null;

  const [sets, ghost] = await Promise.all([
    session ? getSets(supabase, session.id) : Promise.resolve([]),
    day && !day.is_rest ? getGhost(supabase, day.id, date, gymId) : Promise.resolve({}),
  ]);

  const weekRows = weekRes.data ?? [];
  const week: WeekSummary = {
    week_start: weekStart,
    workouts_done: weekRows.filter((r) => r.has_workout).length,
    workouts_planned: days.filter((d) => !d.is_rest && !d.is_optional).length,
    food_days: weekRows.filter((r) => r.has_food).length,
    days_elapsed: routineDayFor(date),
  };

  // Días de entreno anteriores a hoy en la semana que no se hicieron en ninguna fecha.
  // Los opcionales (ej. pull suave en casa) no cuentan como pendientes.
  // Si hoy ya hay sesión, no molestamos con el aviso.
  const doneDayIds = new Set((weekSessionsRes.data ?? []).map((s) => s.routine_day_id));
  const pending: PendingDay[] = session
    ? []
    : days
        .filter((d) => !d.is_rest && !d.is_optional && d.day_number < routineDayFor(date) && !doneDayIds.has(d.id))
        .map((d) => ({ day_number: d.day_number, name: d.name, date: addDays(weekStart, d.day_number - 1) }));

  return {
    date,
    pending,
    days: days.map(({ id, day_number, name, is_rest, is_optional }) => ({ id, day_number, name, is_rest, is_optional })),
    day,
    sets,
    ghost,
    week,
    gyms,
    gym_id: gymId,
  };
}

/** Tus gimnasios, en el orden en que los agregaste. */
export async function getGyms(supabase: SupabaseClient): Promise<Gym[]> {
  const { data, error } = await supabase.from("gyms").select("id, name, is_current").order("created_at").order("name");
  if (error) throw error;
  return data ?? [];
}

async function getSets(supabase: SupabaseClient, sessionId: string): Promise<SetLog[]> {
  const { data, error } = await supabase
    .from("set_logs")
    .select("exercise_id, set_number, weight_kg, reps, reps_left, completed_at")
    .eq("session_id", sessionId);
  if (error) throw error;
  return (data ?? []).map((s) => ({
    exercise_id: s.exercise_id,
    set_number: s.set_number,
    weight_kg: s.weight_kg === null ? null : Number(s.weight_kg),
    reps: s.reps,
    reps_left: s.reps_left,
    completed: s.completed_at !== null,
  }));
}

/**
 * Ghost Mode: llama a la función SQL get_ghost_sets y agrupa por ejercicio y modo.
 * Clave: `exercise_id` para series a 2 manos, `exercise_id:uni` para series a 1 mano.
 */
async function getGhost(
  supabase: SupabaseClient,
  routineDayId: string,
  before: ISODate,
  gymId: string | null,
): Promise<Record<string, GhostExercise>> {
  const { data, error } = await supabase.rpc("get_ghost_sets", {
    p_routine_day_id: routineDayId,
    p_before: before,
    p_gym_id: gymId,
  });
  if (error) throw error;

  const ghost: Record<string, GhostExercise> = {};
  for (const row of (data ?? []) as {
    exercise_id: string;
    is_unilateral: boolean | null;
    session_date: string;
    set_number: number;
    weight_kg: number | string | null;
    reps: number;
    other_gym: boolean;
    gym_name: string | null;
  }[]) {
    const key = row.is_unilateral ? `${row.exercise_id}:uni` : row.exercise_id;
    ghost[key] ??= {
      session_date: row.session_date,
      other_gym: row.other_gym,
      gym_name: row.gym_name,
      sets: [],
    };
    ghost[key].sets.push({
      set_number: row.set_number,
      weight_kg: row.weight_kg === null ? null : Number(row.weight_kg),
      reps: row.reps,
    });
  }
  return ghost;
}

/**
 * Tu rutina completa: los 7 días con sus ejercicios ordenados.
 * La usan la pantalla de entreno y el editor de rutina.
 */
export async function getRoutine(supabase: SupabaseClient): Promise<RoutineDay[]> {
  const { data, error } = await supabase
    .from("routine_days")
    .select(
      "id, day_number, name, is_rest, is_optional, exercises:routine_exercises(id, position, sets, min_reps, max_reps, rest_seconds, is_unilateral, exercise:exercises(id, name, weight_step, per_gym))",
    )
    .order("day_number");
  if (error) throw error;

  return (data ?? []).map((d) => ({
    id: d.id,
    day_number: d.day_number,
    name: d.name,
    is_rest: d.is_rest,
    is_optional: d.is_optional ?? false,
    exercises: (d.exercises ?? [])
      .map((re) => {
        // PostgREST devuelve la relación "muchos a uno" como objeto.
        const ex = re.exercise as unknown as {
          id: string;
          name: string;
          weight_step: number | string | null;
          per_gym: boolean;
        };
        return {
          id: re.id,
          exercise_id: ex.id,
          name: ex.name,
          position: re.position,
          sets: re.sets,
          min_reps: re.min_reps,
          max_reps: re.max_reps,
          rest_seconds: re.rest_seconds,
          is_unilateral: re.is_unilateral ?? false,
          weight_step: ex.weight_step === null ? null : Number(ex.weight_step),
          per_gym: ex.per_gym,
        };
      })
      .sort((a, b) => a.position - b.position),
  }));
}

/** Nombres de tu catálogo de ejercicios (para autocompletar al añadir). */
export async function getExerciseNames(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase.from("exercises").select("name").order("name");
  if (error) throw error;
  return (data ?? []).map((e) => e.name as string);
}
