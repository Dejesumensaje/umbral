# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | Desarrollo | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones exactas se fijan en R-01 |
| R-01 | Base publicable | propuesta | Desarrollo (agente Fable) | [spec](specs/R-01-base-publicable.md) | — | Conectar repo a Netlify (requiere humano) |
| R-02 | Movimiento, colisión y controles | propuesta | Desarrollo (agente Fable) | [spec](specs/R-02-movimiento-colision-controles.md) | — | Falta tamaño de tile (Visual) |
| R-03 | Lectura visual y luz | propuesta | Visual + Desarrollo | [spec](specs/R-03-lectura-visual-luz.md) | — | Dispositivo móvil objetivo sin definir |
| R-04 | Interacción y progreso | sin spec | — | — | — | — |
| R-05 | Amenaza y palabra-pista | sin spec | — | — | — | — |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | — | — | — | — |
| R-07 | Contenido 3–4 | sin spec | — | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | — | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | — | — | — | — |

## Decisiones abiertas

Detalle en [harness §4](harness.md#4-decisiones).

| Decisión | Responsable | Antes de |
|---|---|---|
| Mínimos de viewport y escalado/crop seguro | Desarrollo + Visual | R-01 |
| Tamaño lógico de tile y vista exacta | Visual | R-02 |
| Dispositivo móvil objetivo y umbral de FPS | QA | R-02/R-03 |
| ¿La bitácora pausa el mundo? | Equipo | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? | Equipo | R-04 |
| Licencias de SFX y música | Visual | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | Equipo | R-07 |

## Bloqueos

- Ninguno. R-01 puede empezar.
