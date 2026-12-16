import type { WeekSummary } from "@/types/domain";

/**
 * Mensaje de ánimo según la constancia de la semana. Puro y testeable.
 * Mide contra lo que ya pasó de la semana (days_elapsed), no contra 7:
 * un martes con 2/2 entrenos es una semana perfecta hasta ahora.
 */
export function encouragement(w: WeekSummary): string {
  const expected = Math.min(w.workouts_planned, Math.ceil((w.days_elapsed * w.workouts_planned) / 7));
  if (w.workouts_done >= w.workouts_planned) return "Semana completa. Eso es disciplina de verdad. 🏆";
  if (w.workouts_done === 0 && w.days_elapsed <= 1) return "Semana nueva, página en blanco. Empieza fuerte. 💪";
  if (w.workouts_done >= expected) return "Vas al día. Mantén el ritmo, la constancia gana. 🔥";
  if (w.workouts_done === 0) return "Aún no entrenas esta semana. Hoy es buen día para empezar.";
  return `Te faltan ${w.workouts_planned - w.workouts_done} sesiones. Una a la vez, tú puedes.`;
}
