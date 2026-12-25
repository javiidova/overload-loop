import type { ExerciseHistory, GhostExercise, ProgressPoint } from "@/types/domain";

/**
 * Lógica de sobrecarga progresiva. Funciones puras (sin React ni Supabase),
 * así se pueden probar solas y reutilizar en gráficos más adelante.
 */

/** "20kg x 10,10,9" — el texto del Ghost Mode. Si cambiaste de peso entre series, lo muestra por serie. */
export function ghostLabel(ghost: GhostExercise): string {
  const weights = new Set(ghost.sets.map((s) => s.weight_kg));
  if (weights.size === 1) {
    const w = ghost.sets[0]?.weight_kg;
    const reps = ghost.sets.map((s) => s.reps).join(",");
    return w === null || w === undefined ? `${reps} reps` : `${kg(w)}kg x ${reps}`;
  }
  return ghost.sets.map((s) => `${s.weight_kg === null ? "–" : kg(s.weight_kg)}×${s.reps}`).join(" · ");
}

export type Badge = { kind: "weight"; text: string } | { kind: "reps"; text: string } | null;

/**
 * Compara una serie de hoy con la MISMA serie de la sesión anterior:
 *  - más peso                     → 🔥 +2.5kg
 *  - mismo peso y más repeticiones → ↑ +1 rep
 * Si bajaste o igualaste, no hay badge (no castigamos, solo celebramos).
 */
export function progressBadge(
  today: { weight_kg: number | null; reps: number | null },
  before: { weight_kg: number | null; reps: number } | undefined,
): Badge {
  if (!before || today.reps === null) return null;
  const wNow = today.weight_kg ?? 0;
  const wBefore = before.weight_kg ?? 0;
  if (wNow > wBefore) return { kind: "weight", text: `🔥 +${kg(round(wNow - wBefore))}kg` };
  if (wNow === wBefore && today.reps > before.reps) {
    const diff = today.reps - before.reps;
    return { kind: "reps", text: `↑ +${diff} rep${diff > 1 ? "s" : ""}` };
  }
  return null;
}

