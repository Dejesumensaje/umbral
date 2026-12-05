# R-01 — Base publicable

**Estado:** en curso (G0 aprobado por William el 2026-12-05 en la revisión del [PR #4](https://github.com/Dejesumensaje/umbral/pull/4))
**Responsable:** Mario — Desarrollo (agente Fable)   **Revisor:** William — QA
**Casos de uso GDD:** — (habilita CU-01)

**Objetivo:** cualquier commit en una PR produce un build reproducible y una preview de Netlify que dibuja el mundo a resolución lógica y lo escala al viewport horizontal según [visual-style §2](../design/visual-style.md).

**Historia:** Como equipo, queremos un build y una preview automáticos para que cada receipt posterior se pueda verificar en un enlace, sin máquinas especiales.

## Alcance
- Scaffold Vite + TypeScript (`strict: true`) + PixiJS + Vitest, según [ADR-001](../adr/ADR-001-stack-y-renderer.md).
- Completar la tabla «Versiones fijadas» de ADR-001; `.nvmrc`, `engines` y lockfile versionados.
- Carpetas de `src/` y `content/` del harness §8 (con `content/balance/` aunque esté casi vacío).
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`, documentados en `README.md`. El cambio de `AGENTS.md` va en una PR `docs/` aparte, aprobada por los dos ([PLAN §2](../PLAN.md)).
- Frontera del núcleo en dos capas ([render-notas §6](../design/research/render-notas-tecnicas.md)): `src/Game/` compila sin tipos del DOM y un test falla si un import sale de `src/Game/`.
- CI en GitHub Actions (`.github/workflows/ci.yml`): `npm ci`, `typecheck`, `test`, `build` en cada PR y en `main`.
- `netlify.toml`: comando de build, directorio `dist`, versión de Node y deploy previews por PR.
- **Escala (D-03, sustituye al letterbox 16:9):** capa de mundo a resolución lógica (alto fijo; ancho variable entre un mínimo y un máximo; base 640×360, tile 32), escalada con la regla de [visual-style §2](../design/visual-style.md): escala entera si pierde como mucho el umbral; si no, fraccionaria con *sharp-bilinear* ([render-notas §3](../design/research/render-notas-tecnicas.md)). Sobrante en `N0`. La regla vive en una función pura de viewport con test unitario.
- Contenido provisional: el mundo muestra un patrón de prueba de 1 px lógico que deja ver la escala. El título «Umbral» se dibuja en la capa de UI nativa ([visual-style §4, §8.3](../design/visual-style.md)).
- Aviso para girar el dispositivo cuando la orientación es vertical **y** el puntero principal es táctil (`(orientation: portrait) and (pointer: coarse)`). Una ventana de escritorio más alta que ancha no lo muestra.
- Modo debug con el parámetro de URL `debug` (`?debug`): overlay en la capa de UI con sha corto, viewport CSS, `devicePixelRatio`, escala calculada (entera o fraccionaria), ancho lógico y user agent. Con capturas de ese overlay se registran los modelos de P-04 en `dispositivos.md` y se mide D-04. El sha corto se escribe además siempre en consola.
- Un test unitario trivial del núcleo puro.
- **Cambio de alcance (D-02, cierra P-02):** iOS se verifica en dos modos, pestaña de Safari y abierto desde la pantalla de inicio. Motivo: quien llega por un enlace no instala el juego. Para el segundo modo entra sólo lo mínimo: manifest web (`display: standalone`) y los metadatos de Apple que necesite la versión de iOS del dispositivo.
- **Medición del viewport mínimo (D-04, VS-02):** no se fija un número antes. Se registra el viewport CSS en horizontal de la pestaña de Safari del rol Compatibilidad iOS y de Chrome y Samsung Internet en el rol Primario. El mínimo soportado se compara por dimensión (D-04): ancho mínimo = el menor de los anchos y alto mínimo = el menor de los altos; se anota en el receipt y se pide a William que lo lleve a visual-style §2.

## Fuera de alcance
- Movimiento, entrada, sprites, audio, luz (R-02/R-03).
- Dominio propio, analítica, service worker, modo offline, instalación en Android, icono de pantalla de inicio (asset de William cuando exista).

## Contrato de datos/API
- Scripts npm: `dev`, `build`, `preview`, `test`, `typecheck`.
- `content/balance/display.json` (sustituye a `designWidth`/`designHeight`): `logicalHeight`, `minLogicalWidth`, `maxLogicalWidth` (px lógicos) y `maxIntegerScaleLoss` (fracción 0–1: pérdida máxima para usar la escala entera, VS-18). Valores de visual-style §2. La resolución de diseño 1280×720 es 2 × la lógica y no va en el archivo.
- Función pura de viewport: entrada viewport visible en px CSS, DPR y `display.json`; salida escala, si es entera, ancho lógico y tamaño del búfer en px físicos.
- `content/text/ui.json` (nombre propuesto): claves `title` y `rotateNotice`. Mario escribe el esquema mínimo; William escribe los textos ([PLAN §2](../PLAN.md)) y pasan por `anti-slop-game`.
- Parámetro de URL `debug`: activa el overlay. R-02 y R-03 lo reutilizan.
- `public/manifest.webmanifest` (`name: "Umbral"`, `display: standalone`) y metadatos de Apple en `index.html`.

## Criterios de aceptación
1. **AC-01** — Given un clon limpio y la versión de Node de `.nvmrc`, When se ejecuta `npm ci` y `npm run build`, Then termina sin errores y produce `dist/`.
2. **AC-02** — Given una PR abierta, When termina CI, Then `typecheck`, `test` y `build` pasan, Netlify publica una deploy preview enlazada en la PR y su log muestra la versión de Node de `.nvmrc`.
3. **AC-03** — Given la preview en horizontal en el rol Primario de [dispositivos.md](../qa/dispositivos.md) (Chrome y Samsung Internet), When carga con `?debug`, Then la escala y el ancho lógico del overlay son los que da la regla de visual-style §2 para el viewport visible × DPR, el patrón de prueba no se deforma, no hay scroll y el sobrante es `N0`.
4. **AC-04** — Given la preview en escritorio (Chrome y Firefox) con `?debug`, When se redimensiona la ventana o cambia el DPR (zoom del navegador, otro monitor), Then la escala y el ancho lógico se recalculan con la misma regla, sin deformar el patrón ni desbordar.
5. **AC-05** — Given la preview en vertical en Primario y en Compatibilidad iOS (pestaña de Safari), When carga, Then aparece el aviso de girar; al girar a horizontal desaparece, se ve el canvas y la escala corresponde al nuevo viewport. En escritorio, una ventana más alta que ancha no muestra el aviso.
6. **AC-06** — Given la preview, When se inspecciona la consola, Then aparece el sha corto del build y coincide con el commit de cabeza de la PR; con `?debug` también se ve en el overlay.
7. **AC-07** — Given un archivo en `src/Game/` que importe `pixi.js` o un módulo de fuera de `src/Game/`, o que use `window` o `document`, When corre CI, Then falla con un mensaje que nombra el archivo.
8. **AC-08** — Given la preview en una pestaña de Safari del rol Compatibilidad iOS, en horizontal y con las barras de Safari visibles, When carga y cuando las barras se ocultan o reaparecen, Then el canvas se ve entero, sin scroll ni nada tapado por las barras, y la escala corresponde al viewport visible según [visual-style §2](../design/visual-style.md).
9. **AC-09** — Given el iPhone (rol Compatibilidad iOS) con el juego en la pantalla de inicio, When se abre, Then se ejecuta sin barras de Safari; si está en vertical, aparece el aviso «Gira el móvil» (clave `rotateNotice`).
10. **AC-10** — Given cada fila de la tabla de ejemplos de visual-style §2 y los valores de `display.json`, When se evalúa la función de viewport, Then devuelve la escala, el tipo (entera o fraccionaria) y el ancho lógico de esa fila (test unitario).
11. **AC-11** — Given la preview con `?debug` en horizontal en la pestaña de Safari de Compatibilidad iOS (barras visibles) y en Chrome y Samsung Internet del Primario, When se captura el overlay, Then el receipt registra el viewport CSS, el DPR y el user agent de cada uno, y el mínimo soportado por dimensión (ancho mínimo = menor de los anchos; alto mínimo = menor de los altos), y AC-11 comprueba ambos.

## Casos límite
- Barras del navegador que aparecen/desaparecen (`dvh`/`visualViewport`): se recalcula (AC-08).
- Notch y áreas seguras: `viewport-fit=cover`; el mundo puede quedar bajo la muesca, la UI respeta `env(safe-area-inset-*)` (visual-style §2).
- DPR alto: el búfer se dimensiona en px físicos y el navegador nunca reescala el canvas por un factor no entero. Si hace falta limitarlo por rendimiento, se usa la regla de [render-notas §3](../design/research/render-notas-tecnicas.md) (divisor entero); el umbral se decide con datos de R-03.
- Cambio de DPR en caliente (zoom, otro monitor): se recalcula (AC-04).
- Viewport por debajo del mínimo medido, o área física menor que la base lógica (escala < 1): sin definir (VS-02, abajo).
- Refresh directo en la URL de preview.

## Evidencia esperada
- Salida de CI enlazada y URL de preview.
- `npm test`: función de viewport (AC-10), núcleo trivial y frontera (AC-07, con un fixture que el detector debe nombrar). Log de CI de una rama de sonda que viola la frontera.
- Capturas con `?debug`: Primario (Chrome y Samsung Internet) en horizontal y vertical; Compatibilidad iOS en pestaña (barras visibles y ocultas) y desde la pantalla de inicio (horizontal y vertical); escritorio a dos tamaños. Vídeo corto de redimensionado.
- Receipt: viewport CSS medidos y mínimo soportado (AC-11), con modelo y versión de cada dispositivo.
- Lista de verificación: ADR-001 completa y coherente con `.nvmrc`, `engines` y lockfile; carpetas del harness §8; scripts en `README.md`; refresh directo en la preview sin error; tiempo de carga de la preview anotado (informativo, línea base de [GDD §9](../design/gdd.md)).
- Los AC que citan un rol de dispositivo no pasan G2/G3 mientras su modelo esté «pendiente» en `dispositivos.md` (P-04).

## Dependencias y riesgos
- ADR-001 aceptada.
- [visual-style](../design/visual-style.md) v0.3, §1, §2, §4 y §8 (William). VS-16 está resuelta en ese archivo (2026-12-05): tile 32 y 640×360 lógicos. Sigue abierta VS-01 (ancho lógico 640–800). Validación técnica de Mario: [validacion-escala-32px.md](../qa/validacion-escala-32px.md).
- Textos `title` y `rotateNotice`: los revisa William con `anti-slop-game`. Valor inicial de `rotateNotice`: «Gira el móvil» (decisión de Mario).
- Conectar el repo a Netlify requiere acceso de un humano a la cuenta; el agente prepara `netlify.toml` y documenta el paso.
- Riesgo (AC-09): no está confirmado que iOS permita fijar la orientación horizontal al abrir desde la pantalla de inicio. Se prueba en el dispositivo y se anota en el receipt; el AC no depende de ello.
- Proceso: harness §4 pide fijar «mínimos de viewport» **antes** de R-01; con D-04 se fijan **dentro** de R-01 (AC-11). Se señala en la PR; el harness no se edita aquí.
- Riesgo (VS-17): temblor o píxeles desiguales a escala fraccionaria. R-01 sólo lo ve en el patrón de prueba; la validación con arte real es de R-03.

### Decisiones abiertas que bloquean
| ID | Decisión | Quién | Bloquea |
|---|---|---|---|
| VS-01 | Confirmar el ancho lógico variable 640–800 y los campos de `display.json` (tile 32 y 640×360 ya están resueltos en VS-16) | William + Mario | Los casos de pantalla ancha de AC-03, AC-08 y AC-10, y `minLogicalWidth`/`maxLogicalWidth`. Con ancho 800 a ×3 el búfer supera el límite de 2,1 MP de render-notas §3 ([validación §2](../qa/validacion-escala-32px.md)) |
| VS-18 | Umbral de pérdida para la escala entera: Mario adopta el de §2 en D-03; falta anotarlo como cerrado en visual-style | William (registro) | AC-10 |
| P-04 | **Cerrada (2026-12-05).** Modelos en [dispositivos.md](../qa/dispositivos.md): Primario Galaxy S23 (Chrome y Samsung Internet), Compatibilidad iOS iPhone 14. Faltan sólo las versiones, que salen de `?debug` | Mario | Cerrada. G2/G3 de AC-03, AC-05, AC-08, AC-09 y AC-11 esperan las capturas |
| D-04 | **Cerrada (2026-12-05, Mario).** Cada dimensión por separado: ancho mínimo = menor de los anchos; alto mínimo = menor de los altos. AC-11 comprueba ambos | Mario | Cerrada |
| VS-02 | Qué se muestra por debajo del mínimo (escala < 1): ¿aviso? | William + Mario | Caso límite de AC-04 (ventana muy pequeña) |
| Dueño (C-7 del informe G0) | **Cerrada (2026-12-05, Mario).** `content/balance/display.json` es del rol Desarrollo; el rol Visual aprueba los valores visuales. Añadido a [PLAN §2](../PLAN.md) | Mario | Cerrada |
