import type { ISODate } from "@/types/domain";

/**
 * Utilidades de fechas. Todo se maneja como texto "YYYY-MM-DD" (ISODate):
 * es lo que guarda Postgres en columnas `date` y evita errores de zona horaria.
 */

/** Zona horaria de la app: "hoy" se calcula en hora de Lima, no en UTC. */
export const APP_TIME_ZONE = "America/Lima";

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

/** ¿Es un texto con forma de fecha válida? Protege contra ?date=basura en la URL. */
export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== "string" || !ISO_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Fecha de hoy en Lima. Recibe `now` para poder probarla con fechas fijas. */
export function todayISO(now: Date = new Date()): ISODate {
  // en-CA formatea como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(now);
}

/** Suma (o resta) días a una fecha ISO. */
export function addDays(date: ISODate, days: number): ISODate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Día de rutina sugerido: 1 = lunes ... 7 = domingo. */
export function routineDayFor(date: ISODate): number {
  const jsDay = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = domingo
  return jsDay === 0 ? 7 : jsDay;
}

/** "martes, 15 de diciembre" */
export function formatLong(date: ISODate): string {
  return new Intl.DateTimeFormat("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "15 dic" (para gráficos y tablas angostas) */
export function formatShort(date: ISODate): string {
  return new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(".", "");
}
