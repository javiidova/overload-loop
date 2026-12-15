import type { ISODate } from "@/types/domain";
import { addCustomFood } from "@/app/(app)/nutrition/actions";
import { Card } from "@/components/ui/Card";

const input =
  "h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-base outline-none focus:border-indigo-500";

/**
 * Formulario de alimento extra. Server Component: el <form> llama a la
 * Server Action directamente y React lo limpia al terminar.
 * La fecha viaja en un input oculto para guardar en el día que estás viendo.
 */
export function CustomFoodForm({ date }: { date: ISODate }) {
  return (
    <Card>
      <h2 className="mb-3 text-sm font-bold text-slate-200">Añadir alimento extra</h2>
      <form action={addCustomFood} className="grid grid-cols-3 gap-2">
        <input type="hidden" name="date" value={date} />
        <input name="name" required maxLength={80} placeholder="Nombre" aria-label="Nombre del alimento" className={`${input} col-span-3`} />
        <input name="kcal" inputMode="decimal" placeholder="Kcal" aria-label="Calorías" className={input} />
        <input name="protein_g" inputMode="decimal" placeholder="Prot (g)" aria-label="Proteína en gramos" className={input} />
        <input name="carbs_g" inputMode="decimal" placeholder="Carb (g)" aria-label="Carbohidratos en gramos" className={input} />
        <button
          type="submit"
          className="col-span-3 h-12 rounded-xl border border-slate-700 bg-slate-800 text-sm font-semibold text-indigo-300 active:bg-slate-700"
        >
          + Agregar a este día
        </button>
      </form>
    </Card>
  );
}
