"use client";

import { useEffect, useState } from "react";
import type { ISODate } from "@/types/domain";
import { formatMonth, monthGrid, monthOf, shiftMonth, type ISOMonth } from "@/lib/calendar";
import { getMonthMarks } from "@/app/(app)/calendar/actions";
import { Icon } from "@/components/ui/Icon";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
type Marks = Record<ISODate, { food: boolean; workout: boolean }>;

/**
 * Calendario compacto que se abre al tocar la fecha del selector.
 * Mismo formato que la pantalla Calendario (lunes a domingo, puntos ámbar =
 * macros, índigo = entreno), pero elegir un día solo llama a `onPick`.
 * Los puntos se piden al servidor por mes, y se recuerdan mientras está abierto.
 */
export function MiniCalendar({
  selected,
  today,
  onPick,
}: {
  selected: ISODate;
  today: ISODate;
  onPick: (d: ISODate) => void;
}) {
  const [month, setMonth] = useState<ISOMonth>(monthOf(selected));
  const [marks, setMarks] = useState<Record<ISOMonth, Marks>>({});

  useEffect(() => {
    if (marks[month]) return;
    let alive = true;
    getMonthMarks(month)
      .then((m) => alive && setMarks((prev) => ({ ...prev, [month]: m })))
      .catch(() => {}); // sin red: el calendario funciona igual, solo sin puntos
    return () => {
      alive = false;
    };
  }, [month, marks]);

  const current = marks[month] ?? {};
  const nav = "flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/5 active:scale-95";

  return (
    <div className="w-72 space-y-2 rounded-2xl border border-white/10 bg-slate-900 p-3 shadow-2xl shadow-black/50">
      <header className="flex items-center justify-between">
        <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior" className={nav}>
          <Icon name="chevronLeft" size={18} />
        </button>
        <span className="text-sm font-semibold capitalize text-white">{formatMonth(month)}</span>
        <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente" className={nav}>
          <Icon name="chevronRight" size={18} />
        </button>
      </header>

      <div role="grid" aria-label={formatMonth(month)} className="space-y-1">
        <div role="row" className="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-500">
          {WEEKDAYS.map((w, i) => (
            <span role="columnheader" key={i}>
              {w}
            </span>
          ))}
        </div>
        {monthGrid(month).map((week, i) => (
          <div role="row" key={i} className="grid grid-cols-7 gap-0.5">
            {week.map((date, j) => {
              if (!date) return <span key={j} role="gridcell" />;
              const info = current[date];
              const isSelected = date === selected;
              const isToday = date === today;
              return (
                <button
                  key={date}
                  type="button"
                  role="gridcell"
                  aria-selected={isSelected}
                  aria-label={`${Number(date.slice(8))}${info?.food ? ", macros" : ""}${info?.workout ? ", entreno" : ""}`}
                  onClick={() => onPick(date)}
                  className={`flex h-9 flex-col items-center justify-center rounded-lg text-xs font-semibold transition ${
                    isSelected
                      ? "bg-indigo-500 text-white"
                      : isToday
                        ? "border border-indigo-400/60 text-indigo-200"
                        : date > today
                          ? "text-slate-600 hover:bg-white/5"
                          : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  {Number(date.slice(8))}
                  <span className="mt-0.5 flex h-1 gap-0.5" aria-hidden>
                    {info?.food && <span className="h-1 w-1 rounded-full bg-amber-400" />}
                    {info?.workout && <span className="h-1 w-1 rounded-full bg-indigo-400" />}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <footer className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
        <span className="flex items-center gap-2">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Macros</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-indigo-400" /> Entreno</span>
        </span>
        <button type="button" onClick={() => onPick(today)} className="rounded-md px-2 py-1 font-semibold text-indigo-300 hover:bg-white/5">
          Ir a hoy
        </button>
      </footer>
    </div>
  );
}
