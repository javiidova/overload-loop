import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_GOAL, DEFAULT_MEALS, DEFAULT_ROUTINE } from "@/data/default-plan";

/**
 * Semilla: la primera vez que entras, copia data/default-plan.ts a TUS tablas.
 * Es idempotente: revisa cada parte por separado y solo crea lo que falta,
 * así que llamarla en cada visita es seguro (cuesta 3 consultas pequeñas).
 *
 * No mandamos `user_id`: la columna tiene `default auth.uid()` en SQL,
 * y el RLS rechazaría cualquier otro valor de todos modos.
 */
export async function ensureUserPlan(supabase: SupabaseClient): Promise<void> {
  const [goals, meals, days] = await Promise.all([
    supabase.from("user_goals").select("id", { count: "exact", head: true }),
    supabase.from("meals").select("id", { count: "exact", head: true }),
    supabase.from("routine_days").select("id", { count: "exact", head: true }),
  ]);

  if (goals.error || meals.error || days.error) {
    throw new Error("No se pudo leer tu plan en Supabase.");
  }

  if (goals.count === 0) await seedGoal(supabase);
  if (meals.count === 0) await seedMeals(supabase);
  if (days.count === 0) await seedRoutine(supabase);
}

async function seedGoal(supabase: SupabaseClient) {
  // valid_from antiguo: la meta inicial aplica también a días pasados que registres.
  const { error } = await supabase
    .from("user_goals")
    .insert({ ...DEFAULT_GOAL, valid_from: "2020-01-01" });
  if (error) throw error;
}

async function seedMeals(supabase: SupabaseClient) {
  for (const [mealIndex, meal] of DEFAULT_MEALS.entries()) {
    const { data, error } = await supabase
      .from("meals")
      .insert({ name: meal.name, position: mealIndex })
      .select("id")
      .single();
    if (error) throw error;

    const items = meal.items.map((item, i) => ({ ...item, meal_id: data.id, position: i }));
    const res = await supabase.from("meal_items").insert(items);
    if (res.error) throw res.error;
  }
}

async function seedRoutine(supabase: SupabaseClient) {
  // 1) Catálogo de ejercicios sin repetir (Press Inclinado aparece en D1 y D5).
  const names = [...new Set(DEFAULT_ROUTINE.flatMap((d) => d.exercises.map((e) => e.name)))];
  const { data: exercises, error: exError } = await supabase
    .from("exercises")
    .upsert(names.map((name) => ({ name })), { onConflict: "user_id,name" })
    .select("id, name");
  if (exError) throw exError;
  const exerciseId = new Map(exercises.map((e) => [e.name, e.id as string]));

  // 2) Días de la rutina.
  const { data: days, error: dayError } = await supabase
    .from("routine_days")
    .insert(DEFAULT_ROUTINE.map(({ day_number, name, is_rest }) => ({ day_number, name, is_rest })))
    .select("id, day_number");
  if (dayError) throw dayError;
  const dayId = new Map(days.map((d) => [d.day_number as number, d.id as string]));

  // 3) Qué ejercicios lleva cada día.
  const rows = DEFAULT_ROUTINE.flatMap((day) =>
    day.exercises.map((ex, i) => ({
      routine_day_id: dayId.get(day.day_number),
      exercise_id: exerciseId.get(ex.name),
      position: i,
      sets: ex.sets,
      min_reps: ex.min_reps,
      max_reps: ex.max_reps,
    })),
  );
  const { error } = await supabase.from("routine_exercises").insert(rows);
  if (error) throw error;
}
