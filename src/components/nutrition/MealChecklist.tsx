"use client";

import { useOptimistic, useTransition } from "react";
import type { ISODate, Meal } from "@/types/domain";
import { toggleMeal, toggleMealItem } from "@/app/(app)/nutrition/actions";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";

type OptimisticAction = { type: "item"; id: string } | { type: "meal"; ids: string[] };

/**
 * Checklist de comidas. Es Client Component por la "actualización optimista":
 * el check cambia AL INSTANTE en pantalla mientras la Server Action guarda en
 * Supabase. Si el servidor falla, React descarta el cambio optimista solo.
 */
export function MealChecklist({
  date,
  meals,
  checkedIds,
}: {
  date: ISODate;
  meals: Meal[];
  checkedIds: string[];
}) {
  const [, startTransition] = useTransition();
  const [checked, apply] = useOptimistic(new Set(checkedIds), (state, action: OptimisticAction) => {
    const next = new Set(state);
    if (action.type === "item") {
      if (next.has(action.id)) next.delete(action.id);
      else next.add(action.id);
    } else {
      const all = action.ids.every((id) => next.has(id));
      action.ids.forEach((id) => (all ? next.delete(id) : next.add(id)));
    }
    return next;
  });

  return (
    <Card className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-slate-200">Plan de comidas</h2>
        <span className="text-[11px] text-slate-500">Toca lo que comiste</span>
      </div>

      {meals.map((meal) => {
        const ids = meal.items.map((i) => i.id);
        const done = ids.length > 0 && ids.every((id) => checked.has(id));
        return (
          <section key={meal.id} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/50">
            <button
              type="button"
              onClick={() =>
                startTransition(async () => {
                  apply({ type: "meal", ids });
                  await toggleMeal(date, meal.id);
                })
              }
              className="flex min-h-12 w-full items-center justify-between px-3 text-left active:bg-slate-800/60"
            >
              <span className={`text-sm font-semibold ${done ? "text-emerald-400" : "text-slate-200"}`}>
                {done ? "✓ " : ""}
                {meal.name}
              </span>
              <span className="text-[11px] text-indigo-300">{done ? "Desmarcar todo" : "Marcar todo"}</span>
            </button>

            <ul className="divide-y divide-slate-800/60 border-t border-slate-800">
              {meal.items.map((item) => {
                const on = checked.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() =>
                        startTransition(async () => {
                          apply({ type: "item", id: item.id });
                          await toggleMealItem(date, item.id);
                        })
                      }
                      className="flex min-h-12 w-full items-center gap-3 px-3 text-left active:bg-slate-800/60"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs ${
                          on ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600"
                        }`}
                        aria-hidden
                      >
                        {on ? "✓" : ""}
                      </span>
                      <span className={`flex-1 text-sm ${on ? "text-slate-500 line-through" : "text-slate-200"}`}>
                        {item.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {fmt(item.kcal)} kcal · {fmt(item.protein_g)}P · {fmt(item.carbs_g)}C
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Card>
  );
}
