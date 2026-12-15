# Umbral — instrucciones para agentes

Survival horror 2D de píxel, cenital/¾, para navegador (móvil horizontal primero, teclado en escritorio). El título del juego es **Umbral** —ya no *Donde Mueren las Luces*; no uses el título antiguo en código, UI ni assets—; el edificio se llama igual. Idioma de trabajo y del juego: español.

**Stack:** TypeScript `strict` + Vite + PixiJS + Vitest, Netlify, GitHub ([ADR-001](docs/adr/ADR-001-stack-y-renderer.md)). **Agente constructor:** Claude Fable 5.2.

## Antes de tocar nada

1. Lee [docs/STATUS.md](docs/STATUS.md) para saber qué receipt está activa y [docs/PLAN.md](docs/PLAN.md) para saber qué carpetas son de quién. **No edites archivos que pertenecen a la otra persona.**
2. Lee el alcance escrito de tu tarea. **Sin alcance escrito no se implementa.**
   - **Modo ligero (R-02…R-08):** checklist de 5–10 líneas en la descripción de la PR ([harness §10](docs/harness.md#gates-de-aceptación)). Lee además los archivos que vas a tocar y la sección del GDD que cite el checklist; no hace falta releer toda la documentación.
   - **Modo completo (R-01, R-09):** spec en `docs/specs/` en estado «en curso».
3. Consulta la fuente de verdad según el tema:
   - Reglas de juego, controles, casos de uso CU-01…CU-09 → [docs/design/gdd.md](docs/design/gdd.md)
   - Historia, personajes, finales → [docs/design/narrative.md](docs/design/narrative.md)
   - Proceso, roles, arquitectura, gates → [docs/harness.md](docs/harness.md)
   - Decisiones técnicas → `docs/adr/`

El GDD manda sobre el juego; el harness, sobre el proceso. Si encuentras una contradicción o un dato que falta, **detente y pregúntalo en el PR; no inventes el valor** ni lo resuelvas en el código.

## Reglas de trabajo (SDD)

- **Una tarea por sesión y por rama.** Ramas de vida ≤ 1 día; máximo una rama `feat/` o `visual/` activa por persona (las `docs/` no cuentan).
- Implementa **sólo** lo que está en el checklist o la spec. Lo que falte o sobre se anota ahí para la siguiente PR, no se improvisa.
- Si el alcance cambia, se actualiza el checklist o la spec en la misma PR.
- **Modo ligero (R-02…R-08): la PR es el receipt.** Se fusiona con CI verde (`typecheck`, `test`, `build`) y 2–5 min de prueba humana de la otra persona en la preview, anotada en la PR. Al fusionar, la receipt que completa queda «cerrada» en STATUS con enlace a la PR.
- **Modo completo (R-01, R-09):** la receipt se cierra con evidencia en `docs/receipts/R-XX/receipt.md` (plantilla en `docs/receipts/_plantilla.md`) y los gates G0–G4 aplicables. Nunca se cierra por conversación.
- Quien implementa no aprueba su propio trabajo: la prueba humana (modo ligero) o el G3 (modo completo) los hace otra persona o una sesión que no escribió ese código.
- No añadas dependencias fuera de ADR-001 sin un ADR nuevo.
- Todo valor numérico de juego (velocidades, rangos, cargas, tiempos) va en `content/balance/`, nunca en el código. Los textos del juego, en `content/`.
- Actualiza `docs/STATUS.md` cuando una receipt cambia de estado.
- `main` siempre ejecutable. Ramas `feat/R-XX-slug`, `visual/R-XX-slug`, `qa/R-XX-slug`. Commits con el ID: `R-02: colisión por ejes separados`. Detalle en [CONTRIBUTING.md](CONTRIBUTING.md).

## Reglas de diseño que no se negocian

- Teclado y tacto emiten los mismos comandos de dominio. Prompts enlazados a IDs de acción, nunca «Pulsa [E]» en duro.
- Núcleo de juego en `src/Game/`: TypeScript puro, sin PixiJS ni DOM, testeado con Vitest. Render, input, audio y storage son adaptadores.
- Niveles, objetos, palabras e interacciones son **datos** en `content/`, no lógica específica.
- La oscuridad nunca oculta a Daniel, colisiones próximas, el interactuable seleccionado ni la salida.
- Parpadeo ≤ 2 s y desactivable (`Reducir parpadeo`). Ninguna información crítica depende sólo del audio o del color.
- Sin combate: el empuje gana distancia, no mata. Contacto con amenaza → reinicio en punto seguro, sin derrota encadenada.
- Todo asset entra en `assets/manifest.json` con autor, licencia y `placeholder` si es temporal.
- Guardado local mínimo (`localStorage`): último punto seguro, palabras y objetos. Sin nube.
- Fuera de alcance del MVP (GDD §8): multijugador, armas, crafteo, peso de inventario, procedural, gamepad, voces extensas, logros, monetización.

## Texto y UI del juego

Todo texto visible (notas, prompts, menús, bitácora, epílogos) pasa por la skill [`anti-slop-game`](.agents/skills/anti-slop-game/SKILL.md). Reglas de la historia: líneas breves, sin adjetivos de horror, Ana se oye antes de verse y es ambigua hasta el piso 4.

## Roles

| Rol | Propiedad | Subagente |
|---|---|---|
| Visual | `docs/design/visual-style.md`, `docs/design/floors/`, `assets/`, layouts y estados de UI | `.claude/agents/visual.md` |
| Desarrollo | `src/`, `content/` (esquemas), `tests/unit`, `tests/integration`, CI, Netlify, ADR | `.claude/agents/desarrollo.md` |
| Control/QA | `docs/qa/`, `docs/receipts/`, `tests/manual/`, gates | `.claude/agents/qa.md` |
| Gestión (transversal) | `docs/pm/` (informes de estado fechados); no edita archivos de los otros roles, propone el cambio | `.claude/agents/project-manager.md` |

El agente `project-manager` no es una tercera persona: lo consulta cualquiera de los dos para saber el estado, qué tarea tomar («¿con qué sigo?») y qué depende de qué. Lee el estado del remoto (`origin/main`, ramas y PR), no de la copia local.

## Comandos

_Se crean en R-01._ Previstos: `npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run typecheck`. Al existir, documentarlos aquí y en el README con la versión de Node de `.nvmrc`.
