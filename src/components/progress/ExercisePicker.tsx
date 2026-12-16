"use client";

import { useRouter } from "next/navigation";

/**
 * Selector de ejercicio. Un <select> nativo: en el celular abre la lista
 * del sistema (grande y cómoda). Cambiarlo solo cambia ?exercise= en la URL.
 */
export function ExercisePicker({
  options,
  value,
}: {
  options: { id: string; name: string; logged: number }[];
  value: string;
}) {
  const router = useRouter();
  const withData = options.filter((o) => o.logged > 0);
  const without = options.filter((o) => o.logged === 0);

  return (
    <label className="block">
      <span className="sr-only">Ejercicio</span>
      <select
        value={value}
        onChange={(e) => router.replace(`/progress?exercise=${e.target.value}`, { scroll: false })}
        className="h-12 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 text-sm font-semibold text-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
      >
        {withData.length > 0 && (
          <optgroup label="Con registros">
            {withData.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={withData.length > 0 ? "Sin registros aún" : "Ejercicios"}>
          {without.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}
