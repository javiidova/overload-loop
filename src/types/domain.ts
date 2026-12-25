/**
 * Tipos del dominio de Overload.
 * Son el "contrato" entre la base de datos, la lógica (lib/) y la UI (components/).
 * Los nombres de campos siguen a las columnas de Supabase (snake_case)
 * para no tener que traducir en cada consulta.
 */

/** Fecha sin hora en formato ISO: "2026-12-15". */
export type ISODate = string;

/** Los macros que controla la app: calorías, proteína, carbos y grasas. */
export interface Macros {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

/** Meta diaria vigente desde `valid_from`. fat_g null = meta antigua, sin grasa definida. */
export interface Goal extends Omit<Macros, "fat_g"> {
  fat_g: number | null;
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

/* ----------------------------- Rutina (Paso 4) ----------------------------- */

/** Ejercicio dentro de un día de rutina, con su prescripción (series y rango de reps). */
export interface RoutineExercise {
  id: string; // id de routine_exercises
  exercise_id: string; // id del catálogo (exercises): clave para historial y Ghost Mode
  name: string;
  position: number;
  sets: number;
  min_reps: number;
  max_reps: number;
  rest_seconds: number;
  /** Se registra por lado: reps del brazo/pierna derecha e izquierda. */
  is_unilateral: boolean;
  /** Cuánto sube la máquina/mancuerna (kg). null = automático. Es del catálogo. */
  weight_step: number | null;
  /** Máquina o polea: historial por gimnasio. false = mancuernas, barra libre o peso corporal. Es del catálogo. */
  per_gym: boolean;
}

/** Gimnasio donde entrenas. Solo uno es el actual. */
export interface Gym {
  id: string;
  name: string;
  is_current: boolean;
}

/** Día de la rutina semanal (D1 PUSH ... D7 DESCANSO). */
export interface RoutineDay {
  id: string;
  day_number: number;
  name: string;
  is_rest: boolean;
  /** Día "si puedo": si no lo haces, no aparece como pendiente. */
  is_optional: boolean;
  exercises: RoutineExercise[];
}

/** Una serie registrada (S1, S2...). weight/reps son null si aún no los escribes. */
export interface SetLog {
  exercise_id: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  /** Solo en ejercicios unilaterales: reps del lado izquierdo (`reps` = derecho). */
  reps_left: number | null;
  completed: boolean;
}

/**
 * Lo que hiciste la última vez en un ejercicio, en un modo (bilateral o unilateral).
 * En WorkoutDay.ghost la clave es `exercise_id` (bilateral) o `exercise_id:uni` (unilateral).
 */
export interface GhostExercise {
  session_date: ISODate;
  /** true = nunca lo hiciste en este gimnasio: es solo una referencia, no se compara contra esto. */
  other_gym: boolean;
  gym_name: string | null;
  sets: { set_number: number; weight_kg: number | null; reps: number }[];
}

/** Resumen de constancia de la semana (lunes a domingo). */
export interface WeekSummary {
  week_start: ISODate;
  workouts_done: number;
  workouts_planned: number;
  food_days: number;
  days_elapsed: number;
}

/** Todo lo que necesita la pantalla de Rutina para una fecha. */
export interface WorkoutDay {
  date: ISODate;
  days: Pick<RoutineDay, "id" | "day_number" | "name" | "is_rest" | "is_optional">[];
  day: RoutineDay | null;
  sets: SetLog[];
  ghost: Record<string, GhostExercise>;
  week: WeekSummary;
  gyms: Gym[];
  /** Gimnasio de la sesión de esta fecha o, si aún no hay, el actual. */
  gym_id: string | null;
  /** Días de entreno de esta semana que quedaron sin hacer antes de `date`. */
  pending: PendingDay[];
}

export interface PendingDay {
  day_number: number;
  name: string;
  date: ISODate;
}

/* --------------------------- Calendario (Paso 5) --------------------------- */

/** Un día del calendario: viene de la vista SQL calendar_days. */
export interface CalendarDay {
  log_date: ISODate;
  has_food: boolean;
  has_workout: boolean;
  totals: Macros;
  sets_done: number;
}

/** Panel de resumen del día elegido en el calendario. */
export interface DaySummary {
  date: ISODate;
  day: CalendarDay | null;
  goal: Goal | null;
  routine: { day_number: number; name: string } | null;
}

/* ---------------------------- Progreso (Paso 6) ---------------------------- */

/** Historial de un ejercicio en un gimnasio (o en todos, si no depende de la máquina), separado por modo. */
export interface ExerciseHistory {
  /** null = historial compartido entre gimnasios, o sesiones sin gimnasio. */
  gym: { id: string; name: string } | null;
  bilateral: ProgressPoint[];
  unilateral: ProgressPoint[];
}

/** Un punto del historial de un ejercicio: lo mejor que hiciste ese día. */
export interface ProgressPoint {
  date: ISODate;
  top_weight: number; // kg de tu serie más pesada
  top_reps: number; // reps que hiciste con ese peso
  e1rm: number; // 1RM estimado (fórmula de Epley), el mejor del día
  volume: number; // Σ kg × reps de todas las series
  sets: number;
}

/* ------------------------------ Peso y objetivo ------------------------------ */

export type GoalType = "maintain" | "bulk" | "cut";

/** Datos para estimar tus calorías. Se guarda el año de nacimiento para que la edad se actualice sola. */
export interface BodyProfile {
  height_cm: number;
  birth_year: number;
  sex: "male" | "female";
  activity: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: GoalType;
}

export interface BodyWeight {
  log_date: ISODate;
  weight_kg: number;
}
