# Contribuir a Umbral

Trabajamos con Spec-Driven Development: **spec → implementación → receipt**. El proceso completo está en [docs/harness.md](docs/harness.md).

## Flujo de una receipt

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
| `feat/R-XX-slug` | Una receipt o un cambio inseparable. Vida ideal < 2 días. |
| `visual/R-XX-slug` | Entregables de Visual que no tocan el núcleo; se integran antes que la rama que los consume. |
| `qa/R-XX-slug` | Matrices, guiones manuales y receipts. |
| `docs/slug` | Cambios de documentación del harness, GDD o historia. |

## Commits y PR

- Mensaje con el ID: `R-02: colisión por ejes separados`.
- PR pequeña: enlaza spec, lista evidencia, contiene sólo el alcance de la receipt.
- Merge con squash, preservando `R-XX` en el título.
- Un único dueño por archivo de contrato durante una receipt. Niveles y assets se añaden como archivos nuevos, no editando un monolito.
- Máximo dos receipts activas por persona; un agente trabaja una receipt por sesión.
- Dependencias nuevas sólo con un ADR (ver ADR-001).
- Valores numéricos de juego en `content/balance/`, no en el código.

## Assets

Todo asset nuevo va en `assets/manifest.json` con `author`, `license`, `source` y `placeholder: true` si es temporal. Sin licencia clara, no entra.

## Texto del juego

Todo texto visible pasa por la skill [`anti-slop-game`](.agents/skills/anti-slop-game/SKILL.md) antes de la PR.
