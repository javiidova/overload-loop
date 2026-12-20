"use server";

import { createClient } from "@/lib/supabase/server";
import { isISOMonth, type ISOMonth } from "@/lib/calendar";
import { getMonthDays } from "@/lib/queries/calendar";
import type { ISODate } from "@/types/domain";

/**
 * Puntos del mini calendario (selector de fecha de Macros y Rutina).
 * Devuelve solo lo necesario para pintar: qué días hubo macros y/o entreno.
 * Reutiliza la misma consulta que la pantalla Calendario.
 */
export async function getMonthMarks(
  month: ISOMonth,
): Promise<Record<ISODate, { food: boolean; workout: boolean }>> {
  if (!isISOMonth(month)) throw new Error("Mes inválido");
  const supabase = await createClient();
  const days = await getMonthDays(supabase, month);
  return Object.fromEntries(
    Object.entries(days).map(([d, info]) => [d, { food: info.has_food, workout: info.has_workout }]),
  );
}
