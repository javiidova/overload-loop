import { saveMeal } from "@/app/(app)/plan/actions";
import { Card } from "@/components/ui/Card";
import { inputCls, primaryBtn } from "./styles";
import { SubmitButton } from "@/components/ui/SubmitButton";

/** Crear un bloque de comida nuevo (ej. "Merienda"). */
export function AddMealForm() {
  return (
    <Card className="space-y-2">
      <h2 className="text-base font-semibold text-white">Nueva comida</h2>
      <form action={saveMeal} className="flex gap-2">
        <input name="name" required maxLength={60} placeholder="Ej. Merienda" aria-label="Nombre de la comida" className={inputCls} />
        <SubmitButton className={primaryBtn} pendingText="…">
          Crear
        </SubmitButton>
      </form>
    </Card>
  );
}
