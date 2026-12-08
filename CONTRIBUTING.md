# Contribuir a Umbral

Trabajamos con Spec-Driven Development: **spec → implementación → receipt**. El proceso completo está en [docs/harness.md](docs/harness.md).

## Flujo de una receipt

Durante R-02…R-08 rige el **modo ligero**; R-01 y R-09 usan el **modo completo**. Detalle en [harness §10](docs/harness.md#gates-de-aceptación).

### Modo ligero (R-02…R-08): la PR es el receipt

1. Crea la rama (vida ≤ 1 día) y abre la PR pronto. Rellena el checklist de 5–10 líneas de la [plantilla de PR](.github/pull_request_template.md): qué entra, qué queda fuera, qué CU o sección del GDD cubre y cómo se prueba.
2. Implementa sólo ese alcance. Si cambia, actualiza el checklist.
3. CI verde (`typecheck`, `test`, `build`).
4. La otra persona prueba la preview 2–5 min y deja una línea en la PR: quién, dispositivo y navegador, y qué vio.
5. Merge a `main`. Si la PR completa el resultado verificable de la receipt (harness §11), márcala «cerrada» en [docs/STATUS.md](docs/STATUS.md) con enlace a la PR.

### Modo completo (R-01, R-09)

1. Copia [docs/specs/_plantilla.md](docs/specs/_plantilla.md) a `docs/specs/R-XX-slug.md`. Debe pasar **G0** (revisión de QA) antes de pasar a «en curso».
2. Crea la rama y añade la fila en [docs/STATUS.md](docs/STATUS.md).
3. Implementa sólo el alcance. Si cambia, actualiza la spec en la misma PR.
4. Copia [docs/receipts/_plantilla.md](docs/receipts/_plantilla.md) a `docs/receipts/R-XX/receipt.md` y adjunta evidencia (capturas/vídeos en esa carpeta).
5. Abre la PR. Otra persona o agente verifica y marca el receipt (G3).
6. Merge a `main` cuando aplican G1–G4. Actualiza `STATUS.md`.

## Ramas

| Rama | Uso |
|---|---|
| `main` | Siempre ejecutable y desplegable. Protegida por build, tests y revisión. |
| `feat/R-XX-slug` | Una tarea de una receipt o un cambio inseparable. Vida ≤ 1 día. |
| `visual/R-XX-slug` | Entregables de Visual que no tocan el núcleo; se integran antes que la rama que los consume. |
| `qa/R-XX-slug` | Matrices, guiones manuales y receipts. |
| `docs/slug` | Cambios de documentación del harness, GDD o historia. |

## Commits y PR

- Mensaje con el ID: `R-02: colisión por ejes separados`.
- PR pequeña: lleva el checklist (modo ligero) o enlaza la spec (modo completo), lista evidencia y contiene sólo ese alcance.
- Merge con squash, preservando `R-XX` en el título.
- Un único dueño por archivo de contrato durante una receipt. Niveles y assets se añaden como archivos nuevos, no editando un monolito.
- Máximo una rama `feat/` o `visual/` activa por persona (las `docs/` no cuentan); un agente trabaja una tarea por sesión.
- Dependencias nuevas sólo con un ADR (ver ADR-001).
- Valores numéricos de juego en `content/balance/`, no en el código.

## Assets

Todo asset nuevo va en `assets/manifest.json` con `author`, `license`, `source` y `placeholder: true` si es temporal. Sin licencia clara, no entra.

## Texto del juego

Todo texto visible pasa por la skill [`anti-slop-game`](.agents/skills/anti-slop-game/SKILL.md) antes de la PR.
