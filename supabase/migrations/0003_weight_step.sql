-- =====================================================================
-- 0003: salto de peso por ejercicio
--
-- Cada máquina o mancuerna sube de a cierto peso (polea de 5 en 5,
-- mancuernas de 2.5 en 2.5, discos de 1.25...). Las recomendaciones usan
-- este valor para sugerir pesos que de verdad existen en tu gimnasio.
--
-- Va en el CATÁLOGO (exercises), no en el día: la máquina es la misma
-- aunque hagas el ejercicio en D1 y en D5.
-- NULL = automático (2.5 kg, o 0.5 kg en cargas muy livianas).
--
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

alter table public.exercises
  add column if not exists weight_step numeric(5, 2) check (weight_step > 0 and weight_step <= 50);
