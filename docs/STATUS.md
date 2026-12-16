# Estado de Umbral

Índice de receipts. No sustituye a los receipts: cada fila enlaza su spec, PR, preview y evidencia.
Asignación, ramas y orden de trabajo: [PLAN.md](PLAN.md). Cada persona actualiza sólo sus filas.

| ID | Título | Estado | Owner | Spec | PR / Preview | Próximo riesgo |
|---|---|---|---|---|---|---|
| ADR-001 | Stack y renderer (TS + Vite + PixiJS + Vitest) | aceptada | Mario | [ADR-001](adr/ADR-001-stack-y-renderer.md) | — | Versiones fijadas en R-01 ([PR #7](https://github.com/Dejesumensaje/umbral/pull/7)), leídas del lockfile. Las de `sharp` y `playwright` que trae el render (PR #9) aún no están en la tabla |
| ADR-002 | Herramientas y servicio de generación | aceptada ([PR #8](https://github.com/Dejesumensaje/umbral/pull/8), 2026-12-05); enmienda del 2026-12-15 aceptada ([PR #16](https://github.com/Dejesumensaje/umbral/pull/16), William, 2026-12-16) | Mario | [ADR-002](adr/ADR-002-herramientas-y-generacion.md) | — | La enmienda absorbe ADR-003 y admite `sharp` en tests y en `assets/source/tools/`. Las versiones de `sharp` y `playwright` llegan a ADR-001 con la PR #9 |
| R-01 | Base publicable | **en curso, falta el G3** (modo completo, harness §10). Código en `main` con la [PR #7](https://github.com/Dejesumensaje/umbral/pull/7) (2026-12-05); [receipt](receipts/R-01/receipt.md) escrito por Mario, sin verificar | Mario | [spec](specs/R-01-base-publicable.md) | [PR #7](https://github.com/Dejesumensaje/umbral/pull/7), [preview](https://deploy-preview-7--umbral-videogame.netlify.app/?debug) | G3 de William: rellenar «Estado QA», «Verificado por» y los gates del receipt. Capturas en S23 e iPhone 14 con la preview; log de Node de Netlify (William); `manifest.webmanifest` servido como `application/octet-stream` (comprobado en producción el 2026-12-15): la cabecera `Content-Type: application/manifest+json` en `netlify.toml` entra en la primera PR de R-02, porque PLAN v3 no deja abrir otra rama `feat/` antes; casos de pantalla ancha de AC-03, AC-08 y AC-10 según VS-01 |
| R-02 | Movimiento, colisión y controles | **en curso, modo ligero** (harness §10, transición del 2026-12-08). La [spec](specs/R-02-movimiento-colision-controles.md) con G0 sirve de alcance; cada PR lleva el checklist de los AC que cubre. La rama `feat/R-02-movimiento` se abre cuando #5 y #9 estén en `main` o cerradas (PLAN v3, transición) | Mario | [spec](specs/R-02-movimiento-colision-controles.md) | — | Hitbox de Daniel (VS-12): falta el valor de William para tile 32 (visual-style proponía 20 × 12). `room.schema.json` (D1.1) aún no está en `main`. Al adoptar #9, `simulation.json` usa los nombres de la spec: `fixedStepSeconds` y `maxFrameDtSeconds` (no `stepHz`/`maxFrameS`). Versiones de dispositivo por capturar |
| R-03 | Lectura visual y luz | **en curso; G0 de la enmienda pasa con condiciones** (Mario, 2026-12-05, [PR #3](https://github.com/Dejesumensaje/umbral/pull/3), [resolución](qa/g0-R-03-enmienda.md#resolución-de-mario-2026-12-05)). Una sola receipt, como excepción anotada. La spec queda completa en curso cuando William aplique las condiciones y Mario revise el diff | William (+ Mario revisa y adopta el render) | [spec](specs/R-03-lectura-visual-luz.md) | ramas `visual/R-03-estilo-kit` y `feat/R-03-camara-luz` | Condiciones para William en la spec: **B-1** sacar vídeo y animación procedural a «Fuera de alcance» (spike tras H2) y dar AC a cada punto de alcance; **B-3** anotar en «Dependencias» que nada de ADR-002 entra hasta que esté aceptado; **B-4** reescribir AC-06 (55 fps, escena con partículas y niebla, calidad por defecto, retirada); **B-5** citar el contrato de `display.json` en vez de `tileSize`/`internalWidth` y nombrar el dueño de `atmosphere.json` (VS-01 sigue abierta); **B-6** el render se apoya en `feat/R-01-base` y el puente no implementa alcance de R-02; **B-7** salida en el objetivo, AC-01 y el kit; **B-8** regla de G3 en la cabecera. Versiones de dispositivo por capturar |
| R-04 | Interacción, progreso y deducción | sin spec | Mario | — | — | Alcance ampliado por la v1.1 (V11-D3, V11-D4): lámpara del piso 1, inspección, componente único de deducción y su contrato, deducción completa del piso 1. Espera el contenido de la deducción (P1-20, P1-21), que William asumió el 2026-12-15 en la [PR #13](https://github.com/Dejesumensaje/umbral/pull/13) |
| R-05 | Amenaza y pareidolia | sin spec | Mario | — | — | Vigía real en recepción (V11-D1) y sombras falsas sin derrota; AC de legibilidad de las sombras falsas (V11-D5, V11-D11, harness §11); la distinción con la Sombra real se prueba en R-06. Espera P1-22 (sombras falsas del piso 1), que William asumió el 2026-12-15 en la [PR #13](https://github.com/Dejesumensaje/umbral/pull/13) |
| R-06 | Conexión de pisos y contenido 1–2 | sin spec | Mario | — | — | Objeto del piso 2 pendiente de diseño (V11-D3). La deducción del piso 2 no empieza hasta que la del piso 1 funcione en la preview (V11-D4) |
| R-07 | Contenido 3–4 | sin spec | William | — | — | — |
| R-08 | Piso 5 y resolución | sin spec | William | — | — | — |
| R-09 | Pase de lanzamiento | sin spec | Mario | — | — | — |

## Decisiones abiertas

Detalle en [harness §4](harness.md#4-decisiones).

| Decisión | Responsable | Antes de |
|---|---|---|
| Mínimos de viewport: se miden dentro de R-01 (AC-11), por dimensión (D-04, cerrada). Escalado: regla de `visual-style.md` §2; la base lógica depende de VS-01 | Mario + William | cierre de R-01 |
| **VS-01, pendiente (propuesta de Mario, 2026-12-15):** sólo queda el **ancho lógico variable, 640–800 px**. La base 640 × 360 y el tile 32 están cerrados por VS-16 ([validada por cálculo](qa/validacion-escala-32px.md)); R-01 y el render de la PR #9 ya los usan, y la alternativa 320 × 180 con tile 16 se retira. Falta decidir si se acepta el ancho variable (más sala a los lados en 20:9) o se fija 640, teniendo en cuenta que 800 a ×3 supera los 2,1 MP de búfer. El render de #9 sigue en 640 fijo | Mario + William | R-01 (casos de pantalla ancha de AC-03, AC-08 y AC-10) |
| ¿La bitácora pausa el mundo? **Propuesta de Mario en [#17](https://github.com/Dejesumensaje/umbral/pull/17) (R4-D1):** sí, pausa | William + Mario | R-04 |
| ¿La defensa ocupa inventario? ¿Nunca más de 4 objetos? **Propuesta de Mario en [#17](https://github.com/Dejesumensaje/umbral/pull/17) (R4-D2):** no ocupa; como mucho cuatro objetos | William + Mario | R-04 |
| Licencias de SFX y música | William | R-05 |
| ¿El fuego del piso 4 atrae a la Sombra? | Mario | R-07 |
| Componente de deducción: cuándo se valida, hueco vacío, fichas tras un fallo, retirar una ficha, palabras repetidas o que no encajan (GDD §4.6). **Propuesta de Mario en [#17](https://github.com/Dejesumensaje/umbral/pull/17) (R4-D3)** | William + Mario | R-04 |
| Pistas, frase y palabras de la deducción del piso 1 (P1-20, P1-21) | William | R-04 |
| ¿La escalera del piso 1 exige la lámpara? (P1-19). **Propuesta de Mario en [#17](https://github.com/Dejesumensaje/umbral/pull/17) (R4-D4):** sí, además de `NO` fijada | William + Mario | R-04 |
| Sombras falsas del piso 1: dónde y con qué objetos (P1-22) | William | R-05 |
| Objeto del piso 2 (V11-D3) | William + Mario | R-06 |

## Bloqueos

- **Ramas nuevas (PLAN v3, transición):** ninguno de los dos abre otra rama `feat/` o `visual/` hasta que #5 y #9 estén en `main` o cerradas, por ese orden. Las ramas `docs/` no cuentan.
- **#5 (kit del piso 1), con William:** conflictos con `main` y los cambios de la v1.1 que Mario dejó en su comentario de la PR. Luego Mario la prueba y la fusiona.
- **#9 (render), con Mario:** la revisa y la adopta cuando #5 esté en `main`. Antes, rebase sobre `main` y decisión sobre ADR-003.
- **R-04:** espera P1-20 y P1-21 (William).
