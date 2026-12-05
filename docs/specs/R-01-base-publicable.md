# R-01 — Base publicable

**Estado:** propuesta (revisada para G0 de William, 2026-12-05)
**Responsable:** Mario — Desarrollo (agente Fable)   **Revisor:** William — QA
**Casos de uso GDD:** — (habilita CU-01)

**Objetivo:** cualquier commit en una PR produce un build reproducible y una preview de Netlify que muestra un canvas PixiJS de diseño 1280×720 adaptado al viewport horizontal.

**Historia:** Como equipo, queremos un build y una preview automáticos para que cada receipt posterior se pueda verificar en un enlace, sin máquinas especiales.

## Alcance
- Scaffold Vite + TypeScript (`strict: true`) + PixiJS + Vitest, según [ADR-001](../adr/ADR-001-stack-y-renderer.md).
- Completar la tabla «Versiones fijadas» de ADR-001; `.nvmrc`, `engines` y lockfile versionados.
- Carpetas de `src/` y `content/` del harness §8 (con `content/balance/` aunque esté casi vacío).
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`, documentados en `README.md`. El cambio de `AGENTS.md` va en una PR `docs/` aparte, aprobada por los dos ([PLAN §2](../PLAN.md)).
- Frontera del núcleo en dos capas ([render-notas §6](../design/research/render-notas-tecnicas.md)): `src/Game/` compila sin tipos del DOM y un test falla si un import sale de `src/Game/`.
- CI en GitHub Actions (`.github/workflows/ci.yml`): `npm ci`, `typecheck`, `test`, `build` en cada PR y en `main`.
- `netlify.toml`: comando de build, directorio `dist`, versión de Node y deploy previews por PR.
- Aplicación PixiJS con canvas lógico 1280×720 escalado por letterbox al viewport; fondo oscuro. El título «Umbral» se dibuja en la capa de UI nativa ([visual-style §4, §8.3](../design/visual-style.md)).
- Aviso para girar el dispositivo cuando la orientación es vertical **y** el puntero principal es táctil (`(orientation: portrait) and (pointer: coarse)`). Una ventana de escritorio más alta que ancha no lo muestra.
- Modo debug con el parámetro de URL `debug` (`?debug`): overlay en la capa de UI con sha corto, viewport CSS, DPR y escala. El sha corto se escribe además siempre en consola.
- Un test unitario trivial del núcleo puro.

## Fuera de alcance
- Movimiento, entrada, sprites, audio, luz (R-02/R-03).
- Dominio propio, analítica, PWA, service worker.

## Contrato de datos/API
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`.
- `content/balance/display.json`: `designWidth: 1280`, `designHeight: 720`.
- `content/text/ui.json` (nombre propuesto): claves `title` y `rotateNotice`. Mario escribe el esquema mínimo; William escribe los textos ([PLAN §2](../PLAN.md)) y pasan por `anti-slop-game`.
- Parámetro de URL `debug`: activa el overlay. R-02 y R-03 lo reutilizan.

## Criterios de aceptación
1. **AC-01** — Given un clon limpio y la versión de Node de `.nvmrc`, When se ejecuta `npm ci` y `npm run build`, Then termina sin errores y produce `dist/`.
2. **AC-02** — Given una PR abierta, When termina CI, Then `typecheck`, `test` y `build` pasan, Netlify publica una deploy preview enlazada en la PR y su log muestra la versión de Node de `.nvmrc`.
3. **AC-03** — Given la preview en horizontal en los roles Primario y Compatibilidad iOS de [dispositivos.md](../qa/dispositivos.md), When carga, Then el canvas 16:9 ocupa el máximo posible sin deformarse ni provocar scroll.
4. **AC-04** — Given la preview en escritorio (Chrome y Firefox), When se redimensiona la ventana o cambia el DPR (zoom del navegador, otro monitor), Then el canvas se reajusta manteniendo 16:9 sin desbordar.
5. **AC-05** — Given la preview en vertical en Primario y Compatibilidad iOS, When carga, Then aparece el aviso de girar; al girar a horizontal desaparece, se ve el canvas y la escala corresponde al nuevo viewport. En escritorio, una ventana más alta que ancha no muestra el aviso.
6. **AC-06** — Given la preview, When se inspecciona la consola, Then aparece el sha corto del build y coincide con el commit de cabeza de la PR; con `?debug` también se ve en el overlay.
7. **AC-07** — Given un archivo en `src/Game/` que importe `pixi.js` o un módulo de fuera de `src/Game/`, o que use `window` o `document`, When corre CI, Then falla con un mensaje que nombra el archivo.

## Casos límite
- Barra de direcciones del móvil que aparece/desaparece (`dvh`/`visualViewport`).
- Notch y áreas seguras (`env(safe-area-inset-*)`).
- DPR alto: el búfer se dimensiona en px físicos y el navegador nunca reescala el canvas por un factor no entero. Si hace falta limitarlo por rendimiento, se usa la regla de [render-notas §3](../design/research/render-notas-tecnicas.md) (divisor entero); el umbral se decide con datos de R-03.
- Cambio de DPR en caliente (zoom, otro monitor): se recalcula (AC-04).
- Refresh directo en la URL de preview.

## Evidencia esperada
- Salida de CI enlazada y URL de preview.
- `npm test`: núcleo trivial y frontera (AC-07, con un fixture que el detector debe nombrar). Log de CI de una rama de sonda que viola la frontera.
- Capturas con `?debug`: móvil horizontal y vertical, escritorio a dos tamaños; vídeo corto de redimensionado.
- Lista de verificación: ADR-001 completa y coherente con `.nvmrc`, `engines` y lockfile; carpetas del harness §8; scripts en `README.md`; refresh directo en la preview sin error; tiempo de carga de la preview anotado (informativo, línea base de [GDD §9](../design/gdd.md)).
- Los AC que citan un rol de dispositivo no pasan G2/G3 mientras su modelo esté «pendiente» en `dispositivos.md` (P-04).

## Dependencias y riesgos
- ADR-001 aceptada.
- Textos `title` y `rotateNotice` de William. Hasta entonces, placeholder marcado como tal.
- Conectar el repo a Netlify requiere acceso de un humano a la cuenta; el agente prepara `netlify.toml` y documenta el paso.

### Decisiones abiertas que bloquean
| ID | Decisión | Quién | Bloquea |
|---|---|---|---|
| P-04 | Modelos de Primario y Compatibilidad iOS | Mario | G2/G3 de AC-03 y AC-05 |
| C-7 | Dueño de `content/balance/display.json` (PLAN §2 no lo lista) | Mario + William | Quién aprueba sus valores en la PR |
