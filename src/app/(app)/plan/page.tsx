import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { sumMacros } from "@/lib/macros";
import { getDayNutrition } from "@/lib/queries/nutrition";
import { GoalForm } from "@/components/plan/GoalForm";
import { MealEditor } from "@/components/plan/MealEditor";
import { AddMealForm } from "@/components/plan/AddMealForm";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * "Mi plan": editar metas, comidas e ingredientes sin tocar código.
 * Reutiliza getDayNutrition(hoy): ya trae la meta vigente y las comidas activas.
 */
export default function PlanPage() {
  return (
    <Suspense fallback={<PlanSkeleton />}>
      <PlanView />
    </Suspense>
  );
}

async function PlanView() {
  const supabase = await createClient();
  const { goal, meals } = await getDayNutrition(supabase, todayISO());
  const planTotals = sumMacros(meals.flatMap((m) => m.items));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Mi plan"
        subtitle="Metas y comidas. Los días pasados no cambian."
        action={
          <Link
            href="/nutrition"
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-indigo-300 hover:bg-white/5"
          >
            <Icon name="chevronLeft" size={14} /> Macros
          </Link>
        }
      />

      <div className="space-y-4 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <aside className="space-y-4 lg:sticky lg:top-10">
          <GoalForm goal={goal} planTotals={planTotals} />
          <div className="hidden lg:block">
            <AddMealForm />
          </div>
        </aside>
        <section className="min-w-0 space-y-4">
          <p className="px-1 text-[11px] text-slate-500">
            Toca un ingrediente para editarlo. Lo que ya registraste en días pasados no cambia.
          </p>
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {meals.map((meal) => (
              <MealEditor key={meal.id} meal={meal} />
            ))}
          </div>
          <div className="lg:hidden">
            <AddMealForm />
          </div>
        </section>
      </div>
    </div>
  );
}

function PlanSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[200, 240, 240, 100].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
