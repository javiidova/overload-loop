"use client";

import { Icon } from "@/components/ui/Icon";

/**
 * Aviso discreto del estado de guardado. Solo aparece si hay algo que contar:
 *  - sin red              → "Sin conexión · tus series se guardan en el celular"
 *  - hay series en cola   → "3 series por subir" (+ botón Reintentar)
 *  - todo subido          → no se muestra nada
 */
export function SyncStatus({
  online,
  pending,
  syncing,
  onRetry,
}: {
  online: boolean;
  pending: number;
  syncing: boolean;
  onRetry: () => void;
}) {
  if (online && pending === 0) return null;

  const series = `${pending} serie${pending === 1 ? "" : "s"}`;
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-100"
    >
      <Icon name={online ? "cloud" : "wifiOff"} size={16} className="shrink-0 text-amber-300" />
      <span className="min-w-0 flex-1">
        {!online
          ? `Sin conexión. Sigue entrenando: ${pending > 0 ? `${series} guardada${pending === 1 ? "" : "s"} en el celular` : "lo que registres se guarda en el celular"} y se sube sola al volver la red.`
          : syncing
            ? `Subiendo ${series}…`
            : `${series} por subir. Se reintenta sola.`}
      </span>
      {online && pending > 0 && !syncing && (
        <button type="button" onClick={onRetry} className="shrink-0 rounded-lg px-2 py-1 font-semibold text-amber-200 hover:bg-white/5">
          Reintentar
        </button>
      )}
    </div>
  );
}
