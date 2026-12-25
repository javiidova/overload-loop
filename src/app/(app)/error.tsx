"use client";

import { useEffect } from "react";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { primaryBtn } from "@/components/ui/styles";

/**
 * Red de seguridad de las pantallas privadas.
 *
 * Si una pantalla falla (ej. la conexión se corta a mitad de una respuesta
 * porque cambiaste de app), en vez de quedarse rota se recarga sola UNA vez.
 * Si vuelve a fallar antes de un minuto, se detiene y muestra el botón, para
 * no entrar en un bucle. No se pierde nada: las series pendientes y el
 * descanso están guardados en el celular.
 */
const KEY = "overload:auto-reload-at";
const MIN_GAP_MS = 60_000;

export default function AppError({ error }: { error: unknown }) {
  useEffect(() => {
    console.error(error);

    const recover = () => {
      // Con la app en segundo plano o sin red, recargar fallaría otra vez: esperamos.
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      try {
        if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < MIN_GAP_MS) return;
        sessionStorage.setItem(KEY, String(Date.now()));
      } catch {
        return; // sin memoria no podemos evitar el bucle: queda el botón
      }
      window.location.reload();
    };

    recover();
    document.addEventListener("visibilitychange", recover);
    window.addEventListener("online", recover);
    return () => {
      document.removeEventListener("visibilitychange", recover);
      window.removeEventListener("online", recover);
    };
  }, [error]);

  return (
    <Card role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
      <Icon name="reset" size={24} className="text-indigo-300" />
      <div>
        <p className="text-base font-semibold text-white">Se cortó la conexión con la página</p>
        <p className="mt-1 max-w-xs text-xs text-slate-400">
          Tus series y tu descanso están guardados. Recarga para seguir donde estabas.
        </p>
      </div>
      <button type="button" onClick={() => window.location.reload()} className={primaryBtn}>
        Recargar
      </button>
    </Card>
  );
}
