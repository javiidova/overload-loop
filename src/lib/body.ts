import type { BodyProfile, BodyWeight, Goal, GoalType, ISODate } from "@/types/domain";
import { addDays, routineDayFor } from "@/lib/dates";

/**
 * Lógica pura de "Peso y objetivo": sin React ni Supabase, fácil de probar.
 *
 * No existe una fórmula exacta de calorías: esto es una ESTIMACIÓN inicial
 * que luego se corrige con tu peso real semana a semana.
 *
 *  1. Metabolismo en reposo (BMR) con Mifflin-St Jeor (la más precisa en adultos):
 *       hombre: 10·kg + 6,25·cm − 5·edad + 5
 *       mujer:  10·kg + 6,25·cm − 5·edad − 161
 *  2. Mantenimiento (TDEE) = BMR × factor de actividad.
 *  3. Objetivo: volumen = +10–15 % (≈ +250 a +400 kcal) · definición = −20 %.
 *  4. Macros: primero proteína y grasa por kg de peso; los carbos cubren el resto.
 *       Proteína 1,6–2,2 g/kg (1,6 es donde el beneficio se aplana; en déficit, más alto).
 *       Grasa 0,8–1 g/kg (mínimo saludable para hormonas).
 */

export const ACTIVITY: Record<BodyProfile["activity"], { factor: number; label: string; hint: string }> = {
  sedentary: { factor: 1.2, label: "Sedentario", hint: "Sin entrenar, trabajo sentado" },
  light: { factor: 1.375, label: "Ligero", hint: "Entrenas 1–3 días" },
  moderate: { factor: 1.55, label: "Moderado", hint: "Entrenas 4–6 días, trabajo/estudio sentado" },
  active: { factor: 1.725, label: "Activo", hint: "Entrenas 6 días y trabajo de pie o caminando" },
  very_active: { factor: 1.9, label: "Muy activo", hint: "Trabajo físico pesado + entreno" },
};

export const GOAL_LABEL: Record<GoalType, string> = {
  maintain: "Mantenimiento",
  bulk: "Volumen",
  cut: "Definición",
};

/** g/kg de proteína y grasa por objetivo. */
const PER_KG: Record<GoalType, { protein: number; fat: number }> = {
  maintain: { protein: 1.8, fat: 1 },
  bulk: { protein: 1.8, fat: 1 },
  cut: { protein: 2.0, fat: 0.8 },
};

/** Mínimos que no conviene bajar en ningún objetivo. */
export const MIN_PER_KG = { protein: 1.6, fat: 0.8 };

export interface MacroTarget {
  goal: GoalType;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface Recommendation {
  age: number;
  bmr: number;
  tdee: number;
  targets: Record<GoalType, MacroTarget>;
  minimums: { protein_g: number; fat_g: number };
}

export function ageFrom(birthYear: number, today: ISODate): number {
  return Number(today.slice(0, 4)) - birthYear;
}

export function recommend(profile: BodyProfile, weightKg: number, today: ISODate): Recommendation {
  const age = ageFrom(profile.birth_year, today);
  const bmr = 10 * weightKg + 6.25 * profile.height_cm - 5 * age + (profile.sex === "male" ? 5 : -161);
  const tdee = bmr * ACTIVITY[profile.activity].factor;

  // Volumen: +12 % acotado a 250–400 kcal (subir 0,25–0,5 % del peso por semana).
  const kcalFor: Record<GoalType, number> = {
    maintain: tdee,
    bulk: tdee + Math.min(400, Math.max(250, tdee * 0.12)),
    cut: tdee * 0.8,
  };

  const targets = Object.fromEntries(
    (Object.keys(kcalFor) as GoalType[]).map((g) => {
      const kcal = round10(kcalFor[g]);
      const protein_g = Math.round(PER_KG[g].protein * weightKg);
      const fat_g = Math.round(PER_KG[g].fat * weightKg);
      const carbs_g = Math.max(0, Math.round((kcal - protein_g * 4 - fat_g * 9) / 4));
      return [g, { goal: g, kcal, protein_g, carbs_g, fat_g }];
    }),
  ) as Record<GoalType, MacroTarget>;

  return {
    age,
    bmr: Math.round(bmr),
    tdee: round10(tdee),
    targets,
    minimums: {
      protein_g: Math.round(MIN_PER_KG.protein * weightKg),
      fat_g: Math.round(MIN_PER_KG.fat * weightKg),
    },
  };
}

/** Paso para subir (o bajar) calorías de a poco y no cambiar todo de golpe. */
export const KCAL_STEP = 200;

/**
 * Siguiente meta "paso a paso": te acerca a la meta objetivo en KCAL_STEP kcal
 * y reparte los macros con las mismas reglas (proteína y grasa fijas, carbos el resto).
 */
export function nextStep(current: Goal | null, target: MacroTarget): MacroTarget {
  if (!current) return target;
  const diff = target.kcal - current.kcal;
  if (Math.abs(diff) <= KCAL_STEP) return target;
  const kcal = round10(current.kcal + Math.sign(diff) * KCAL_STEP);
  // Si ya comes más proteína que la recomendada (sin pasarte de ~2,2 g/kg), no te la bajamos.
  const protein_g = Math.round(Math.min(Math.max(current.protein_g, target.protein_g), target.protein_g * 1.25));
  const carbs_g = Math.max(0, Math.round((kcal - protein_g * 4 - target.fat_g * 9) / 4));
  return { ...target, kcal, protein_g, carbs_g };
}

/* ------------------------------ Peso semanal ------------------------------ */

export interface WeekAverage {
  week_start: ISODate; // lunes
  avg_kg: number;
  entries: number;
}

/** Promedio por semana (lunes a domingo): el peso diario sube y baja por agua y comida. */
export function weeklyAverages(weights: BodyWeight[]): WeekAverage[] {
  const byWeek = new Map<ISODate, number[]>();
  for (const w of weights) {
    const monday = addDays(w.log_date, 1 - routineDayFor(w.log_date));
    byWeek.set(monday, [...(byWeek.get(monday) ?? []), w.weight_kg]);
  }
  return [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week_start, list]) => ({
      week_start,
      avg_kg: Math.round((list.reduce((s, n) => s + n, 0) / list.length) * 100) / 100,
      entries: list.length,
    }));
}

