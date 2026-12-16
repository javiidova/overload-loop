"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import type { ISODate, Meal } from "@/types/domain";
import { toggleMeal, toggleMealItem } from "@/app/(app)/nutrition/actions";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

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
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-base font-semibold text-white">Plan de comidas</h2>
        <Link
          href="/plan"
          className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-indigo-300 hover:bg-white/5"
        >
          <Icon name="pencil" size={14} />
          Editar plan
        </Link>
      </div>

      {meals.map((meal) => {
        const ids = meal.items.map((i) => i.id);
        const doneCount = ids.filter((id) => checked.has(id)).length;
        const done = ids.length > 0 && doneCount === ids.length;
        return (
          <Card key={meal.id} className="overflow-hidden p-0">
            <button
              type="button"
              onClick={() =>
                startTransition(async () => {
                  apply({ type: "meal", ids });
                  await toggleMeal(date, meal.id);
                })
              }
              className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition active:bg-white/[0.03]"
            >
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-semibold ${done ? "text-emerald-300" : "text-white"}`}>
                  {meal.name}
                </span>
                <span className="text-[11px] text-slate-500">
                  {doneCount}/{ids.length} · {fmt(meal.items.reduce((a, i) => a + i.kcal, 0))} kcal
                </span>
              </span>
              <span
                className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold ${
                  done ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-slate-300"
                }`}
              >
                {done ? <><Icon name="check" size={14} /> Completa</> : "Marcar todo"}
              </span>
            </button>

            <ul className="divide-y divide-white/[0.04] border-t border-white/[0.06]">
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
                      className="flex min-h-12 w-full items-center gap-3 px-4 text-left transition active:bg-white/[0.03]"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                          on ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600"
                        }`}
                        aria-hidden
                      >
                        {on && <Icon name="check" size={14} strokeWidth={3} />}
                      </span>
                      <span className={`flex-1 text-sm transition ${on ? "text-slate-500 line-through" : "text-slate-200"}`}>
                        {item.name}
                      </span>
                      <span className="text-[11px] tabular-nums text-slate-500">
                        {fmt(item.kcal)} kcal · {fmt(item.protein_g)}P
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
