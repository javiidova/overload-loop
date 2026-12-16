import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";
import { ensureUserPlan } from "@/lib/seed";
import { getWorkoutDay } from "@/lib/queries/workout";
import { DatePicker } from "@/components/layout/DatePicker";
import { DaySelector } from "@/components/workout/DaySelector";
import { WeekSummaryCard } from "@/components/workout/WeekSummaryCard";
import { WorkoutSession } from "@/components/workout/WorkoutSession";
import { Card } from "@/components/ui/Card";

/**
 * Página de Rutina: igual que Nutrición, ORQUESTA y no dibuja.
 * Lee ?date= y ?day= de la URL, pide los datos y los reparte.
 */
export default function WorkoutPage({ searchParams }: PageProps<"/workout">) {
  return (
    <Suspense fallback={<WorkoutSkeleton />}>
      <WorkoutView searchParams={searchParams} />
    </Suspense>
  );
}

async function WorkoutView({ searchParams }: { searchParams: PageProps<"/workout">["searchParams"] }) {
  // createClient() primero: su connection() habilita leer la hora (ver Nutrición).
  const supabase = await createClient();
  const { date: rawDate, day: rawDay } = await searchParams;
  const today = todayISO();
  const date = isISODate(rawDate) ? rawDate : today;
  const dayNum = Number(rawDay);
  const dayOverride = Number.isInteger(dayNum) && dayNum >= 1 && dayNum <= 7 ? dayNum : null;

  let w = await getWorkoutDay(supabase, date, dayOverride);
  // Semilla solo si aún no tienes rutina (primera visita).
  if (w.days.length === 0) {
    await ensureUserPlan(supabase);
    w = await getWorkoutDay(supabase, date, dayOverride);
  }

  return (
    <div className="space-y-4">
      <DatePicker date={date} today={today} />
      <WeekSummaryCard week={w.week} />
      <DaySelector date={date} days={w.days} activeId={w.day?.id ?? null} />

      {!w.day ? (
        <Card className="text-center text-sm text-slate-400">No encontramos tu rutina.</Card>
      ) : w.day.is_rest ? (
        <Card className="space-y-1 text-center">
          <p className="text-2xl">🛌</p>
          <p className="text-sm font-semibold text-slate-200">Día de descanso</p>
          <p className="text-xs text-slate-400">
            El músculo crece cuando descansas. Si igual quieres entrenar, elige un día arriba.
          </p>
        </Card>
      ) : (
        <WorkoutSession key={`${date}-${w.day.id}`} date={date} day={w.day} sets={w.sets} ghost={w.ghost} />
      )}
    </div>
  );
}

function WorkoutSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[56, 120, 44, 220, 220].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