export type AdjustKind = "need_data" | "on_track" | "increase" | "decrease";

export interface Adjustment {
  kind: AdjustKind;
  kcal_delta: number; // cuánto mover la meta (+150, −100, 0)
  weekly_change_kg: number | null; // cambio por semana entre las dos últimas semanas con datos
  title: string;
  reason: string;
}

/**
 * ¿Hay que mover las calorías? Compara las dos últimas semanas con datos.
 *  Volumen:     ideal +0,1 a +0,5 kg/sem (≈ 0,25–0,5 % del peso).
 *  Definición:  ideal −0,25 a −1 % del peso por semana.
 *  Mantener:    ±0,25 kg/sem.
 */
export function adjustment(goal: GoalType, weeks: WeekAverage[]): Adjustment {
  if (weeks.length < 2) {
    return {
      kind: "need_data",
      kcal_delta: 0,
      weekly_change_kg: null,
      title: "Anota tu peso un par de semanas",
      reason: "Con dos semanas de datos te digo si subir o bajar calorías. Pésate en ayunas, después del baño.",
    };
  }
  const [prev, last] = weeks.slice(-2);
  const days = (Date.parse(last.week_start) - Date.parse(prev.week_start)) / 86_400_000;
  const change = Math.round(((last.avg_kg - prev.avg_kg) / (days / 7)) * 100) / 100;
  const pct = (change / prev.avg_kg) * 100;
  const signed = `${change > 0 ? "+" : ""}${change.toFixed(2).replace(".", ",")} kg/semana`;

  const result = (kind: AdjustKind, kcal_delta: number, title: string, reason: string): Adjustment => ({
    kind,
    kcal_delta,
    weekly_change_kg: change,
    title,
    reason: `${signed}. ${reason}`,
  });

  if (goal === "bulk") {
    if (change < 0.1) return result("increase", 150, "Sube 150 kcal", "Casi no estás subiendo: para ganar músculo necesitas un pequeño superávit.");
    if (change > 0.5) return result("decrease", -100, "Baja 100 kcal", "Subes rápido: pasado ~0,5 kg/semana lo extra suele ser grasa.");
    return result("on_track", 0, "Vas bien", "Ritmo ideal de volumen (0,1–0,5 kg por semana). Mantén la meta.");
  }
  if (goal === "cut") {
    if (pct > -0.25) return result("decrease", -150, "Baja 150 kcal", "Casi no estás bajando.");
    if (pct < -1) return result("increase", 100, "Sube 100 kcal", "Bajas muy rápido: arriesgas perder músculo.");
    return result("on_track", 0, "Vas bien", "Ritmo ideal de definición (0,25–1 % de tu peso por semana).");
  }
  if (change > 0.25) return result("decrease", -100, "Baja 100 kcal", "Estás subiendo de peso.");
  if (change < -0.25) return result("increase", 100, "Sube 100 kcal", "Estás bajando de peso.");
  return result("on_track", 0, "Vas bien", "Tu peso está estable.");
}

function round10(n: number): number {
  return Math.round(n / 10) * 10;
}
