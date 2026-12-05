# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer | propuesta | Desarrollo | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Confirmar qué significa «Fable 5.2» |
| R-01 | Base publicable | propuesta | Desarrollo | [spec](specs/R-01-base-publicable.md) | — | Bloqueada por ADR-001 |
| R-02 | Movimiento, colisión y controles | propuesta | Desarrollo | [spec](specs/R-02-movimiento-colision-controles.md) | — | Zona muerta del stick sin definir |
| R-03 | Lectura visual y luz | propuesta | Visual + Desarrollo | [spec](specs/R-03-lectura-visual-luz.md) | — | Dispositivo móvil objetivo sin definir |
| R-04 | Interacción y progreso | sin spec | — | — | — | — |
| R-05 | Amenaza y palabra-pista | sin spec | — | — | — | — |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | — | — | — | — |
| R-07 | Contenido 3–4 | sin spec | — | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | — | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | — | — | — | — |

## Decisiones abiertas

- Significado de «Fable 5.2» y renderer → ADR-001.
- Dispositivo móvil objetivo y umbral de FPS → QA, antes de R-02/R-03.
- `Continuar` con guardado local en el MVP → antes de R-06.

## Bloqueos

- Ninguno fuera de ADR-001.
