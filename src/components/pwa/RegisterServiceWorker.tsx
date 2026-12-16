"use client";

import { useEffect } from "react";

/**
 * Registra public/sw.js (abrir la app sin señal). Solo en producción:
 * en `npm run dev` un Service Worker guardaría versiones viejas y confundiría.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Si falla, la app funciona igual (solo no abrirá sin señal).
    });
  }, []);
  return null;
}
