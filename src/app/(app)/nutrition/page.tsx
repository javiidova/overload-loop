import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";
import { ensureUserPlan } from "@/lib/seed";
import { getDayNutrition } from "@/lib/queries/nutrition";
import { DatePicker } from "@/components/layout/DatePicker";
import { MacroDashboard } from "@/components/nutrition/MacroDashboard";
import { MealChecklist } from "@/components/nutrition/MealChecklist";
import { CustomFoodForm } from "@/components/nutrition/CustomFoodForm";
import { ConsumedList } from "@/components/nutrition/ConsumedList";
import { Card } from "@/components/ui/Card";

/**
 * Página de Nutrición: ORQUESTA, no dibuja.
 * 1. Decide la fecha activa (?date=YYYY-MM-DD o hoy en Lima).
 * 2. Se asegura de que tu plan exista (semilla).
 * 3. Pide los datos del día y se los pasa a los componentes por props.
 */
export default function NutritionPage({ searchParams }: PageProps<"/nutrition">) {
  return (
    <Suspense fallback={<NutritionSkeleton />}>
      <NutritionView searchParams={searchParams} />
    </Suspense>
  );
}

async function NutritionView({
  searchParams,
}: {
  searchParams: PageProps<"/nutrition">["searchParams"];
}) {
  const { date: raw } = await searchParams;
  const today = todayISO();
  const date = isISODate(raw) ? raw : today;

  const supabase = await createClient();
  await ensureUserPlan(supabase);
  const day = await getDayNutrition(supabase, date);
  const checkedIds = day.logs.flatMap((l) => (l.meal_item_id ? [l.meal_item_id] : []));

  return (
    <div className="space-y-4">
      <DatePicker date={date} today={today} />
      <MacroDashboard totals={day.totals} goal={day.goal} />
      <MealChecklist date={date} meals={day.meals} checkedIds={checkedIds} />
      <CustomFoodForm date={date} />
      <ConsumedList date={date} logs={day.logs} />
    </div>
  );
}

function NutritionSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[56, 128, 320, 160].map((h) => (
        <Card key={h} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
