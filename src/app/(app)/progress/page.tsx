import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getExerciseHistory, getExerciseOptions } from "@/lib/queries/progress";
import { ExercisePicker } from "@/components/progress/ExercisePicker";
import { ProgressStats } from "@/components/progress/ProgressStats";
import { ProgressChart } from "@/components/progress/ProgressChart";
import { ProgressTable } from "@/components/progress/ProgressTable";
import { Card } from "@/components/ui/Card";

/**
 * Progreso por ejercicio: ?exercise=<id>. Sin parámetro, el primer ejercicio
 * con registros. Igual que las demás páginas: orquesta y reparte por props.
 */
export default function ProgressPage({ searchParams }: PageProps<"/progress">) {
  return (
    <Suspense fallback={<ProgressSkeleton />}>
      <ProgressView searchParams={searchParams} />
    </Suspense>
  );
}

async function ProgressView({ searchParams }: { searchParams: PageProps<"/progress">["searchParams"] }) {
  const supabase = await createClient();
  const { exercise: raw } = await searchParams;

  const options = await getExerciseOptions(supabase);
  if (options.length === 0) {
    return (
      <Card className="text-center text-sm text-slate-400">
        Aún no tienes rutina. Entra a <Link href="/workout" className="text-indigo-300 underline">Rutina</Link> para crearla.
      </Card>
    );
  }

  const selected = options.find((o) => o.id === raw) ?? options[0];
  const points = await getExerciseHistory(supabase, selected.id);

  return (
    <div className="space-y-4">
      <ExercisePicker options={options} value={selected.id} />

      {points.length === 0 ? (
        <Card className="space-y-1 text-center">
          <p className="text-2xl">📈</p>
          <p className="text-sm font-semibold text-slate-200">Sin registros de {selected.name}</p>
          <p className="text-xs text-slate-400">Registra series en Rutina y aquí verás tu curva de progreso.</p>
        </Card>
      ) : (
        <>
          <ProgressStats points={points} />
          <Card>
            <ProgressChart key={selected.id} points={points} />
          </Card>
          <Card>
            <ProgressTable points={points} />
          </Card>
        </>
      )}
    </div>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[48, 80, 260, 200].map((h) => (
        <Card key={h} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
