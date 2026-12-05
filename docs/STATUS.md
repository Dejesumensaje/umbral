# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.
Asignación, ramas y orden de trabajo: [PLAN.md](PLAN.md). Cada persona actualiza sólo sus filas.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | Mario | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones exactas se fijan en R-01 |
| R-01 | Base publicable | propuesta, revisada para G0 de William ([lista de cambios](qa/g0-R-01-R-02.md)) | Mario | [spec](specs/R-01-base-publicable.md) | rama `docs/g0-r01-r02-decisiones` | G0 de William pendiente; modelos de dispositivo sin registrar (P-04); conectar repo a Netlify (requiere humano) |
| R-02 | Movimiento, colisión y controles | propuesta, revisada para G0 de William ([lista de cambios](qa/g0-R-01-R-02.md)) | Mario | [spec](specs/R-02-movimiento-colision-controles.md) | rama `docs/g0-r01-r02-decisiones` | G0 de William pendiente; hitbox (VS-12) y radio del stick 56/60 por alinear con Visual; P-04 |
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
| Mínimos de viewport: se miden dentro de R-01 (AC-11). Escalado: regla de `visual-style.md` §2, base 640 × 360 acordada | Mario + William | cierre de R-01 |
| Tamaño lógico de tile y vista exacta: 32 px y 640 × 360 (VS-16 resuelta; [validada por cálculo](qa/validacion-escala-32px.md), medición de 55 fps en R-03). Abierto: ancho 640–800 y límite de búfer (VS-01) | William · Mario valida | R-03 |
| Dispositivo móvil objetivo y umbral de FPS (`docs/qa/dispositivos.md`: faltan modelos, P-04; abiertas P-01 y P-03; P-02 cerrada) | Mario | R-02/R-03 |
| ¿La bitácora pausa el mundo? | William + Mario | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? | William + Mario | R-04 |
| Licencias de SFX y música | William | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | Mario | R-07 |

## Bloqueos

- Ninguno. R-01 puede empezar.
