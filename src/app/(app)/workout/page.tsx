import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";
import { ensureUserPlan } from "@/lib/seed";
import { getWorkoutDay } from "@/lib/queries/workout";
import { DatePicker } from "@/components/layout/DatePicker";
import { GymPicker } from "@/components/workout/GymPicker";
import { DaySelector } from "@/components/workout/DaySelector";
import { WeekSummaryCard } from "@/components/workout/WeekSummaryCard";
import { WorkoutSession } from "@/components/workout/WorkoutSession";
import { PendingDaysCard } from "@/components/workout/PendingDaysCard";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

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
      <PageHeader
        title="Rutina"
        subtitle={
          w.day
            ? w.day.is_rest
              ? `D${w.day.day_number} · Descanso`
              : `D${w.day.day_number} · ${w.day.name} · ${w.day.exercises.length} ejercicios${w.day.is_optional ? " · opcional" : ""}`
            : undefined
        }
        action={
          <Link
            href={`/routine${w.day ? `?day=${w.day.day_number}` : ""}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-indigo-300 hover:bg-white/5"
          >
            <Icon name="pencil" size={14} />
            Editar rutina
          </Link>
        }
      />
      {/* Escritorio: panel izquierdo fijo (fecha, semana, días) + ejercicios a la derecha. */}
      <div className="space-y-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      <aside className="space-y-4 lg:sticky lg:top-10">
        <DatePicker date={date} today={today} />
        <GymPicker date={date} gyms={w.gyms} activeId={w.gym_id} />
        <WeekSummaryCard week={w.week} />
        <DaySelector date={date} days={w.days} activeId={w.day?.id ?? null} />
      </aside>
      <section className="min-w-0 space-y-4">
      {/* Solo si no elegiste ya otro día a mano: entonces ya lo estás recuperando. */}
      {dayOverride === null && <PendingDaysCard date={date} pending={w.pending} />}

      {!w.day ? (
        <Card className="text-center text-sm text-slate-400">No encontramos tu rutina.</Card>
      ) : w.day.is_rest ? (
        <Card className="flex flex-col items-center gap-2 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
            <Icon name="moon" size={24} />
          </span>
          <p className="text-base font-semibold text-white">Día de descanso</p>
          <p className="max-w-xs text-xs text-slate-400">
            El músculo crece cuando descansas. Si quieres recuperar un día que te saltaste, elígelo en la lista de días.
          </p>
        </Card>
      ) : (
        <WorkoutSession key={`${date}-${w.day.id}`} date={date} day={w.day} sets={w.sets} ghost={w.ghost} />
      )}
      </section>
      </div>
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
