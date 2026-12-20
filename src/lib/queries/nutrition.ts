import type { SupabaseClient } from "@supabase/supabase-js";
import type { DayNutrition, FoodLog, Goal, ISODate, Meal } from "@/types/domain";
import { sumMacros } from "@/lib/macros";

/**
 * Lecturas del módulo de Nutrición. Solo leen; las escrituras viven en
 * app/(app)/nutrition/actions.ts. El RLS garantiza que solo vuelven TUS filas.
 */
export async function getDayNutrition(
  supabase: SupabaseClient,
  date: ISODate,
): Promise<DayNutrition> {
  const [goalRes, mealsRes, logsRes] = await Promise.all([
    // La meta vigente ese día: la más reciente con valid_from <= fecha.
    supabase
      .from("user_goals")
      .select("valid_from, kcal, protein_g, carbs_g, fat_g")
      .lte("valid_from", date)
      .order("valid_from", { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Bloques activos con sus ingredientes activos (join anidado de PostgREST).
    supabase
      .from("meals")
      .select("id, name, position, items:meal_items(id, meal_id, name, kcal, protein_g, carbs_g, fat_g, position, is_active)")
      .eq("is_active", true)
      .order("position"),
    supabase
      .from("food_logs")
      .select("id, log_date, source, meal_item_id, name, kcal, protein_g, carbs_g, fat_g, created_at")
      .eq("log_date", date)
      .order("created_at"),
  ]);

  if (goalRes.error) throw goalRes.error;
  if (mealsRes.error) throw mealsRes.error;
  if (logsRes.error) throw logsRes.error;

  const goal: Goal | null = goalRes.data
    ? {
        valid_from: goalRes.data.valid_from,
        kcal: Number(goalRes.data.kcal),
        protein_g: Number(goalRes.data.protein_g),
        carbs_g: Number(goalRes.data.carbs_g),
        fat_g: goalRes.data.fat_g === null ? null : Number(goalRes.data.fat_g),
      }
    : null;

  const meals: Meal[] = (mealsRes.data ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    position: m.position,
    items: (m.items ?? [])
      .filter((it) => it.is_active)
      .sort((a, b) => a.position - b.position)
      .map((it) => ({
        id: it.id,
        meal_id: it.meal_id,
        name: it.name,
        position: it.position,
        kcal: Number(it.kcal),
        protein_g: Number(it.protein_g),
        carbs_g: Number(it.carbs_g),
        fat_g: Number(it.fat_g ?? 0),
      })),
  }));

  const logs: FoodLog[] = (logsRes.data ?? []).map((l) => ({
    ...l,
    kcal: Number(l.kcal),
    protein_g: Number(l.protein_g),
    carbs_g: Number(l.carbs_g),
    fat_g: Number(l.fat_g ?? 0),
  }));

  return { date, goal, meals, logs, totals: sumMacros(logs) };
}
