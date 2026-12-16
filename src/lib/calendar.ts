import type { ISODate } from "@/types/domain";
import { addDays, routineDayFor } from "@/lib/dates";

/**
 * Utilidades del calendario mensual. Puras: sin React ni Supabase.
 * Un mes se representa como texto "YYYY-MM" (ISOMonth), igual que las fechas.
 */
export type ISOMonth = string;

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isISOMonth(v: unknown): v is ISOMonth {
  return typeof v === "string" && MONTH_RE.test(v);
}

/** "2026-12-15" → "2026-12" */
export function monthOf(date: ISODate): ISOMonth {
  return date.slice(0, 7);
}

/** Mueve el mes: ("2026-12", 1) → "2027-01" */
export function shiftMonth(month: ISOMonth, n: number): ISOMonth {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Primer y último día del mes: ["2026-12-01", "2026-12-31"] */
export function monthRange(month: ISOMonth): [ISODate, ISODate] {
  const first = `${month}-01`;
  return [first, addDays(`${shiftMonth(month, 1)}-01`, -1)];
}

/**
 * Cuadrícula del mes en semanas de lunes a domingo.
 * Las celdas fuera del mes son null (huecos al inicio y al final).
 */
export function monthGrid(month: ISOMonth): (ISODate | null)[][] {
  const [first, last] = monthRange(month);
  const cells: (ISODate | null)[] = Array(routineDayFor(first) - 1).fill(null);
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** "2026-12" → "diciembre 2026" */
export function formatMonth(month: ISOMonth): string {
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}
