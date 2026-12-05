# Umbral — instrucciones para agentes

Survival horror 2D de píxel, cenital/¾, para navegador (móvil horizontal primero, teclado en escritorio). El título del juego es **Umbral** —ya no *Donde Mueren las Luces*—; el edificio se llama igual. Idioma de trabajo y del juego: español.

## Antes de tocar nada

1. Lee [docs/STATUS.md](docs/STATUS.md) para saber qué receipt está activa.
2. Lee la spec de esa receipt en `docs/specs/`. **Sin spec en estado «en curso» no se implementa.**
3. Consulta la fuente de verdad según el tema:
   - Reglas de juego, controles, casos de uso CU-01…CU-09 → [docs/design/gdd.md](docs/design/gdd.md)
   - Historia, personajes, finales → [docs/design/narrative.md](docs/design/narrative.md)
   - Proceso, roles, arquitectura, gates → [docs/harness.md](docs/harness.md)
   - Decisiones técnicas → `docs/adr/`

Si encuentras una contradicción entre documentos, no la resuelvas en el código: señálala y propón el cambio en el documento canónico.

## Reglas de trabajo (SDD)

- Implementa **sólo** lo que está en el alcance de la spec. Lo que falte o sobre se anota en la spec, no se improvisa.
- Si el alcance cambia, se actualiza la spec en la misma PR.
- Una receipt se cierra con evidencia en `docs/receipts/R-XX/receipt.md` (plantilla en `docs/receipts/_plantilla.md`) y los gates G0–G4 aplicables. Nunca se cierra por conversación.
- Quien implementa no aprueba su propio receipt. QA (otra persona u otro agente) verifica.
- Actualiza `docs/STATUS.md` cuando una receipt cambia de estado.
- `main` siempre ejecutable. Ramas `feat/R-XX-slug`, `visual/R-XX-slug`, `qa/R-XX-slug`. Commits con el ID: `R-02: colisión por ejes separados`. Detalle en [CONTRIBUTING.md](CONTRIBUTING.md).

## Reglas de diseño que no se negocian

- Teclado y tacto emiten los mismos comandos de dominio. Prompts enlazados a IDs de acción, nunca «Pulsa [E]» en duro.
- Núcleo de juego puro (sin DOM/canvas) y testeable; render, input, audio y storage son adaptadores.
- Niveles, objetos, palabras e interacciones son **datos** en `content/`, no lógica específica.
- La oscuridad nunca oculta a Daniel, colisiones próximas, el interactuable seleccionado ni la salida.
- Parpadeo ≤ 2 s y desactivable (`Reducir parpadeo`). Ninguna información crítica depende sólo del audio o del color.
- Sin combate: el empuje gana distancia, no mata. Contacto con amenaza → reinicio en punto seguro, sin derrota encadenada.
- Todo asset entra en `assets/manifest.json` con autor, licencia y `placeholder` si es temporal.
- Fuera de alcance del MVP (GDD §8): multijugador, armas, crafteo, peso de inventario, procedural, gamepad, voces extensas, logros, monetización.

## Texto y UI del juego

Todo texto visible (notas, prompts, menús, bitácora, epílogos) pasa por la skill [`anti-slop-game`](.agents/skills/anti-slop-game/SKILL.md). Reglas de la historia: líneas breves, sin adjetivos de horror, Ana se oye antes de verse y es ambigua hasta el piso 4.

## Roles

| Rol | Propiedad | Subagente |
|---|---|---|
| Visual | `docs/design/visual-style.md`, `docs/design/floors/`, `assets/`, layouts y estados de UI | `.claude/agents/visual.md` |
| Desarrollo | `src/`, `content/` (esquemas), `tests/unit`, `tests/integration`, CI, Netlify, ADR | `.claude/agents/desarrollo.md` |
| Control/QA | `docs/qa/`, `docs/receipts/`, `tests/manual/`, gates | `.claude/agents/qa.md` |

## Comandos

_Pendientes de R-01 / ADR-001._ Cuando existan, documentarlos aquí y en el README: instalar, desarrollo, build, test, validar contenido.
