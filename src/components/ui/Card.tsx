import type { HTMLAttributes } from "react";

/** Contenedor base de cada bloque de la app. */
export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-lg ${className}`}
      {...props}
    />
  );
}
