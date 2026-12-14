# 🏋️‍♂️ Overload

> *"La constancia es la base de todo progreso."*

**Overload** es una Progressive Web App para llevar en un solo lugar la **sobrecarga progresiva** en el gimnasio, el **control diario de macronutrientes** y un **calendario de constancia**. Es un proyecto personal y de portafolio: una app full‑stack real, modular y desplegada en la nube.

## ✨ Funcionalidades

| Módulo | Qué hace |
| --- | --- |
| 📆 **Selector global de fecha** | Navega entre "Hoy" y cualquier fecha pasada o futura para registrar o editar. |
| 🥗 **Nutrición y macros** | Barras de progreso hacia la meta diaria (kcal, proteína, carbohidratos), checklist de comidas por bloques con marcado por ingrediente o comida completa, alimentos extra y detalle de lo consumido. |
| ⚡ **Rutina y sobrecarga** | Split semanal (Push, Pull, Legs, Descanso, Torso, Piernas, Descanso), registro de carga y repeticiones por serie con el rango objetivo y aviso para subir peso al llegar al máximo de reps. Diseño mobile-first para usarlo con una mano en el gimnasio. |
| ⏱️ **Temporizador de descanso** | Al marcar una serie arranca un contador de 03:00 en la misma fila, con pausar, reiniciar y saltar, y un aviso sutil al terminar. |
| 👻 **Ghost Mode** | Cada ejercicio muestra lo que hiciste en la sesión anterior (*"Semana pasada: 20kg × 10, 10, 9"*) con una insignia si la superas (`🔥 +2.5kg`, `↑ +1 rep`), además de un resumen semanal de constancia. |
| 🗓️ **Calendario e historial** | Cuadrícula mensual con puntos de color para días con macros (ámbar) o entreno (índigo) y resumen al tocar un día. |

## 🧱 Stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **Tailwind CSS**
- **Supabase**: PostgreSQL, Auth y Row Level Security
- **GitHub** para versiones y **Vercel** para despliegue continuo

## 📁 Estructura

```
src/
├── app/          # Rutas (App Router): páginas, layouts y Server Actions
├── components/   # Componentes de UI agrupados por módulo
├── data/         # Plan por defecto (comidas, rutina, metas) usado como semilla
├── hooks/        # Hooks de React (temporizador de descanso)
├── lib/          # Lógica pura y clientes (Supabase, fechas, macros, progresión, Ghost Mode)
├── types/        # Tipos TypeScript del dominio y de la base de datos
└── proxy.ts      # Refresca la sesión y protege rutas
supabase/
└── migrations/   # Esquema SQL versionado
```

## 🚀 Puesta en marcha local

**Requisitos:** Node.js 20 o superior, npm y una cuenta en [Supabase](https://supabase.com).

```bash
git clone https://github.com/<tu-usuario>/overload.git
cd overload
npm install
cp .env.example .env.local   # y rellena las variables
npm run dev                   # http://localhost:3000
```

### Variables de entorno

| Variable | Dónde se obtiene |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API Keys (clave pública `sb_publishable_…`) |

> Este repositorio es público: nunca subas `.env.local`. La clave publicable es segura en el navegador **porque** todas las tablas tienen RLS. La clave secreta (`service_role`) no se usa en este proyecto.

### Base de datos

1. Crea un proyecto en Supabase.
2. Abre **SQL Editor**, pega `supabase/migrations/0001_initial_schema.sql` y ejecútalo.
3. Revisa en **Table Editor** que cada tabla muestre el candado de RLS activo.

## 🗺️ Roadmap

- [x] **Fase 1:** Prototipo HTML/JS con `localStorage`
- [ ] **Fase 2:** Repositorio en GitHub e inicialización de Next.js
- [ ] **Fase 3:** Despliegue inicial en Vercel (CI/CD)
- [ ] **Fase 4:** Esquema y conexión con Supabase
- [ ] **Fase 5:** Migración de módulos a componentes React (Macros, Rutina con temporizador y Ghost Mode, Calendario)
- [ ] **Fase 6:** Gráficas de progreso y PWA instalable

## 🤝 Convenciones

- Commits con [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`.
- Una rama por funcionalidad (`feat/macro-dashboard`) y Pull Request hacia `main`; Vercel crea un preview por cada PR.

## 📄 Licencia

MIT
