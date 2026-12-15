/**
 * Plan por defecto de Overload (tomado del prototipo HTML).
 *
 * NO es la fuente de verdad en producción: es la plantilla que lib/seed.ts
 * copia a tu cuenta la primera vez que entras. Después, tu plan vive en
 * Supabase y lo puedes cambiar sin tocar el código.
 */

export interface PlanMealItem {
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
}

export interface PlanMeal {
  name: string;
  items: PlanMealItem[];
}

export interface PlanExercise {
  name: string;
  sets: number;
  min_reps: number;
  max_reps: number;
}

export interface PlanRoutineDay {
  /** 1 = lunes ... 7 = domingo */
  day_number: number;
  name: string;
  is_rest: boolean;
  exercises: PlanExercise[];
}

export const DEFAULT_GOAL = {
  kcal: 1919.5,
  protein_g: 137.9,
  carbs_g: 254.5,
} as const;

export const DEFAULT_MEALS: PlanMeal[] = [
  {
    name: "Desayuno",
    items: [
      { name: "Leche 200ml", kcal: 87, protein_g: 6, carbs_g: 9.4 },
      { name: "4 Huevos", kcal: 296, protein_g: 25.6, carbs_g: 1.6 },
      { name: "150g Avena", kcal: 562, protein_g: 21, carbs_g: 77 },
    ],
  },
  {
    name: "Post Entreno",
    items: [
      { name: "25g Nestum", kcal: 99, protein_g: 2.5, carbs_g: 20 },
      { name: "25g Cereal", kcal: 95.75, protein_g: 1.8, carbs_g: 21.25 },
      { name: "Plátano", kcal: 105, protein_g: 1.3, carbs_g: 27 },
    ],
  },
  {
    name: "Almuerzo",
    items: [
      { name: "Pollo 200g (crudo)", kcal: 220, protein_g: 46, carbs_g: 0 },
      { name: "Arroz 200g (cocido)", kcal: 260, protein_g: 5.4, carbs_g: 57 },
    ],
  },
  {
    name: "Cena",
    items: [
      { name: "Prote Scoop", kcal: 120, protein_g: 24, carbs_g: 2 },
      { name: "25g Nestum", kcal: 99, protein_g: 2.5, carbs_g: 20 },
      { name: "25g Cereal", kcal: 95.75, protein_g: 1.8, carbs_g: 21.25 },
    ],
  },
];

/** Rutina exacta del prototipo, incluido "Agarre Ancho" como ejercicio propio en D2. */
export const DEFAULT_ROUTINE: PlanRoutineDay[] = [
  {
    day_number: 1,
    name: "PUSH",
    is_rest: false,
    exercises: [
      { name: "Press Inclinado con Mancuernas", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Peck Deck", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Press Militar Sentado con Mancuernas", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Elevaciones Laterales en Polea", sets: 3, min_reps: 10, max_reps: 14 },
      { name: "Crunch en Polea Alta", sets: 2, min_reps: 12, max_reps: 15 },
      { name: "Press Francés en Polea", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Extensión de Tríceps con Polea", sets: 2, min_reps: 10, max_reps: 15 },
    ],
  },
  {
    day_number: 2,
    name: "PULL",
    is_rest: false,
    exercises: [
      { name: "Remo en Barra T", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Pull Over", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Jalón al Pecho Agarre Ancho", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Agarre Ancho", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Curl en Banco Inclinado con Mancuernas", sets: 3, min_reps: 10, max_reps: 15 },
      { name: "Curl Predicador", sets: 2, min_reps: 10, max_reps: 14 },
    ],
  },
  {
    day_number: 3,
    name: "LEGS",
    is_rest: false,
    exercises: [
      { name: "Prensa", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Extensiones de Cuádriceps", sets: 2, min_reps: 8, max_reps: 12 },
      { name: "Hip Thrust", sets: 2, min_reps: 8, max_reps: 12 },
      { name: "Curl Femoral Tumbado", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Hiperextensión Lumbar", sets: 3, min_reps: 12, max_reps: 15 },
      { name: "Aductor en Máquina", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Abductor en Máquina", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Elevaciones de Talones de Pie", sets: 3, min_reps: 10, max_reps: 14 },
    ],
  },
  { day_number: 4, name: "DESCANSO", is_rest: true, exercises: [] },
  {
    day_number: 5,
    name: "TORSO",
    is_rest: false,
    exercises: [
      { name: "Press Inclinado con Mancuernas", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Peck Deck", sets: 2, min_reps: 10, max_reps: 15 },
      { name: "Remo T", sets: 2, min_reps: 8, max_reps: 12 },
      { name: "Jalón al Pecho", sets: 2, min_reps: 6, max_reps: 10 },
      { name: "Elevaciones Laterales con Mancuernas", sets: 3, min_reps: 10, max_reps: 15 },
      { name: "Crunch en Polea Alta", sets: 2, min_reps: 12, max_reps: 15 },
      { name: "Press Francés con Polea", sets: 3, min_reps: 10, max_reps: 15 },
      { name: "Curl en Banco Inclinado con Mancuernas", sets: 3, min_reps: 10, max_reps: 15 },
    ],
  },
  {
    day_number: 6,
    name: "PIERNAS",
    is_rest: false,
    exercises: [
      { name: "Prensa", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Extensiones de Cuádriceps", sets: 2, min_reps: 8, max_reps: 12 },
      { name: "Hip Thrust", sets: 2, min_reps: 8, max_reps: 12 },
      { name: "Curl Femoral Tumbado", sets: 3, min_reps: 8, max_reps: 12 },
      { name: "Hiperextensión Lumbar", sets: 3, min_reps: 12, max_reps: 15 },
      { name: "Aductor en Máquina", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Abductor en Máquina", sets: 2, min_reps: 10, max_reps: 14 },
      { name: "Elevaciones de Talones de Pie", sets: 3, min_reps: 10, max_reps: 14 },
    ],
  },
  { day_number: 7, name: "DESCANSO", is_rest: true, exercises: [] },
];
