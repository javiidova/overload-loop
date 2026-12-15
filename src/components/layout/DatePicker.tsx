"use client";

import { usePathname, useRouter } from "next/navigation";
import { addDays, formatLong } from "@/lib/dates";
import type { ISODate } from "@/types/domain";

/**
 * Selector global de fecha. La fecha vive en la URL (?date=...), no en un
 * estado global: así funciona el botón "atrás" y el servidor sabe qué cargar.
 * Es Client Component porque reacciona a clics y cambia la URL.
 */
export function DatePicker({ date, today }: { date: ISODate; today: ISODate }) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (d: ISODate) => router.push(d === today ? pathname : `${pathname}?date=${d}`);
  const isToday = date === today;

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-indigo-500/30 bg-indigo-950/40 p-2">
      <button
        type="button"
        onClick={() => go(addDays(date, -1))}
        aria-label="Día anterior"
        className="h-11 w-11 shrink-0 rounded-xl bg-slate-800 text-slate-300 active:bg-slate-700"
      >
        ◀
      </button>

      <label className="relative flex-1 text-center">
        <span className="block text-sm font-semibold capitalize text-indigo-100">
          {isToday ? "Hoy" : formatLong(date)}
        </span>
        <span className="block text-[11px] text-indigo-300/80">
          {isToday ? formatLong(date) : "Toca para elegir otra fecha"}
        </span>
        {/* Input nativo invisible encima: abre el calendario del celular. */}
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && go(e.target.value)}
          aria-label="Elegir fecha"
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>

      {isToday ? (
        <button
          type="button"
          onClick={() => go(addDays(date, 1))}
          aria-label="Día siguiente"
          className="h-11 w-11 shrink-0 rounded-xl bg-slate-800 text-slate-300 active:bg-slate-700"
        >
          ▶
        </button>
      ) : (
        <button
          type="button"
          onClick={() => go(today)}
          className="h-11 shrink-0 rounded-xl bg-indigo-500 px-3 text-xs font-semibold text-white active:bg-indigo-400"
        >
          Hoy
        </button>
      )}
    </div>
  );
}