/** 20 → "20", 22.5 → "22.5" */
export function kg(n: number): string {
  return String(round(n));
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ------------------------------ Historial (Paso 6) ------------------------------ */

/**
 * 1RM estimado con la fórmula de Epley: peso × (1 + reps / 30).
 * Sirve para comparar "20kg × 12" con "22.5kg × 8" en una sola escala.
 */
export function epley(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

/**
 * Agrupa series sueltas por fecha y se queda con lo mejor de cada día.
 * Entrada: filas de set_logs ya unidas a su fecha de sesión.
 */
export function historyByDate(
  rows: { date: string; weight_kg: number | null; reps: number }[],
): ProgressPoint[] {
  const byDate = new Map<string, ProgressPoint>();
  for (const r of rows) {
    const w = r.weight_kg ?? 0;
    const p = byDate.get(r.date) ?? { date: r.date, top_weight: 0, top_reps: 0, e1rm: 0, volume: 0, sets: 0 };
    if (w > p.top_weight || (w === p.top_weight && r.reps > p.top_reps)) {
      p.top_weight = w;
      p.top_reps = r.reps;
    }
    p.e1rm = Math.max(p.e1rm, Math.round(epley(w, r.reps) * 10) / 10);
    p.volume = round(p.volume + w * r.reps);
    p.sets += 1;
    byDate.set(r.date, p);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Separa el historial por gimnasio y, dentro de cada uno, por modo.
 * Primero el gimnasio donde entrenaste más recientemente.
 */
export function groupHistory(
  rows: {
    gym: { id: string; name: string } | null;
    unilateral: boolean;
    date: string;
    weight_kg: number | null;
    reps: number;
  }[],
): ExerciseHistory[] {
  const byGym = new Map<string | null, typeof rows>();
  for (const r of rows) {
    const key = r.gym?.id ?? null;
    byGym.set(key, [...(byGym.get(key) ?? []), r]);
  }
  const lastDate = (list: typeof rows) => list.reduce((max, r) => (r.date > max ? r.date : max), "");
  return [...byGym.values()]
    .sort((a, b) => lastDate(b).localeCompare(lastDate(a)))
    .map((list) => ({
      gym: list[0].gym,
      bilateral: historyByDate(list.filter((r) => !r.unilateral)),
      unilateral: historyByDate(list.filter((r) => r.unilateral)),
    }));
}

/* --------------------------- Recomendaciones (doble progresión) --------------------------- */

/**
 * Qué hacer HOY en un ejercicio, según la última sesión y tu rango de reps.
 *
 * Método de "doble progresión" (el más usado para hipertrofia):
 *   1. Con el mismo peso, sube repeticiones hasta llegar al TOPE del rango en todas las series.
 *   2. Cuando lo logras, sube el peso y vuelve a empezar desde el mínimo del rango.
 *   3. Si te quedaste muy por debajo del mínimo en todas, baja un poco el peso.
 */
export type RecommendationKind = "first" | "increase" | "hold" | "deload";

export interface Recommendation {
  kind: RecommendationKind;
  weight_kg: number | null; // peso sugerido para hoy (null = sin dato)
  target_reps: number[]; // reps objetivo por serie (S1, S2, ...)
  title: string; // "Sube a 25kg"
  reason: string; // "Hiciste 12 reps en todas las series"
}

/**
 * Salto de peso de un ejercicio: el que configuraste (ej. 5 kg en una polea)
 * o, si no hay, uno automático: 2.5 kg (discos/mancuernas) o 1 kg en cargas
 * muy livianas.
 */
export function weightStep(weightStepKg: number | null | undefined, currentKg: number): number {
  if (weightStepKg && weightStepKg > 0) return weightStepKg;
  return currentKg >= 5 ? 2.5 : 1;
}

export function recommend(
  ex: { sets: number; min_reps: number; max_reps: number; weight_step?: number | null },
  ghost: GhostExercise | undefined,
): Recommendation {
  const sets = Array.from({ length: ex.sets }, (_, i) => i + 1);

  if (!ghost || ghost.sets.length === 0) {
    return {
      kind: "first",
      weight_kg: null,
      target_reps: sets.map(() => ex.min_reps),
      title: "Primera vez",
      reason: `Elige un peso con el que llegues a ${ex.min_reps}–${ex.max_reps} reps con buena técnica.`,
    };
  }

  const top = Math.max(...ghost.sets.map((s) => s.weight_kg ?? 0));
  const atTop = ghost.sets.filter((s) => (s.weight_kg ?? 0) === top);
  const step = weightStep(ex.weight_step, top);
  const completedAll = ghost.sets.length >= ex.sets && ghost.sets.every((s) => s.reps >= ex.max_reps);
  const allBelowMin = ghost.sets.every((s) => s.reps < ex.min_reps - 1);

  if (completedAll) {
    if (top === 0) {
      return {
        kind: "increase",
        weight_kg: null,
        target_reps: sets.map(() => ex.max_reps + 1),
        title: "Más reps o añade carga",
        reason: `Llegaste a ${ex.max_reps} reps en todas las series.`,
      };
    }
    return {
      kind: "increase",
      weight_kg: round(top + step),
      target_reps: sets.map(() => ex.min_reps),
      title: `Sube a ${kg(top + step)}kg`,
      reason: `Llegaste a ${ex.max_reps}+ reps en todas las series con ${kg(top)}kg. Apunta a ${ex.min_reps}+ reps.`,
    };
  }

  if (allBelowMin && top > step) {
    return {
      kind: "deload",
      weight_kg: round(top - step),
      target_reps: sets.map(() => ex.min_reps),
      title: `Baja a ${kg(top - step)}kg`,
      reason: `No llegaste a ${ex.min_reps} reps. Con un poco menos de peso progresarás mejor.`,
    };
  }

  // Mismo peso, una rep más por serie (sin pasar del tope del rango).
  const target = sets.map((n) => {
    const prev = ghost.sets.find((s) => s.set_number === n)?.reps ?? atTop[atTop.length - 1]?.reps ?? ex.min_reps;
    return Math.min(ex.max_reps, prev + 1);
  });
  return {
    kind: "hold",
    weight_kg: top || null,
    target_reps: target,
    title: top ? `Mantén ${kg(top)}kg` : "Mantén la carga",
    reason: `Objetivo: ${target.join(" · ")} reps. Cuando llegues a ${ex.max_reps} en todas, subes peso.`,
  };
}

/* --------------------------- Ajuste serie a serie (autorregulación) --------------------------- */

/**
 * Qué peso usar en la SIGUIENTE serie según cómo te fue en la que acabas de hacer.
 *
 * Base científica (resumida):
 *  - ACSM (2009, Progression Models in Resistance Training): cuando puedes hacer
 *    1–2 reps más de lo planeado, sube la carga un 2–10%.
 *  - Autorregulación por repeticiones en reserva (RIR, Helms/Zourdos): cada rep
 *    de más o de menos respecto al objetivo equivale a ~2–4% de carga. Usamos 2.5%
 *    por rep, con mínimo un salto de disco y máximo 10%.
 *  - Es normal perder 1–2 reps por serie por fatiga: mientras sigas DENTRO del
 *    rango, se mantiene el peso.
 *
 * `reps` en unilaterales = el lado más débil.
 */
export type SetAdviceKind = "up" | "down" | "keep";

export interface SetAdvice {
  kind: SetAdviceKind;
  weight_kg: number;
  title: string; // "Sube a 47.5kg"
  reason: string; // "Te sobraron 3 reps sobre el tope (12)"
}

export function adviseNextSet(
  ex: { min_reps: number; max_reps: number; weight_step?: number | null },
  done: { weight_kg: number | null; reps: number },
): SetAdvice | null {
  const w = done.weight_kg;
  if (w === null || w <= 0) return null; // sin carga registrada no hay nada que ajustar
  const step = weightStep(ex.weight_step, w);

  const over = done.reps - ex.max_reps;
  const under = ex.min_reps - done.reps;
  if (over <= 0 && under <= 0) {
    return { kind: "keep", weight_kg: w, title: `Mantén ${kg(w)}kg`, reason: `${done.reps} reps: dentro de tu rango ${ex.min_reps}–${ex.max_reps}.` };
  }

  const reps = over > 0 ? over : under;
  const pct = Math.min(0.1, Math.max(0.025, reps * 0.025));
  // Hacia abajo al disco más cercano para no pasar del %; como mínimo un salto.
  const delta = Math.max(step, Math.floor((w * pct) / step) * step);
  const pctTxt = Math.round((delta / w) * 100);
  // Con cargas livianas un solo salto ya supera el 10%: avísalo.
  const bigJump = delta / w > 0.1 ? " Es el salto más chico posible; si te queda muy pesado, vuelve y busca más reps." : "";

  if (over > 0) {
    const next = round(w + delta);
    return {
      kind: "up",
      weight_kg: next,
      title: `Sube a ${kg(next)}kg`,
      reason: `Hiciste ${done.reps} reps, ${over} sobre el tope (${ex.max_reps}). +${pctTxt}% para volver al rango.${bigJump}`,
    };
  }
  const next = round(Math.max(step, w - delta));
  return {
    kind: "down",
    weight_kg: next,
    title: `Baja a ${kg(next)}kg`,
    reason: `Hiciste ${done.reps} reps, ${under} bajo el mínimo (${ex.min_reps}). −${pctTxt}% para seguir en el rango.`,
  };
}
