# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.
Asignación, ramas y orden de trabajo: [PLAN.md](PLAN.md). Cada persona actualiza sólo sus filas.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | Mario | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones exactas se fijan en R-01 |
| R-01 | Base publicable | propuesta | Mario | [spec](specs/R-01-base-publicable.md) | — | Conectar repo a Netlify (requiere humano) |
| R-02 | Movimiento, colisión y controles | propuesta | Mario | [spec](specs/R-02-movimiento-colision-controles.md) | — | Falta tamaño de tile (Visual) |
| R-03 | Lectura visual y luz | **en curso** (William: lenguaje visual, `visual-style.md` v0 y render en borrador; ver [PLAN §5.1](PLAN.md)) · `dispositivos.md` de Mario en la rama visual | William (+ Mario revisa y adopta el render) | [spec](specs/R-03-lectura-visual-luz.md) | ramas `visual/R-03-estilo-kit` y `feat/R-03-camara-luz` | G0 de la spec enmendada pendiente de Mario; modelos de dispositivo sin registrar |
| R-04 | Interacción y progreso | sin spec | Mario | — | — | — |
| R-05 | Amenaza y palabra-pista | sin spec | Mario | — | — | — |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | Mario | — | — | — |
| R-07 | Contenido 3–4 | sin spec | William | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | William | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | Mario | — | — | — |

## Decisiones abiertas

Detalle en [harness §4](harness.md#4-decisiones).

| Decisión | Responsable | Antes de |
|---|---|---|
| Mínimos de viewport y escalado/crop seguro | Mario + William | R-01 |
| Tamaño lógico de tile y vista exacta | William | R-02 |
| Dispositivo móvil objetivo y umbral de FPS (`docs/qa/dispositivos.md`: faltan modelos y P-01…P-04) | Mario | R-02/R-03 |
| ¿La bitácora pausa el mundo? | William + Mario | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? | William + Mario | R-04 |
| Licencias de SFX y música | William | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | Mario | R-07 |

## Bloqueos

- Ninguno. R-01 puede empezar.
