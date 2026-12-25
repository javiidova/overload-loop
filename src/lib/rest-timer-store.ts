/**
 * Memoria del descanso en el celular (localStorage).
 *
 * Android puede cerrar la pestaña mientras usas otra app y, al volver, la
 * página carga de cero. Como guardamos la HORA en que termina el descanso,
 * basta con releerla para seguir justo donde iba.
 */
export type StoredTimer =
  | { status: "running"; endsAt: number; total: number }
  | { status: "paused"; left: number; total: number };

/** Qué hacer con lo guardado al abrir la pantalla. */
export type RestoredTimer = StoredTimer | { status: "done"; total: number } | null;

const KEY = "overload:rest-timer:v1";
/** Si terminó hace más de esto, ya no vale la pena avisar. */
const DONE_NOTICE_MS = 10 * 60_000;

export function saveTimer(timer: StoredTimer) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(timer));
  } catch {
    // Sin espacio o almacenamiento bloqueado: el cronómetro funciona igual, solo no sobrevive a una recarga.
  }
}

export function clearTimer() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

export function loadTimer(now: number): RestoredTimer {
  try {
    return restore(JSON.parse(window.localStorage.getItem(KEY) ?? "null"), now);
  } catch {
    return null;
  }
}

/** Lógica pura (sin navegador): valida lo guardado y decide cómo seguir. */
export function restore(raw: unknown, now: number): RestoredTimer {
  if (typeof raw !== "object" || raw === null) return null;
  const t = raw as Record<string, unknown>;
  const positive = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
  if (!positive(t.total)) return null;

  if (t.status === "paused" && positive(t.left)) return { status: "paused", left: t.left, total: t.total };
  if (t.status === "running" && positive(t.endsAt)) {
    if (t.endsAt > now) return { status: "running", endsAt: t.endsAt, total: t.total };
    if (now - t.endsAt <= DONE_NOTICE_MS) return { status: "done", total: t.total };
  }
  return null;
}
