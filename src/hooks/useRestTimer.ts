"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearTimer, loadTimer, saveTimer } from "@/lib/rest-timer-store";

/**
 * Temporizador de descanso entre series.
 *
 * Truco clave: NO restamos 1 cada segundo. Guardamos la HORA en que termina
 * (`endsAt`) y en cada tic calculamos `endsAt - ahora`. Así, si bloqueas el
 * celular o cambias de app y el navegador congela los intervalos, al volver el
 * tiempo sigue siendo exacto. Esa hora también se guarda en el celular
 * (lib/rest-timer-store), así el descanso sobrevive a una recarga.
 *
 * Estados:
 *  - idle     → no hay descanso en curso
 *  - running  → contando (endsAt)
 *  - paused   → congelado (guarda los ms que faltaban)
 *  - done     → llegó a 0: aviso sutil durante unos segundos y vuelve a idle
 */
export type RestTimerStatus = "idle" | "running" | "paused" | "done";

export function useRestTimer(defaultSeconds = 180) {
  const [status, setStatus] = useState<RestTimerStatus>("idle");
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pausedLeft, setPausedLeft] = useState(0);
  const [total, setTotal] = useState(defaultSeconds * 1000);
  const [now, setNow] = useState(0);
  const doneTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const remainingMs =
    status === "running" && endsAt ? Math.max(0, endsAt - now) : status === "paused" ? pausedLeft : 0;

  // Tic cada 250 ms solo mientras corre (barato y fluido).
  useEffect(() => {
    if (status !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [status]);

  // ¿Terminó? Aviso NO bloqueante: vibración corta + pitido suave. Nada de alert().
  useEffect(() => {
    if (status !== "running" || !endsAt || now < endsAt) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- transición de estado al llegar a 0
    setStatus("done");
    clearTimer();
    notify();
    doneTimeout.current = setTimeout(() => setStatus("idle"), 6000);
  }, [status, endsAt, now]);

  // Al abrir la pantalla: si había un descanso en curso, sigue donde iba.
  // Diferido un tic para no actualizar estado durante el render inicial.
  useEffect(() => {
    const id = setTimeout(() => {
      const t = Date.now();
      const stored = loadTimer(t);
      if (!stored) return clearTimer();
      setTotal(stored.total);
      if (stored.status === "running") {
        setNow(t);
        setEndsAt(stored.endsAt);
      } else if (stored.status === "paused") {
        setPausedLeft(stored.left);
      } else {
        clearTimer();
        doneTimeout.current = setTimeout(() => setStatus("idle"), 6000);
      }
      setStatus(stored.status);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => () => {
    if (doneTimeout.current) clearTimeout(doneTimeout.current);
  }, []);

  const start = useCallback(
    (seconds = defaultSeconds) => {
      if (doneTimeout.current) clearTimeout(doneTimeout.current);
      const ms = seconds * 1000;
      const t = Date.now();
      setTotal(ms);
      setNow(t);
      setEndsAt(t + ms);
      setStatus("running");
      saveTimer({ status: "running", endsAt: t + ms, total: ms });
    },
    [defaultSeconds],
  );

  const pause = useCallback(() => {
    if (status !== "running" || !endsAt) return;
    const left = Math.max(0, endsAt - Date.now());
    setPausedLeft(left);
    setStatus("paused");
    saveTimer({ status: "paused", left, total });
  }, [status, endsAt, total]);

  const resume = useCallback(() => {
    if (status !== "paused") return;
    const t = Date.now();
    setNow(t);
    setEndsAt(t + pausedLeft);
    setStatus("running");
    saveTimer({ status: "running", endsAt: t + pausedLeft, total });
  }, [status, pausedLeft, total]);

  /** Reinicia a 3:00 y sigue corriendo. */
  const reset = useCallback(() => start(total / 1000), [start, total]);

  /** Saltar: terminas el descanso ya, sin aviso. */
  const skip = useCallback(() => {
    if (doneTimeout.current) clearTimeout(doneTimeout.current);
    setStatus("idle");
    setEndsAt(null);
    clearTimer();
  }, []);

  return { status, remainingMs, totalMs: total, start, pause, resume, reset, skip };
}

/** Vibración + pitido corto. Si el navegador no lo permite, simplemente no suena. */
function notify() {
  try {
    navigator.vibrate?.([120, 80, 120]);
  } catch {}
  try {
    const AudioCtx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    osc.onended = () => ctx.close();
  } catch {}
}

/** 125000 → "2:05" */
export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
