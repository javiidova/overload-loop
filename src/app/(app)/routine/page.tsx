import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getExerciseNames, getRoutine } from "@/lib/queries/workout";
import { DayEditor } from "@/components/routine/DayEditor";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * Editor de rutina: ?day=1..7 elige el día. Reutiliza getRoutine(), la misma
 * consulta que usa la pantalla de entreno.
 */
export default function RoutinePage({ searchParams }: PageProps<"/routine">) {
  return (
    <Suspense fallback={<RoutineSkeleton />}>
      <RoutineView searchParams={searchParams} />
    </Suspense>
  );
}

async function RoutineView({ searchParams }: { searchParams: PageProps<"/routine">["searchParams"] }) {
  const supabase = await createClient();
  const { day: raw } = await searchParams;
  const [days, catalog] = await Promise.all([getRoutine(supabase), getExerciseNames(supabase)]);

  if (days.length === 0) {
    return <Card className="text-center text-sm text-slate-400">Abre Rutina una vez para crear tu plan.</Card>;
  }
  const day = days.find((d) => d.day_number === Number(raw)) ?? days[0];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Editar rutina"
        subtitle="Tu historial y el Ghost Mode no se pierden."
        action={
          <Link
            href={`/workout?day=${day.day_number}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-indigo-300 hover:bg-white/5"
          >
            <Icon name="chevronLeft" size={14} /> Rutina
          </Link>
        }
      />

      <nav aria-label="Día" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-7 md:gap-2 md:overflow-visible md:px-0">
        {days.map((d) => {
          const active = d.id === day.id;
          return (
            <Link
              key={d.id}
              href={`/routine?day=${d.day_number}`}
              replace
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={`flex min-h-12 min-w-16 shrink-0 snap-start flex-col items-center justify-center rounded-xl border px-3 transition active:scale-95 ${
                active
                  ? "border-indigo-400 bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                  : "border-white/[0.08] bg-slate-900/70 text-slate-300"
              }`}
            >
              <span className="text-[10px] font-medium opacity-70">D{d.day_number}</span>
              <span className="text-xs font-semibold">{d.is_rest ? "Descanso" : d.name}</span>
            </Link>
          );
        })}
      </nav>

      <DayEditor key={day.id} day={day} catalog={catalog} />
    </div>
  );
}

function RoutineSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[56, 48, 160, 220, 200].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
