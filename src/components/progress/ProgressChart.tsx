"use client";

import { useState } from "react";
import type { ProgressPoint } from "@/types/domain";
import { kg } from "@/lib/progression";
import { formatShort as shortDate } from "@/lib/dates";

/**
 * Gráfico de línea en SVG puro (sin librerías: menos JS para el celular).
 *
 * Reglas de diseño que sigue:
 *  - Una sola serie → sin leyenda; el último valor va escrito al final de la línea.
 *  - Línea de 2px, puntos de 8px con anillo del color del fondo.
 *  - Grilla tenue, un solo eje Y. Para comparar peso y 1RM se usa el selector
 *    (cada uno en su propia vista), nunca dos ejes a la vez.
 *  - Tocar o pasar el dedo muestra una guía vertical y el detalle de esa sesión.
 */

type Metric = "top_weight" | "e1rm";
const METRICS: { key: Metric; label: string }[] = [
  { key: "top_weight", label: "Peso máximo" },
  { key: "e1rm", label: "1RM estimado" },
];

const W = 340;
const H = 200;
const PAD = { top: 16, right: 44, bottom: 24, left: 34 };
const SURFACE = "#0f172a"; // slate-900, el fondo de la tarjeta

export function ProgressChart({ points }: { points: ProgressPoint[] }) {
  const [metric, setMetric] = useState<Metric>("top_weight");
  const [active, setActive] = useState<number | null>(null);

  const values = points.map((p) => p[metric]);
  const [lo, hi, ticks] = niceScale(Math.min(...values), Math.max(...values));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - ((v - lo) / (hi - lo || 1)) * plotH;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[metric]).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  const sel = active !== null ? points[active] : null;

  // Punto más cercano al dedo/cursor (en coordenadas del viewBox).
  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - vx) < Math.abs(x(best) - vx)) best = i;
    });
    setActive(best);
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-1 rounded-xl bg-slate-950/60 p-1" role="tablist" aria-label="Métrica">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            role="tab"
            aria-selected={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`h-9 flex-1 rounded-lg text-xs font-semibold ${
              metric === m.key ? "bg-slate-800 text-slate-100" : "text-slate-400"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative">
        {/* Tooltip HTML encima del SVG: texto nítido y fácil de leer. */}
        {sel && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-950/95 px-2 py-1 text-[11px] shadow-lg"
            style={{ left: `${(x(active!) / W) * 100}%` }}
          >
            <p className="font-semibold text-slate-100">{shortDate(sel.date)}</p>
            <p className="text-slate-300">
              {kg(sel.top_weight)}kg × {sel.top_reps} · 1RM {kg(sel.e1rm)}kg
            </p>
          </div>
        )}

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none select-none"
          role="img"
          aria-label={`${METRICS.find((m) => m.key === metric)!.label}: de ${kg(values[0])} a ${kg(values[last])} kg en ${points.length} sesiones`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setActive(null)}
        >
          {/* Grilla y eje Y */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#1e293b" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[10px]">
                {kg(t)}
              </text>
            </g>
          ))}

          {/* Eje X: solo primera y última fecha, sin amontonar */}
          <text x={x(0)} y={H - 6} textAnchor={points.length === 1 ? "middle" : "start"} className="fill-slate-500 text-[10px]">
            {shortDate(points[0].date)}
          </text>
          {points.length > 1 && (
            <text x={x(last)} y={H - 6} textAnchor="end" className="fill-slate-500 text-[10px]">
              {shortDate(points[last].date)}
            </text>
          )}

          {/* Guía vertical del punto activo */}
          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="#475569" strokeWidth={1} />
          )}

          <path d={path} fill="none" stroke="#818cf8" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {points.map((p, i) => (
            <circle
              key={p.date}
              cx={x(i)}
              cy={y(p[metric])}
              r={i === active ? 5.5 : 4}
              fill="#818cf8"
              stroke={SURFACE}
              strokeWidth={2}
            />
          ))}

          {/* Etiqueta directa del último valor */}
          <text x={x(last) + 8} y={y(values[last])} dy="0.32em" className="fill-slate-200 text-[11px] font-semibold">
            {kg(values[last])}kg
          </text>
        </svg>
      </div>
    </div>
  );
}

/** Escala "bonita": límites y marcas en números redondos (2.5, 5, 10…). */
function niceScale(min: number, max: number): [number, number, number[]] {
  if (min === max) {
    min = Math.max(0, min - 5);
    max = max + 5;
  }
  const raw = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 100) / 100);
  return [lo, hi, ticks];
}
