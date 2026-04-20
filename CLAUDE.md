# Proyecto: Polla Mundialista 29 (polla-2026)

## Core Architecture
- Tech Stack: Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons.
- Database: NO BACKEND. Todo el estado reside en un gran objeto JSON gestionado globalmente (Zustand) y persistido en `localStorage`.
- Data Sync: Import/Export del JSON vía botones en la UI para que el Admin consolide datos.
- Target: 100 usuarios, offline-first.

## Scoring Engine (Match Rules)
- **Tendencia (Acierto Ganador/Empate):** +2 puntos.
- **Diferencia de Goles Exacta** (habiendo acertado tendencia): +2 puntos.
- **Marcador Exacto:** +5 puntos totales (reemplaza los anteriores; NO se suman).

### Lógica de cálculo por partido
```
prediccion: { score_a, score_b }
real: { score_a, score_b }

if (prediccion === real)            -> 5
elif (mismaTendencia && mismaDif)   -> 4   (2 + 2)
elif (mismaTendencia)               -> 2
else                                -> 0
```
Tendencia: signo de (score_a - score_b) -> Local gana (+), Empate (0), Visitante gana (-).

## Group Stage Rules (The 4th Match Lock)
- Predecir 1° y 2° puesto de cada grupo.
- **Acierto orden exacto:** +15 puntos.
- **Acierto orden invertido** (los dos equipos correctos pero invertidos): +7 puntos.
- **Lock:** Un grupo se bloquea (`is_locked: true`) cuando su `match_count` llega a 4.
  - Una vez bloqueado, ningún usuario puede modificar la predicción de ese grupo.

## Roles
- **User:** Carga predicciones de partidos y de grupos (mientras no estén bloqueados).
- **Admin (PIN: 2929):** Cambia marcadores 'live'. Altera el `live_score` de los partidos y los marca como `live` o `finished`.

## Data Schema (LocalStorage Root JSON)
```ts
interface AppState {
  users: User[];
  matches: Match[];
  groups: Group[];
  currentUserId: string | null;
}

interface User {
  id: string;
  name: string;
  matchPredictions: Record<string /* matchId */, { score_a: number; score_b: number }>;
  groupPredictions: Record<string /* groupId */, { first: string; second: string }>;
}

interface Match {
  id: string;
  groupId: string;
  home: string;
  away: string;
  status: 'pending' | 'live' | 'finished';
  live_score_a: number | null;
  live_score_b: number | null;
  final_score_a: number | null;
  final_score_b: number | null;
  kickoff?: string;
}

interface Group {
  id: string;          // 'A', 'B', ...
  teams: string[];     // 4 equipos
  match_count: number; // partidos jugados/finalizados
  is_locked: boolean;
}
```

## Leaderboard Engine (useLeaderboard)
- Hook que recorre `users` y para cada uno:
  - Suma los puntos de partidos `finished` (using final_score).
  - Proyecta los puntos de partidos `live` (using live_score) — marcados como "proyectados".
  - Suma los puntos de grupos solo cuando `is_locked === true`.
- Devuelve el ranking ordenado por total descendente.

## Views (UI/UX)
1. **Main Dashboard** — Tabla de posiciones (live + final + proyectado).
2. **Predictions Tab** — Formulario por partido para el usuario activo.
3. **Groups Tab** — Selector de 1° y 2° por grupo con candado visual cuando bloqueado.
4. **Admin Modal (PIN 2929)** — Lista de partidos: cambiar a live, modificar score, finalizar.
5. **Data Sync Modal** — Botones "Descargar JSON" y "Cargar JSON".

## Diseño
- Dark mode por defecto, paleta neón (cyan/magenta/lime sobre slate-950).
- Tailwind utility-first, componentes funcionales con hooks.
