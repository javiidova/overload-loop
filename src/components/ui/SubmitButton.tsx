"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/**
 * Botón de envío que se entera solo de que su <form> está guardando
 * (useFormStatus): se desactiva y muestra un spinner. Así nunca se toca
 * dos veces "Guardar" ni hay dudas de si se envió.
 */
export function SubmitButton({
  children,
  pendingText = "Guardando…",
  className,
}: {
  children: ReactNode;
  pendingText?: string;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={className}>
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
