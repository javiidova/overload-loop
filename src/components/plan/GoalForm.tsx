import type { Goal, Macros } from "@/types/domain";
import { saveGoal } from "@/app/(app)/plan/actions";
import { fmt } from "@/lib/macros";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { MacroInputs } from "./MacroInputs";
import { primaryBtn } from "./styles";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * Meta diaria. Guardar crea una versión NUEVA desde hoy: los días pasados
 * se siguen comparando con la meta que tenías entonces.
 */
export function GoalForm({ goal, planTotals }: { goal: Goal | null; planTotals: Macros }) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-white">Meta diaria</h2>
        <p className="text-[11px] text-slate-500">
          {goal ? `Vigente desde ${goal.valid_from}. ` : ""}Si la cambias, aplica desde hoy.{" "}
          <Link href="/body" className="font-semibold text-indigo-300 underline-offset-2 hover:underline">
            Ver recomendación según tu peso
          </Link>
        </p>
      </div>
      <form action={saveGoal} className="space-y-3">
        <MacroInputs defaults={goal ?? undefined} />
        <SubmitButton className={`${primaryBtn} w-full`}>Guardar meta</SubmitButton>
      </form>
      <p className="rounded-lg bg-slate-950/60 px-2 py-1.5 text-[11px] text-slate-400">
        Tu plan de comidas suma{" "}
        <span className="font-semibold text-slate-200">
          {fmt(planTotals.kcal)} kcal · {fmt(planTotals.protein_g)} P · {fmt(planTotals.carbs_g)} C · {fmt(planTotals.fat_g)} G
        </span>
      </p>
    </Card>
  );
}
