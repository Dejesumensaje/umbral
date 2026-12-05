# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.
Asignación, ramas y orden de trabajo: [PLAN.md](PLAN.md). Cada persona actualiza sólo sus filas.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | William | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones exactas se fijan en R-01 |
| R-01 | Base publicable | propuesta | William | [spec](specs/R-01-base-publicable.md) | — | Conectar repo a Netlify (requiere humano) |
| R-02 | Movimiento, colisión y controles | propuesta | William | [spec](specs/R-02-movimiento-colision-controles.md) | — | Falta tamaño de tile (Visual) |
| R-03 | Lectura visual y luz | **en curso** (`visual-style.md` v0.2 reasignado a William; Mario: M0.3, G0 de R-01 y R-02, y layouts) · render de William sin empezar | William (`visual-style.md` y render) + Mario (layouts, QA) | [spec](specs/R-03-lectura-visual-luz.md) | rama `visual/R-03-estilo-kit` | G0 pendiente; dispositivo móvil objetivo sin definir |
| R-04 | Interacción y progreso | sin spec | William | — | — | — |
| R-05 | Amenaza y palabra-pista | sin spec | William | — | — | — |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | William | — | — | — |
| R-07 | Contenido 3–4 | sin spec | Mario | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | Mario | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | William | — | — | — |

## Decisiones abiertas

Detalle en [harness §4](harness.md#4-decisiones).

| Decisión | Responsable | Antes de |
|---|---|---|
| Mínimos de viewport y escalado/crop seguro | William + Mario | R-01 |
| Tamaño lógico de tile y vista exacta | Mario | R-02 |
| Dispositivo móvil objetivo y umbral de FPS | Mario | R-02/R-03 |
| ¿La bitácora pausa el mundo? | Mario + William | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? | Mario + William | R-04 |
| Licencias de SFX y música | Mario | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | William | R-07 |

## Bloqueos

- Ninguno. R-01 puede empezar.
