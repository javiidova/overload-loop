import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getExerciseHistory, getExerciseOptions } from "@/lib/queries/progress";
import { ExercisePicker } from "@/components/progress/ExercisePicker";
import { ProgressStats } from "@/components/progress/ProgressStats";
import { ProgressChart } from "@/components/progress/ProgressChart";
import { ProgressTable } from "@/components/progress/ProgressTable";
import type { ExerciseHistory } from "@/types/domain";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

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
  const { exercise: raw, mode: rawMode, gym: rawGym } = await searchParams;

  const options = await getExerciseOptions(supabase);
  if (options.length === 0) {
    return (
      <Card className="text-center text-sm text-slate-400">
        Aún no tienes rutina. Entra a <Link href="/workout" className="text-indigo-300 underline">Rutina</Link> para crearla.
      </Card>
    );
  }

  const selected = options.find((o) => o.id === raw) ?? options[0];
  const histories = await getExerciseHistory(supabase, selected.id);

  // Máquinas: una curva por gimnasio. Por defecto, donde lo hiciste por última vez.
  const history = histories.find((h) => gymKey(h) === rawGym) ??
    histories[0] ?? { gym: null, bilateral: [], unilateral: [] };

  // A 2 manos y a 1 mano son curvas distintas. Por defecto: el modo de tu último entreno.
  const lastBi = history.bilateral.at(-1)?.date ?? "";
  const lastUni = history.unilateral.at(-1)?.date ?? "";
  const hasBoth = history.bilateral.length > 0 && history.unilateral.length > 0;
  // El modo de la URL solo vale si este gimnasio tiene los dos.
  const mode: Mode = hasBoth && (rawMode === "uni" || rawMode === "bi") ? rawMode : lastUni > lastBi ? "uni" : "bi";
  const points = mode === "uni" ? history.unilateral : history.bilateral;
  const base = `/progress?exercise=${selected.id}`;

  return (
    <div className="space-y-4">
      <PageHeader title="Progreso" subtitle="Tu curva de fuerza, ejercicio por ejercicio." />
      <div className="md:max-w-sm">
        <ExercisePicker options={options} value={selected.id} />
      </div>

      {histories.length > 1 && (
        <Switch
          label="Gimnasio"
          active={gymKey(history)}
          items={histories.map((h) => ({
            value: gymKey(h),
            label: h.gym?.name ?? "Sin gimnasio",
            href: `${base}&gym=${gymKey(h)}`,
          }))}
          hint="Cada gimnasio tiene su propia curva y sus récords: las máquinas no pesan igual."
        />
      )}
      {hasBoth && (
        <Switch
          label="Modo"
          active={mode}
          items={[
            { value: "bi", label: "A 2 manos", href: `${base}&gym=${gymKey(history)}&mode=bi` },
            { value: "uni", label: "Unilateral", href: `${base}&gym=${gymKey(history)}&mode=uni` },
          ]}
          hint="Se miden por separado: el peso a una mano no se compara con el de dos."
        />
      )}

      {points.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
            <Icon name="trending" size={24} />
          </span>
          <p className="text-base font-semibold text-white">Sin registros de {selected.name}</p>
          <p className="text-xs text-slate-400">Registra series en Rutina y aquí verás tu curva de progreso.</p>
        </Card>
      ) : (
        <>
          <ProgressStats points={points} />
          <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-6 lg:space-y-0">
            <Card>
              <ProgressChart key={`${selected.id}-${gymKey(history)}-${mode}`} points={points} />
            </Card>
            <Card>
              <ProgressTable points={points} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

type Mode = "bi" | "uni";

const gymKey = (h: ExerciseHistory) => h.gym?.id ?? "none";

/** Selector de curva (gimnasio o modo). Solo aparece cuando hay más de una opción. */
function Switch({
  label,
  active,
  items,
  hint,
}: {
  label: string;
  active: string;
  items: { value: string; label: string; href: string }[];
  hint: string;
}) {
  return (
    <div className="space-y-1.5 md:max-w-sm">
      <nav aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-slate-900/70 p-1">
        {items.map((it) => (
          <Link
            key={it.value}
            href={it.href}
            replace
            scroll={false}
            aria-current={active === it.value ? "true" : undefined}
            className={`flex min-h-10 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
              active === it.value ? "bg-indigo-500 text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {it.label}
          </Link>
        ))}
      </nav>
      <p className="px-1 text-[11px] text-slate-500">{hint}</p>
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
