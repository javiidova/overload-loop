"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { saveSet, type SaveSetInput } from "@/app/(app)/workout/actions";
import { dequeue, enqueue, pendingSets, subscribe, type PendingSet } from "@/lib/offline/set-queue";

/**
 * Guardar series "a prueba de mala señal".
 *
 *  save(input):
 *    1. Si el navegador dice que no hay red → a la cola, sin esperar.
 *    2. Si hay red, intenta guardar. Si falla (se cortó a mitad) → a la cola.
 *    Nunca lanza error: para ti la serie siempre queda registrada.
 *
 *  Sincronización automática:
 *    - al volver la red (evento `online`),
 *    - cada 20 s mientras haya algo pendiente,
 *    - al abrir la pantalla.
 *    Envía en orden y de a una; si una falla, para y reintenta después.
 */
const RETRY_MS = 20_000;

// Snapshot estable para useSyncExternalStore: solo cambia si cambia el contenido.
let cache: { raw: string; list: PendingSet[] } = { raw: "", list: [] };
function snapshot(): PendingSet[] {
  const list = pendingSets();
  const raw = JSON.stringify(list);
  if (raw !== cache.raw) cache = { raw, list };
  return cache.list;
}
const EMPTY: PendingSet[] = [];

export function useSetSync() {
  const pending = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const online = useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
  const [syncing, setSyncing] = useState(false);
  const busy = useRef(false);

  const flush = useCallback(async () => {
    if (busy.current || !navigator.onLine) return;
    busy.current = true;
    setSyncing(true);
    try {
      for (const item of pendingSets()) {
        try {
          await saveSet({ ...stripQueue(item), completedAt: item.completedAt });
          dequeue(item);
        } catch {
          break; // sigue sin red o el servidor falló: reintentamos más tarde
        }
      }
    } finally {
      busy.current = false;
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    // Primer intento al abrir y reintentos al volver la red. Diferido un tic
    // para no actualizar estado durante el render inicial.
    const first = setTimeout(flush, 0);
    window.addEventListener("online", flush);
    return () => {
      clearTimeout(first);
      window.removeEventListener("online", flush);
    };
  }, [flush]);

  useEffect(() => {
    if (pending.length === 0) return;
    const id = setInterval(flush, RETRY_MS);
    return () => clearInterval(id);
  }, [pending.length, flush]);

  const save = useCallback(async (input: SaveSetInput) => {
    const completedAt = input.completed ? new Date().toISOString() : null;
    if (!navigator.onLine) {
      enqueue(input, completedAt);
      return;
    }
    try {
      await saveSet({ ...input, completedAt });
    } catch {
      enqueue(input, completedAt);
    }
  }, []);

  return { save, pending, online, syncing, flush };
}

function stripQueue(item: PendingSet): SaveSetInput {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { completedAt, queuedAt, ...input } = item;
  return input;
}
