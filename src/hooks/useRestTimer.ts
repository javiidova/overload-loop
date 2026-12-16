"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Temporizador de descanso entre series.
 *
 * Truco clave: NO restamos 1 cada segundo. Guardamos la HORA en que termina
 * (`endsAt`) y en cada tic calculamos `endsAt - ahora`. Así, si bloqueas el
 * celular o cambias de app y el navegador congela los intervalos, al volver el
 * tiempo sigue siendo exacto.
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
    notify();
    doneTimeout.current = setTimeout(() => setStatus("idle"), 6000);
  }, [status, endsAt, now]);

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
    },
    [defaultSeconds],
  );

  const pause = useCallback(() => {
    if (status !== "running" || !endsAt) return;
    setPausedLeft(Math.max(0, endsAt - Date.now()));
    setStatus("paused");
  }, [status, endsAt]);

  const resume = useCallback(() => {
    if (status !== "paused") return;
    const t = Date.now();
    setNow(t);
    setEndsAt(t + pausedLeft);
    setStatus("running");
  }, [status, pausedLeft]);

  /** Reinicia a 3:00 y sigue corriendo. */
  const reset = useCallback(() => start(total / 1000), [start, total]);

  /** Saltar: terminas el descanso ya, sin aviso. */
  const skip = useCallback(() => {
    if (doneTimeout.current) clearTimeout(doneTimeout.current);
    setStatus("idle");
    setEndsAt(null);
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
