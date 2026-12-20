import type { ISODate } from "@/types/domain";
import { addCustomFood } from "@/app/(app)/nutrition/actions";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inputCls, numCls, primaryBtn } from "@/components/ui/styles";

/**
 * Formulario de alimento extra, plegado por defecto para no ocupar pantalla.
 * Server Component: el <form> llama a la Server Action y React lo limpia al terminar.
 * La fecha viaja en un input oculto para guardar en el día que estás viendo.
 */
export function CustomFoodForm({ date }: { date: ISODate }) {
  return (
    <Card className="p-0">
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
            <Icon name="plus" size={18} />
          </span>
          <span className="flex-1 text-sm font-semibold text-white">Añadir alimento extra</span>
          <Icon name="chevronDown" size={18} className="text-slate-500 transition group-open:rotate-180" />
        </summary>
        <form action={addCustomFood} className="grid grid-cols-4 gap-2 px-4 pb-4">
          <input type="hidden" name="date" value={date} />
          <input name="name" required maxLength={80} placeholder="Ej. Plátano" aria-label="Nombre del alimento" className={`${inputCls} col-span-4`} />
          <input name="kcal" inputMode="decimal" placeholder="kcal" aria-label="Calorías" className={numCls} />
          <input name="protein_g" inputMode="decimal" placeholder="Prot. g" aria-label="Proteína en gramos" className={numCls} />
          <input name="carbs_g" inputMode="decimal" placeholder="Carbos g" aria-label="Carbohidratos en gramos" className={numCls} />
          <input name="fat_g" inputMode="decimal" placeholder="Grasas g" aria-label="Grasas en gramos" className={numCls} />
          <SubmitButton className={`${primaryBtn} col-span-4`} pendingText="Agregando…">
            Agregar a este día
          </SubmitButton>
        </form>
      </details>
    </Card>
  );
}
