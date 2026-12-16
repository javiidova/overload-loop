"use client";

import { usePathname, useRouter } from "next/navigation";
import { addDays, formatLong } from "@/lib/dates";
import type { ISODate } from "@/types/domain";
import { Icon } from "@/components/ui/Icon";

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
  const arrow =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/5 active:scale-95";

  return (
    <div className="flex items-center gap-1 rounded-2xl border border-white/[0.06] bg-slate-900/70 p-1.5">
      <button type="button" onClick={() => go(addDays(date, -1))} aria-label="Día anterior" className={arrow}>
        <Icon name="chevronLeft" />
      </button>

      <label className="relative flex flex-1 cursor-pointer flex-col items-center">
        <span className="flex items-center gap-1.5 text-sm font-semibold capitalize text-white">
          <Icon name="calendar" size={14} className="text-indigo-300" />
          {isToday ? "Hoy" : formatLong(date)}
        </span>
        <span className="text-[11px] capitalize text-slate-400">{isToday ? formatLong(date) : "Toca para elegir"}</span>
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
        <button type="button" onClick={() => go(addDays(date, 1))} aria-label="Día siguiente" className={arrow}>
          <Icon name="chevronRight" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => go(today)}
          className="h-11 shrink-0 rounded-xl bg-indigo-500 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 active:scale-95"
        >
          Hoy
        </button>
      )}
    </div>
  );
}
