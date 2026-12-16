"use client";

import type { SaveSetInput } from "@/app/(app)/workout/actions";

/**
 * Cola de series sin conexión.
 *
 * Problema: en el gimnasio la señal va y viene. Si al tocar ✓ no hay internet,
 * la serie no puede llegar a Supabase.
 *
 * Solución: guardamos la serie en el celular (localStorage) y la reenviamos
 * sola cuando vuelve la red. Reglas:
 *  - Clave = fecha + ejercicio + número de serie. Si editas la misma serie
 *    varias veces sin red, solo se guarda la ÚLTIMA versión (igual que el
 *    upsert del servidor).
 *  - Guardamos la HORA real en que tocaste ✓ (`completedAt`), para que el
 *    servidor no ponga la hora en que se sincronizó.
 *  - Este archivo no sabe nada de React: solo guarda, lee y avisa cambios.
 */

export interface PendingSet extends SaveSetInput {
  completedAt: string | null;
  queuedAt: string;
}

const KEY = "overload:pending-sets:v1";
const EVENT = "overload:pending-sets-changed";

const keyOf = (s: Pick<SaveSetInput, "date" | "exerciseId" | "setNumber">) =>
  `${s.date}|${s.exerciseId}|${s.setNumber}`;

function read(): Record<string, PendingSet> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, PendingSet>;
  } catch {
    return {};
  }
}

function write(map: Record<string, PendingSet>) {
  window.localStorage.setItem(KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(EVENT));
}

export function pendingSets(): PendingSet[] {
  return Object.values(read()).sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
}

export function enqueue(input: SaveSetInput, completedAt: string | null) {
  const map = read();
  map[keyOf(input)] = { ...input, completedAt, queuedAt: new Date().toISOString() };
  write(map);
}

/** Quita una serie de la cola solo si no la volviste a editar mientras se enviaba. */
export function dequeue(sent: PendingSet) {
  const map = read();
  const current = map[keyOf(sent)];
  if (current && current.queuedAt === sent.queuedAt) {
    delete map[keyOf(sent)];
    write(map);
  }
}

/** Cambios en la cola, también desde otra pestaña (evento `storage`). */
export function subscribe(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => e.key === KEY && callback();
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
