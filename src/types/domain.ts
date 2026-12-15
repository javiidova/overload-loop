/**
 * Tipos del dominio de Overload.
 * Son el "contrato" entre la base de datos, la lógica (lib/) y la UI (components/).
 * Los nombres de campos siguen a las columnas de Supabase (snake_case)
 * para no tener que traducir en cada consulta.
 */

/** Fecha sin hora en formato ISO: "2026-12-15". */
export type ISODate = string;

/** Los tres macros que controla la app. */
export interface Macros {
  kcal: number;
  protein_g: number;
  carbs_g: number;
}

/** Meta diaria vigente desde `valid_from`. */
export interface Goal extends Macros {
  valid_from: ISODate;
}

/** Ingrediente de un bloque de comida (ej. "4 Huevos"). */
export interface MealItem extends Macros {
  id: string;
  meal_id: string;
  name: string;
  position: number;
}

/** Bloque de comida del plan (ej. "Desayuno") con sus ingredientes. */
export interface Meal {
  id: string;
  name: string;
  position: number;
  items: MealItem[];
}

/** Lo que consumiste un día: del plan (`plan`) o escrito a mano (`custom`). */
export interface FoodLog extends Macros {
  id: string;
  log_date: ISODate;
  source: "plan" | "custom";
  meal_item_id: string | null;
  name: string;
  created_at: string;
}

/** Todo lo que necesita la pantalla de Nutrición para una fecha. */
export interface DayNutrition {
  date: ISODate;
  goal: Goal | null;
  meals: Meal[];
  logs: FoodLog[];
  totals: Macros;
}
