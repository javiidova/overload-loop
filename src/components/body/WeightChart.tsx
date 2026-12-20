"use client";

import { useState } from "react";
import type { WeekAverage } from "@/lib/body";
import { formatShort } from "@/lib/dates";
import { fmt } from "@/lib/macros";

/**
 * Curva del PROMEDIO semanal de peso (SVG puro, mismas reglas que Progreso):
 * una sola serie, sin leyenda, último valor escrito al final y guía al tocar.
 * Se grafica el promedio y no cada pesada: el peso diario sube y baja ±1 kg por agua.
 */
const W = 320;
const H = 150;
const PAD = { top: 14, right: 48, bottom: 22, left: 32 };
const SURFACE = "#0f172a";

export function WeightChart({ weeks }: { weeks: WeekAverage[] }) {
  const [active, setActive] = useState<number | null>(null);
  const values = weeks.map((w) => w.avg_kg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  // Escala de 0,5 kg con margen: ±1 kg no debería verse como un precipicio.
  const lo = Math.floor((min - 0.5) * 2) / 2;
  const hi = Math.ceil((max + 0.5) * 2) / 2;
  const span = hi - lo;
  const tickStep = span <= 2 ? 0.5 : span <= 5 ? 1 : 2;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / tickStep) * tickStep; t <= hi + 1e-9; t += tickStep) ticks.push(Math.round(t * 10) / 10);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (weeks.length === 1 ? plotW / 2 : (i / (weeks.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - ((v - lo) / (span || 1)) * plotH;
  const path = weeks.map((w, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(w.avg_kg).toFixed(1)}`).join(" ");
  const last = weeks.length - 1;
  const sel = active !== null ? weeks[active] : null;

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    weeks.forEach((_, i) => {
      if (Math.abs(x(i) - vx) < Math.abs(x(best) - vx)) best = i;
    });
    setActive(best);
  }

  return (
    <div className="relative">
      <p className="mb-1 text-[11px] text-slate-500">Promedio por semana</p>
      {sel && (
        <div
          className="pointer-events-none absolute top-4 z-10 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-950/95 px-2 py-1 text-[11px] shadow-lg"
          style={{ left: `${(x(active!) / W) * 100}%` }}
        >
          <p className="font-semibold text-slate-100">Semana del {formatShort(sel.week_start)}</p>
          <p className="text-slate-300">
            {fmt(sel.avg_kg)} kg · {sel.entries} {sel.entries === 1 ? "pesada" : "pesadas"}
          </p>
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none"
        role="img"
        aria-label={`Peso promedio semanal: de ${fmt(values[0])} a ${fmt(values[last])} kg en ${weeks.length} semanas`}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setActive(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#1e293b" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[10px]">
              {fmt(t)}
            </text>
          </g>
        ))}
        <text x={x(0)} y={H - 5} textAnchor={weeks.length === 1 ? "middle" : "start"} className="fill-slate-500 text-[10px]">
          {formatShort(weeks[0].week_start)}
        </text>
        {weeks.length > 1 && (
          <text x={x(last)} y={H - 5} textAnchor="end" className="fill-slate-500 text-[10px]">
            {formatShort(weeks[last].week_start)}
          </text>
        )}
        {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="#475569" strokeWidth={1} />}
        <path d={path} fill="none" stroke="#818cf8" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {weeks.map((w, i) => (
          <circle key={w.week_start} cx={x(i)} cy={y(w.avg_kg)} r={i === active ? 5.5 : 4} fill="#818cf8" stroke={SURFACE} strokeWidth={2} />
        ))}
        <text x={x(last) + 8} y={y(values[last])} dy="0.32em" className="fill-slate-200 text-[11px] font-semibold">
          {fmt(values[last])} kg
        </text>
      </svg>
    </div>
  );
}
