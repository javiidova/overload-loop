"use client";

import { useRef, useState, useTransition } from "react";
import type { SetLog } from "@/types/domain";
import { kg, progressBadge } from "@/lib/progression";

type Ghost = { weight_kg: number | null; reps: number } | undefined;

/**
 * Una serie: [S1] [kg] [reps] [✓]. Pensada para una mano:
 *  - inputs grandes (h-12) con teclado numérico del celular;
 *  - si dejas el kg vacío, al tocar ✓ usa el sugerido (el de la semana pasada
 *    o el de tu serie anterior), que se ve en gris como placeholder;
 *  - ✓ guarda y arranca el descanso. Tocar ✓ de nuevo desmarca la serie.
 *  - el badge (🔥 / ↑) se calcula en vivo mientras escribes.
 */
export function SetRow({
  setNumber,
  initial,
  ghost,
  suggestedKg,
  onSave,
  onCompleted,
}: {
  setNumber: number;
  initial: SetLog | undefined;
  ghost: Ghost;
  suggestedKg: number | null;
  onSave: (v: { weightKg: number | null; reps: number | null; completed: boolean }) => Promise<void>;
  onCompleted: () => void;
}) {
  const [weight, setWeight] = useState(initial?.weight_kg?.toString() ?? "");
  const [reps, setReps] = useState(initial?.reps?.toString() ?? "");
  const [done, setDone] = useState(initial?.completed ?? false);
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const repsRef = useRef<HTMLInputElement>(null);
  const saved = useRef({ weight, reps, done });

  const weightNum = parse(weight) ?? (done ? suggestedKg : null);
  const repsNum = parse(reps);
  const badge = progressBadge({ weight_kg: weightNum, reps: repsNum }, ghost);

  function persist(next: { weight: string; reps: string; done: boolean }) {
    const prev = saved.current;
    if (prev.weight === next.weight && prev.reps === next.reps && prev.done === next.done) return;
    saved.current = next;
    setError(false);
    startTransition(async () => {
      try {
        await onSave({ weightKg: parse(next.weight), reps: parse(next.reps), completed: next.done });
      } catch {
        saved.current = prev;
        setError(true);
      }
    });
  }

  function toggleDone() {
    if (done) {
      setDone(false);
      persist({ weight, reps, done: false });
      return;
    }
    if (parse(reps) === null) {
      repsRef.current?.focus(); // sin reps no hay serie: te llevamos al campo
      return;
    }
    const w = weight === "" && suggestedKg !== null ? kg(suggestedKg) : weight;
    setWeight(w);
    setDone(true);
    persist({ weight: w, reps, done: true });
    onCompleted();
  }

  const input =
    "h-12 w-full rounded-xl border bg-slate-950 text-center text-base font-semibold tabular-nums text-slate-100 placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none";

  return (
    <li className="flex items-center gap-2">
      <span className={`w-8 shrink-0 text-center text-xs font-bold ${done ? "text-emerald-400" : "text-slate-500"}`}>
        S{setNumber}
      </span>

      <label className="flex-1">
        <span className="sr-only">Kilos serie {setNumber}</span>
        <input
          inputMode="decimal"
          enterKeyHint="next"
          value={weight}
          placeholder={suggestedKg !== null ? kg(suggestedKg) : "kg"}
          onChange={(e) => setWeight(e.target.value.replace(",", "."))}
          onBlur={() => persist({ weight, reps, done })}
          className={`${input} ${done ? "border-emerald-500/40" : "border-slate-700"}`}
        />
      </label>

      <label className="flex-1">
        <span className="sr-only">Repeticiones serie {setNumber}</span>
        <input
          ref={repsRef}
          inputMode="numeric"
          enterKeyHint="done"
          value={reps}
          placeholder={ghost ? String(ghost.reps) : "reps"}
          onChange={(e) => setReps(e.target.value.replace(/\D/g, ""))}
          onBlur={() => persist({ weight, reps, done })}
          className={`${input} ${done ? "border-emerald-500/40" : "border-slate-700"}`}
        />
      </label>

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Serie ${setNumber} completada`}
        onClick={toggleDone}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-lg font-bold ${
          done ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600 text-slate-500 active:bg-slate-800"
        }`}
      >
        ✓
      </button>

      <span className="w-16 shrink-0 text-right text-[11px] font-semibold">
        {error ? (
          <span className="text-rose-400">Sin guardar</span>
        ) : badge ? (
          <span className={badge.kind === "weight" ? "text-amber-300" : "text-emerald-300"}>{badge.text}</span>
        ) : null}
      </span>
    </li>
  );
}

function parse(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
