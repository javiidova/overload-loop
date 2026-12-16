import Link from "next/link";
import type { CalendarDay, ISODate } from "@/types/domain";
import { formatMonth, monthGrid, shiftMonth, type ISOMonth } from "@/lib/calendar";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * Calendario mensual de constancia. Server Component: cada día es un <Link>
 * que cambia la URL (?month=&date=) y el servidor pinta el panel de ese día.
 * Puntos: ámbar = registraste macros · índigo = entrenaste.
 */
export function MonthCalendar({
  month,
  selected,
  today,
  days,
}: {
  month: ISOMonth;
  selected: ISODate;
  today: ISODate;
  days: Record<ISODate, CalendarDay>;
}) {
  const href = (m: ISOMonth, d?: ISODate) => `/calendar?month=${m}${d ? `&date=${d}` : ""}`;
  const values = Object.values(days);
  const workouts = values.filter((d) => d.has_workout).length;
  const foodDays = values.filter((d) => d.has_food).length;

  return (
    <Card className="space-y-3">
      <header className="flex items-center justify-between">
        <Link
          href={href(shiftMonth(month, -1))}
          replace
          scroll={false}
          aria-label="Mes anterior"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/5 active:scale-95"
        >
          <Icon name="chevronLeft" />
        </Link>
        <h2 className="text-base font-semibold capitalize text-white">{formatMonth(month)}</h2>
        <Link
          href={href(shiftMonth(month, 1))}
          replace
          scroll={false}
          aria-label="Mes siguiente"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/5 active:scale-95"
        >
          <Icon name="chevronRight" />
        </Link>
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
          <div role="row" key={i} className="grid grid-cols-7 gap-1">
            {week.map((date, j) => {
              if (!date) return <span key={j} role="gridcell" />;
              const info = days[date];
              const isSelected = date === selected;
              const isToday = date === today;
              const isFuture = date > today;
              return (
                <Link
                  key={date}
                  role="gridcell"
                  href={href(month, date)}
                  replace
                  scroll={false}
                  aria-selected={isSelected}
                  aria-label={`${Number(date.slice(8))}${info?.has_food ? ", macros" : ""}${info?.has_workout ? ", entreno" : ""}`}
                  className={`flex h-11 flex-col items-center justify-center rounded-xl text-xs font-semibold md:h-16 md:text-sm ${
                    isSelected
                      ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                      : isToday
                        ? "border border-indigo-400/60 text-indigo-200"
                        : isFuture
                          ? "text-slate-600"
                          : "text-slate-300 hover:bg-white/5 active:bg-white/10"
                  }`}
                >
                  {Number(date.slice(8))}
                  <span className="mt-0.5 flex h-1.5 gap-0.5" aria-hidden>
                    {info?.has_food && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                    {info?.has_workout && (
                      <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-indigo-400"}`} />
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <footer className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Macros · {foodDays}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-indigo-400" /> Entrenos · {workouts}
        </span>
      </footer>
    </Card>
  );
}
