import type { GhostExercise } from "@/types/domain";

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
