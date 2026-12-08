# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.
Asignación, ramas y orden de trabajo: [PLAN.md](PLAN.md). Cada persona actualiza sólo sus filas.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | Mario | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones exactas se fijan en R-01 |
| R-01 | Base publicable | **en curso** (G0 de William, 2026-12-05, [PR #4](https://github.com/Dejesumensaje/umbral/pull/4)) | Mario | [spec](specs/R-01-base-publicable.md) | [PR #7](https://github.com/Dejesumensaje/umbral/pull/7), [preview](https://deploy-preview-7--umbral-videogame.netlify.app/?debug) | Capturas en S23 e iPhone 14 con la preview; log de Node de Netlify (William); `manifest.webmanifest` servido como `octet-stream`; VS-01 pendiente |
| R-02 | Movimiento, colisión y controles | **en curso** (G0 de William, 2026-12-05, [PR #4](https://github.com/Dejesumensaje/umbral/pull/4)); empieza al cerrar R-01 | Mario | [spec](specs/R-02-movimiento-colision-controles.md) | — | Hitbox (VS-12) espera a VS-01; versiones de dispositivo por capturar |
| R-03 | Lectura visual y luz | **en curso; G0 de la enmienda pasa con condiciones** (Mario, 2026-12-05, [PR #3](https://github.com/Dejesumensaje/umbral/pull/3), [resolución](qa/g0-R-03-enmienda.md#resolución-de-mario-2026-12-05)). Una sola receipt, como excepción anotada. La spec queda completa en curso cuando William aplique las condiciones y Mario revise el diff | William (+ Mario revisa y adopta el render) | [spec](specs/R-03-lectura-visual-luz.md) | ramas `visual/R-03-estilo-kit` y `feat/R-03-camara-luz` | Condiciones para William en la spec: **B-1** sacar vídeo y animación procedural a «Fuera de alcance» (spike tras H2) y dar AC a cada punto de alcance; **B-3** anotar en «Dependencias» que nada de ADR-002 entra hasta que esté aceptado; **B-4** reescribir AC-06 (55 fps, escena con partículas y niebla, calidad por defecto, retirada); **B-5** citar el contrato de `display.json` en vez de `tileSize`/`internalWidth` y nombrar el dueño de `atmosphere.json` (VS-01 sigue abierta); **B-6** el render se apoya en `feat/R-01-base` y el puente no implementa alcance de R-02; **B-7** salida en el objetivo, AC-01 y el kit; **B-8** regla de G3 en la cabecera. Versiones de dispositivo por capturar |
| R-04 | Interacción, progreso y deducción | sin spec | Mario | — | — | Alcance ampliado por la v1.1 (V11-D3, V11-D4): lámpara del piso 1, inspección, componente único de deducción y su contrato, deducción completa del piso 1. Espera el contenido de la deducción (P1-20, P1-21, William) |
| R-05 | Amenaza y pareidolia | sin spec | Mario | — | — | Vigía real en recepción (V11-D1) y sombras falsas sin derrota; AC de legibilidad (V11-D5, harness §11). Abiertas: P1-22 y P1-23 |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | Mario | — | — | Objeto del piso 2 pendiente de diseño (V11-D3). La deducción del piso 2 no empieza hasta que la del piso 1 funcione en la preview (V11-D4) |
| R-07 | Contenido 3–4 | sin spec | William | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | William | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | Mario | — | — | — |

## Decisiones abiertas

Detalle en [harness §4](harness.md#4-decisiones).

| Decisión | Responsable | Antes de |
|---|---|---|
| Mínimos de viewport: se miden dentro de R-01 (AC-11), por dimensión (D-04, cerrada). Escalado: regla de `visual-style.md` §2; la base lógica depende de VS-01 | Mario + William | cierre de R-01 |
| **VS-01, pendiente:** resolución lógica y tile. A (propuesta de Mario): 320 × 180 y tile 16. B: 640 × 360 y tile 32 (VS-16, [validada por cálculo](qa/validacion-escala-32px.md)). En los dos casos el mundo se dibuja a resolución lógica en una textura y se escala sin suavizado. No se avanza nada que dependa del ancho lógico hasta decidir | Mario + William | R-01 (bloquea AC-03, AC-08, AC-10 en pantalla ancha) y VS-12 |
| ¿La bitácora pausa el mundo? | William + Mario | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? | William + Mario | R-04 |
| Licencias de SFX y música | William | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | Mario | R-07 |
| Componente de deducción: cuándo se valida, hueco vacío, fichas tras un fallo, retirar una ficha, palabras repetidas o que no encajan (GDD §4.6) | William + Mario | R-04 |
| Pistas, frase y palabras de la deducción del piso 1 (P1-20, P1-21) | William | R-04 |
| ¿La escalera del piso 1 exige la lámpara? (P1-19) | William + Mario | R-04 |
| ¿La lámpara encendida cambia lo que ve el Vigía? (P1-23; narrativa frente a GDD §4.3) | William + Mario | R-05 |
| Sombras falsas del piso 1: dónde y con qué objetos (P1-22) | William | R-05 |
| Objeto del piso 2 (V11-D3) | William + Mario | R-06 |
| Cómo se recupera `LA PUERTA` y qué retroalimentación da el tablero final («Cerca» no puede darse al ordenar) | William + Mario | R-08 |

## Bloqueos

- Ninguno. R-01 puede empezar.
