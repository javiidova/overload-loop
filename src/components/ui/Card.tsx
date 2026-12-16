import type { HTMLAttributes } from "react";

/** Contenedor base de cada bloque: superficie un tono sobre el fondo, borde sutil. */
export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.06] bg-slate-900/70 p-4 shadow-xl shadow-black/20 ${className}`}
      {...props}
    />
  );
}
