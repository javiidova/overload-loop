import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { adjustment, recommend, weeklyAverages } from "@/lib/body";
import { getBodyProfile, getBodyWeights } from "@/lib/queries/body";
import { getDayNutrition } from "@/lib/queries/nutrition";
import { ProfileForm } from "@/components/body/ProfileForm";
import { RecommendationCard } from "@/components/body/RecommendationCard";
import { WeightCard } from "@/components/body/WeightCard";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * "Peso y objetivo": orquesta, no dibuja.
 *  1. Tu perfil (altura, edad, actividad, objetivo).
 *  2. La recomendación de calorías y macros para los 3 objetivos.
 *  3. Tu peso semana a semana y si conviene ajustar las calorías.
 */
export default function BodyPage() {
  return (
    <Suspense fallback={<BodySkeleton />}>
      <BodyView />
    </Suspense>
  );
}

async function BodyView() {
  const supabase = await createClient();
  const today = todayISO();
  const [profile, weights, { goal }] = await Promise.all([
    getBodyProfile(supabase),
    getBodyWeights(supabase),
    getDayNutrition(supabase, today),
  ]);

  const latest = weights.at(-1) ?? null;
  const weeks = weeklyAverages(weights);
  // Para calcular se usa el promedio de tu última semana (más estable que un solo día).
  const refWeight = weeks.at(-1)?.avg_kg ?? latest?.weight_kg ?? null;
  const rec = profile && refWeight ? recommend(profile, refWeight, today) : null;
  const adjust = profile ? adjustment(profile.goal, weeks) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Peso y objetivo"
        subtitle="Cuánto comer según tu cuerpo, y cómo vas semana a semana."
        action={
          <Link
            href="/nutrition"
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-indigo-300 hover:bg-white/5"
          >
            <Icon name="chevronLeft" size={14} /> Macros
          </Link>
        }
      />

      <div className="space-y-4 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <aside className="space-y-4 lg:sticky lg:top-10">
          <WeightCard today={today} weights={weights} weeks={weeks} adjust={adjust} goal={goal} />
          <ProfileForm profile={profile} today={today} />
        </aside>
        <section className="min-w-0 space-y-4">
          {rec && profile && refWeight ? (
            <RecommendationCard rec={rec} profile={profile} weightKg={refWeight} current={goal} />
          ) : (
            <Card className="flex flex-col items-center gap-2 py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                <Icon name="target" size={24} />
              </span>
              <p className="text-base font-semibold text-white">Tu recomendación aparece aquí</p>
              <p className="max-w-xs text-xs text-slate-400">
                {!refWeight ? "Anota tu peso" : "Completa tu perfil"} para calcular tus calorías y macros de
                mantenimiento, volumen y definición.
              </p>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}

function BodySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {[56, 260, 220, 300].map((h, i) => (
        <Card key={i} className="animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}
