import type { Macros } from "@/types/domain";

/** Lógica pura de macros: sin React ni Supabase, fácil de probar. */

export const ZERO_MACROS: Macros = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

/** Suma los macros de una lista. Postgres devuelve `numeric` como texto, por eso Number(). */
export function sumMacros(items: Macros[]): Macros {
  return items.reduce<Macros>(
    (acc, it) => ({
      kcal: acc.kcal + Number(it.kcal),
      protein_g: acc.protein_g + Number(it.protein_g),
      carbs_g: acc.carbs_g + Number(it.carbs_g),
      fat_g: acc.fat_g + Number(it.fat_g ?? 0),
    }),
    { ...ZERO_MACROS },
  );
}

/** Porcentaje hacia la meta, limitado a 0–100 para la barra. */
export function percentOf(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.max(0, (current / goal) * 100));
}

/** Redondeo para mostrar: 1 decimal, sin ".0" sobrante. */
export function fmt(n: number): string {
  return Number(n.toFixed(1)).toString();
}
