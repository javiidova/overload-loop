import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";
import { isISOMonth, monthOf } from "@/lib/calendar";
import { getDaySummary, getMonthDays } from "@/lib/queries/calendar";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { DaySummaryPanel } from "@/components/calendar/DaySummaryPanel";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * Calendario: ?month=YYYY-MM elige el mes y ?date=YYYY-MM-DD el día del panel.
 * Sin parámetros: el mes actual con hoy seleccionado.
 */
export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <CalendarView searchParams={searchParams} />
    </Suspense>
  );
}

async function CalendarView({ searchParams }: { searchParams: PageProps<"/calendar">["searchParams"] }) {
  // createClient() primero: su connection() habilita leer la hora.
  const supabase = await createClient();
  const { month: rawMonth, date: rawDate } = await searchParams;
  const today = todayISO();

  const month = isISOMonth(rawMonth) ? rawMonth : monthOf(isISODate(rawDate) ? rawDate : today);
  // Día del panel: el elegido si cae en este mes; si no, hoy (o el 1 del mes si hoy no está en él).
  const selected =
    isISODate(rawDate) && monthOf(rawDate) === month ? rawDate : monthOf(today) === month ? today : `${month}-01`;

  const days = await getMonthDays(supabase, month);
  const summary = await getDaySummary(supabase, selected, days[selected] ?? null);

  return (
    <div className="space-y-4">
      <PageHeader title="Calendario" subtitle="La constancia se ve en los puntos." />
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6 lg:space-y-0">
        <MonthCalendar month={month} selected={selected} today={today} days={days} />
        <div className="lg:sticky lg:top-10">
          <DaySummaryPanel summary={summary} />
        </div>
      </div>
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[360, 140, 72].map((h) => (
        <Card key={h} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
