# Receipt R-01 — Base publicable

> **Borrador del responsable (Mario, Desarrollo; sesión del agente `desarrollo`).** No está aprobado. «Estado QA», «Verificado por» y la tabla de gates los rellena el revisor (William, QA) en su propia sesión.

**Spec:** [../../specs/R-01-base-publicable.md](../../specs/R-01-base-publicable.md)
**Estado QA:** _(lo rellena el revisor)_
**Build/commit:** `d7df1a8` en `feat/R-01-base`, más el merge de `main` (2026-12-05: decisiones P-04, D-04, FPS y dueños; ADR-002). Las capturas headless muestran `eefd058` porque se hicieron antes del commit   **PR:** [#7](https://github.com/Dejesumensaje/umbral/pull/7)   **Preview:** [deploy-preview-7](https://deploy-preview-7--umbral-videogame.netlify.app/?debug), publicada al subir `768246b` (antes fallaba; Netlify es de la cuenta de William)
**Entorno de las pruebas locales:** macOS (darwin arm64), Node 24.17.0, npm 11.13.0, Chrome headless 158 (WebGL por software, no GPU real). Firefox headless no arrancó en este entorno (sandbox).
**Verificado por:** _(lo rellena el revisor)_

## Qué se implementó

| Pieza | Archivos |
|---|---|
| Scaffold Vite + TS `strict` + PixiJS + Vitest, npm con lockfile | `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json` (app), `tsconfig.game.json` (núcleo sin DOM), `tsconfig.node.json` (tests, scripts, config) |
| Versión de Node | `.nvmrc` = `24.17.0`; `engines.node` = `>=24.17.0 <25`; `NODE_VERSION` en `netlify.toml`; CI con `node-version-file: .nvmrc` |
| Versiones fijadas | tabla de [ADR-001](../../adr/ADR-001-stack-y-renderer.md) (leída del lockfile) |
| Carpetas del harness §8 | `src/Game/{Domain,Systems,Levels}`, `src/Client`, `src/Render`, `src/Infrastructure`, `content/{balance,text,items,words}`, `tests/{unit,integration}`, `scripts/`, `public/`. Las vacías llevan `.gitkeep` |
| Datos | `content/balance/display.json` (+ `display.schema.json`) con 360 / 640 / 800 / 0,08; `content/text/ui.json` (+ `ui.schema.json`) con `title` y `rotateNotice` |
| Regla de escala (función pura) | `src/Client/viewport.ts`: `fitViewport(px CSS + DPR, display)` y `fitPhysical(px físicos, display)` → `scale`, `integer`, `maxScale` (K), `logicalWidth/Height`, `bufferWidth/Height` (px físicos) y `offsetX/Y` para centrar |
| Adaptador del navegador | `src/Client/viewportDom.ts`: `visualViewport` (con respaldo `innerWidth/innerHeight`), `resize`, `orientationchange`, `visualViewport.resize/scroll` y media query de `resolution` para el cambio de DPR |
| Capa de mundo (PixiJS) | `src/Render/WorldRenderer.ts`: el mundo se dibuja a resolución lógica en un `RenderTexture` y se presenta en un canvas cuyo búfer mide exactamente el búfer calculado. Entera: nearest. Fraccionaria: ver «Desviaciones», punto 1 |
| Patrón de prueba de 1 px lógico | `src/Render/testPattern.ts` (función pura): borde de 1 px, reglas cada 10/50/100 px lógicos, contorno del área segura de 640 cuando el ancho es mayor, damero, rayas verticales y horizontales, aspa diagonal y cuadrados de 1, 2, 3, 4 y 8 px |
| Capa de UI nativa (DOM/CSS) | `index.html`, `src/Client/ui.ts`, `src/Client/styles.css`: título «Umbral», aviso de girar con `(orientation: portrait) and (pointer: coarse)`, overlay `?debug`. UI anclada a `env(safe-area-inset-*)`; sobrante `N0` |
| Sha del build | `vite.config.ts` → `__BUILD_SHA__` desde `COMMIT_REF` (Netlify), `GITHUB_SHA` o `git rev-parse HEAD`; respaldo `dev`. Se escribe siempre en consola: `[umbral] build <sha7>` |
| Núcleo puro | `src/Game/Domain/GameState.ts`, `src/Game/update.ts` (`update(state, commands, dt) => state`) |
| Frontera del núcleo (2 capas) | Capa 1: `tsc -p tsconfig.game.json` (`lib: ES2023`, `types: []`). Capa 2: `tests/unit/boundaries.test.ts` + detector `scripts/lib/boundaries.ts`. Fixture: `tests/fixtures/boundaries/src/Game/violacion.ts` (fuera de `src/`, de los tsconfig y del build) |
| Validación de `content/` | `scripts/lib/jsonSchemaLite.ts` (validador mínimo sin dependencias) usado por `tests/unit/content.test.ts` |
| CI | `.github/workflows/ci.yml`: `npm ci`, `typecheck`, `test`, `build` en `pull_request` y `push` a `main`; Node de `.nvmrc`; imprime `node --version` |
| Netlify | `netlify.toml`: `npm run build`, `publish = "dist"`, `NODE_VERSION = "24.17.0"`, contextos `deploy-preview` y `branch-deploy` |
| Modo pantalla de inicio (iOS) | `public/manifest.webmanifest` (`name: "Umbral"`, `display: standalone`) y metadatos `apple-mobile-web-app-*` en `index.html`. Sin service worker ni icono |
| Documentación | `README.md` (comandos y Node), tabla de versiones de ADR-001. `AGENTS.md` no se toca (PR `docs/` aparte, spec §Alcance) |

## Evidencia

- [x] **Tests automatizados** (ver «Comandos ejecutados»): 5 archivos, 34 tests.
- [x] **Evidencia visual headless** en [`headless/`](headless/). Chrome headless con WebGL por software. **No sustituye a las capturas de dispositivo real** que pide la spec.
- [ ] Capturas en dispositivo real con `?debug` (Primario horizontal y vertical; iOS pestaña con barras visibles y ocultas; iOS pantalla de inicio horizontal y vertical; escritorio a dos tamaños) y vídeo de redimensionado: **pendientes**. Modelos fijados (P-04, cerrada); falta una preview que abrir en el móvil. Mientras Netlify falle, ver «Prueba en móvil sin Netlify».
- [ ] Log de CI de una rama de sonda que viola la frontera: **pendiente** (requiere push). Cómo: rama `probe/R-01-frontera` con `src/Game/sonda.ts` que haga `import { Sprite } from 'pixi.js'` y use `window`; CI debe fallar en `typecheck` (capa 1) y en `test` (capa 2) nombrando `src/Game/sonda.ts`. La rama no se fusiona.

### Comandos ejecutados (salida resumida real)

Desde limpio (`rm -rf node_modules dist`), con Node v24.17.0 y npm 11.13.0:

```text
$ npm ci
found 0 vulnerabilities

$ npm run typecheck
> tsc -p tsconfig.game.json && tsc -p tsconfig.json && tsc -p tsconfig.node.json
(sin errores, exit 0)

$ npm test
 Test Files  5 passed (5)
      Tests  34 passed (34)

$ npm run build
dist/index.html                     1.04 kB │ gzip:  0.49 kB
dist/assets/index-C2xFinHA.css      1.74 kB │ gzip:  0.72 kB
dist/assets/index-DkYQLU4g.js     133.21 kB │ gzip: 42.04 kB
(+ trozos de PixiJS cargados bajo demanda: WebGLRenderer 75.94 kB, WebGPURenderer 60.69 kB, CanvasRenderer 89.18 kB…)
✓ built in 232ms
```

Archivos de test: `viewport.test.ts` (AC-10 y casos de DPR), `game.test.ts` (núcleo), `boundaries.test.ts` (AC-07), `content.test.ts` (esquemas; manifest = título de `ui.json`; `.nvmrc` = `NODE_VERSION` de Netlify y dentro de `engines`; el título antiguo no aparece en `index.html`, manifest ni `ui.json`), `testPattern.test.ts`.

**Sonda de frontera (local, revertida):** se creó `src/Game/sonda.ts` con `import { Sprite } from 'pixi.js'`, `import … from '../Client/viewport'`, `window.innerWidth` y `document.title`.

```text
$ npx tsc -p tsconfig.game.json
src/Game/sonda.ts(3,50): error TS2304: Cannot find name 'window'.
src/Game/sonda.ts(3,69): error TS2584: Cannot find name 'document'. …

$ npx vitest run tests/unit/boundaries.test.ts
AssertionError: Violaciones de la frontera del núcleo:
src/Game/sonda.ts:1 [pixi] importa 'pixi.js': PixiJS no puede entrar en el núcleo
src/Game/sonda.ts:2 [outside-game] importa '../Client/viewport' (→ src/Client/viewport), fuera de src/Game/
src/Game/sonda.ts:3 [browser-global] usa 'window': el núcleo no puede depender del navegador
src/Game/sonda.ts:3 [browser-global] usa 'document': el núcleo no puede depender del navegador
```

Al borrar `sonda.ts`, los tests vuelven a pasar. La capa 1 no detecta el import de `pixi.js` (sus tipos resuelven desde `node_modules`); eso lo cubre la capa 2.

**Preview local (`npm run preview`, puerto 4173), con curl:** `/` → 200 `text/html`; `/manifest.webmanifest` → 200 `application/manifest+json`; `/?debug` → 200; JS y CSS de `/assets/…` → 200; refresh directo de `/` y `/?debug` sin error. (`vite preview` devuelve `index.html` también para rutas inexistentes; Netlify no, porque no hay redirecciones: el juego sólo vive en `/`, así que no hace falta.)

**Render en Chrome headless** (WebGL por software; el overlay dice `render webgl`):

| Caso | Resultado observado |
|---|---|
| 800 × 360 CSS, DPR 3 → 2400 × 1080 físicos | ×3 entera, ancho lógico 800, búfer 2400 × 1080. **Comprobado píxel a píxel**: cada píxel lógico es un bloque 3 × 3 uniforme en todo el mundo, salvo la zona del título «Umbral» (UI encima, px lógicos x 16–87, y 16–46) |
| 1366 × 768 CSS, DPR 1 | ×2 entera, ancho 683, búfer 1366 × 720, 24 px de `N0` arriba y abajo. Bloques 2 × 2 exactos salvo bajo el título; el sobrante mide `#0B0D12` (`N0`) |
| 1000 × 400 CSS, DPR 2,4 → 2400 × 960 | ×2,667 fraccionaria, ancho 800. Cada píxel lógico ocupa 2–3 px físicos con como mucho 1 px mezclado en cada borde ([captura](headless/fraccionaria-1000x400-dpr2.4.png)) |
| Lienzo frente a búfer (`devicePixelContentBoxSize`, con `--force-device-scale-factor`) | «1:1 con el búfer» en 1280 × 720 @1, 1366 × 768 @1, 800 × 360 @3, 1000 × 450 @2,4 |
| Emulación móvil por CDP (390 × 844 @3, táctil, `pointer: coarse`) | Vertical: aviso «Gira el móvil», mundo oculto, sin scroll. Al girar a 844 × 390 sin recargar: aviso oculto, ×3 entera, ancho 800, sobrante 66/45 px. Con alto 340 (barra): recalcula a ×2,833 fraccionaria. [Capturas](headless/) |
| Escritorio emulado, ventana 600 × 900 (`pointer: fine`) | Sin aviso de girar (spec AC-05). Escala ×0,938 (< 1, caso VS-02 sin definir) |
| Escritorio 1280 × 720: DPR 1 → 1,5 sin recargar | Recalcula de ×2 a ×3 entera |
| Consola | `[umbral] build eefd058` en todas las cargas |

Con emulación CDP (`setDeviceMetricsOverride`) la línea «lienzo» del overlay sale «NO coincide»: `devicePixelContentBoxSize` informa con el DPR real de la ventana headless (1), no con el emulado. Con `--force-device-scale-factor` (DPR real) coincide. En el móvil real hay que mirar esa línea: si dice «NO coincide», el navegador está reescalando el canvas. En Safari dice «n/d» (no expone esa API).

## Criterios

| ID | Resultado esperado | Resultado observado (borrador del responsable) | Estado |
|---|---|---|---|
| AC-01 | `npm ci` + `npm run build` con Node de `.nvmrc` terminan y producen `dist/` | Hecho en local desde limpio con Node 24.17.0 (salida arriba) | Verificado en local; falta el clon limpio del revisor |
| AC-02 | CI verde y deploy preview de Netlify enlazada con Node de `.nvmrc` en el log | CI de la PR #7 en verde: `typecheck, test, build` ([run 47546510940](https://github.com/Dejesumensaje/umbral/actions/runs/47546510940)); el log muestra `node: v24.17.0` (= `.nvmrc`). Netlify publicó el deploy preview de `768246b` y lo enlazó en la PR (check «Deploy Preview ready!»). Falta el tramo del log de Netlify con `Now using node v24.17.0`, que sólo ve William | **Pendiente** (log de Node de Netlify) |
| AC-03 | Primario (Chrome y Samsung Internet) horizontal con `?debug`: escala y ancho lógico según la regla, patrón sin deformar, sin scroll, sobrante `N0` | La regla está cubierta por AC-10; en headless el patrón es exacto a escala entera y el sobrante es `N0` | **Pendiente** (captura en el S23, los dos navegadores; necesita preview) |
| AC-04 | Escritorio Chrome y Firefox: recalcula al redimensionar o cambiar DPR, sin deformar ni desbordar | Chrome headless: recalcula al cambiar tamaño y DPR. Firefox no se pudo probar aquí | **Pendiente** (Chrome y Firefox reales, vídeo) |
| AC-05 | Aviso al estar en vertical en Primario e iOS; desaparece al girar; en escritorio una ventana alta no lo muestra | Emulación CDP: aviso en vertical táctil; desaparece al girar y recalcula; ventana de escritorio alta sin aviso | **Pendiente** (S23 y iPhone 14; necesita preview) |
| AC-06 | El sha corto en consola coincide con la cabeza de la PR; con `?debug` también en el overlay | Local: `eefd058` en consola y overlay (= `git rev-parse --short HEAD`). En Netlify sale de `COMMIT_REF`: el bundle de la preview contiene `[umbral] build 768246b` = cabeza de la PR en ese momento (comprobado con curl) | Verificado en local; en la preview, comprobado en el bundle; falta la captura de consola en navegador |
| AC-07 | Un archivo de `src/Game/` que importe `pixi.js` o algo de fuera, o use `window`/`document`, hace fallar CI nombrando el archivo | Sonda local: fallan las dos capas y nombran `src/Game/sonda.ts`. El fixture lo nombra el test | Verificado en local; **pendiente** el log de CI de la rama de sonda |
| AC-08 | Safari iOS en pestaña con barras: canvas entero, sin scroll, recalcula al ocultar o mostrar barras | Escucha `visualViewport.resize/scroll`; no probado en iOS | **Pendiente** (iPhone 14; necesita preview) |
| AC-09 | iPhone desde la pantalla de inicio: sin barras; en vertical, «Gira el móvil» | Manifest + metadatos Apple listos; no probado | **Pendiente** (iPhone 14; necesita preview) |
| AC-10 | Cada fila de la tabla de visual-style §2 → escala, tipo y ancho lógico | `viewport.test.ts`: las 8 filas, también búfer y sobrante (coinciden con [validacion-escala-32px.md](../../qa/validacion-escala-32px.md) §1) | Verificado en local (test) |
| AC-11 | Viewport CSS, DPR y UA de iOS (pestaña, barras visibles) y Primario (Chrome y Samsung Internet); mínimo soportado por dimensión (D-04) | El overlay muestra esos datos; falta medir | **Pendiente** (S23 e iPhone 14; necesita preview) |

Mínimo soportado medido (AC-11): _pendiente_. Se compara por dimensión (D-04, cerrada): ancho mínimo = el menor de los anchos y alto mínimo = el menor de los altos, entre la pestaña de Safari del iPhone 14 y Chrome y Samsung Internet del S23. Con los valores, se pide a William que lo lleve a visual-style §2.

### Captura en iPhone real (Mario, 2026-12-05)

iPhone 18 Pro Max, Safari 27.2 en pestaña, horizontal, barras visibles, sobre producción (`umbral-videogame.netlify.app/?debug`). Es el único móvil disponible. Por decisión de Mario (2026-12-05, [dispositivos.md §2](../../qa/dispositivos.md)), las capturas de otros dispositivos no son bloqueantes: los AC que citan un rol se verifican en este iPhone, y las del S23 y el iPhone 14 se añaden cuando haya dispositivo. Esta captura cubre la parte de AC-08 que se observa en ella y la medición de iOS de AC-11; el veredicto de cada AC lo da el revisor.

| Dato del overlay | Valor | Esperado por la regla de visual-style §2 |
|---|---|---|
| sha | `e92425a` | Cabeza de `main` tras el PR #7: coincide (AC-06 en producción) |
| viewport · DPR | 956 × 330 px CSS · 3 | Área 2868 × 990 px físicos |
| escala | ×2,75 fraccionaria | K = 990 / 360 = 2,75; ×2 perdería un 27 % |
| ancho lógico | 800 | Limitado al máximo (cabrían 1042) |
| búfer | 2200 × 990 | 800 × 2,75; sobrante de 334 px por lado en `N0` |

Observado: el canvas se ve entero y sin scroll con las barras de Safari visibles. Sin comprobar: el recálculo al ocultarse las barras, el modo de pantalla de inicio (AC-09) y la nitidez del patrón.

**Segunda tanda (mismo iPhone, misma build `e92425a`):**

| Caso | Overlay | Esperado | Resultado |
|---|---|---|---|
| Vertical, pestaña | viewport 440 × 742 px CSS, DPR 3, área 1320 × 2226; ×2 entera (K = 2,063); lógico 660 × 360; búfer 1320 × 720 | K = 1320 / 640 = 2,063; ×2 pierde un 3 %, así que entera; ancho lógico 660 | Coincide. Aparece «Gira el móvil» y el overlay queda por encima, legible (AC-05, parte de iOS en pestaña) |
| Horizontal, pestaña, barras visibles | Igual que la primera captura: 956 × 330, ×2,75, lógico 800 | — | Coincide. Mario confirma que **la página no hace scroll** (AC-08) |

- **Las barras de Safari no se ocultan al arrastrar**, precisamente porque la página no hace scroll. El caso «cuando las barras se ocultan o reaparecen» de AC-08 no se puede provocar con un gesto de scroll; sólo con la opción de Safari de ocultar la barra de herramientas. Falta esa captura, o que el revisor acepte que el caso no se da.

**Tercera tanda, sin `?debug` (mismo iPhone, pestaña de Safari):**

- **Vertical:** sólo se ve «Gira el móvil», centrado, sin canvas ni scroll.
- **Horizontal, escala ×2,75:** el patrón de prueba se ve entero. Medido sobre la captura original (2868 × 1320 px), contando píxeles físicos en las rayas de 1 px lógico:

| Zona | Anchos de raya (px físicos) | Contraste | Píxeles mezclados |
|---|---|---|---|
| Rayas verticales | Se repite 3, 3, 3, 2 (media 2,75) | Completo: de 12 a 226 sobre 255 | 45 de 164 (27 %); como mucho 1 por borde |
| Rayas horizontales | Se repite 3, 3, 3, 2 | Completo: de 12 a 226 | 44 de 164 (27 %); como mucho 1 por borde |
| Ajedrezado | Se repite 3, 3, 3, 2 | Reducido en la fila medida (de 61 a 177): cayó en una fila mezclada | 46 de 166 |

  Lectura: no hay rayas deformadas ni de grosor irregular más allá de la alternancia 3/2 que impone ×2,75, y la mezcla se queda en un píxel físico por borde, con valores al 25, 50 y 75 %. Es el resultado que busca el *sharp-bilinear*, aunque el camino sea el aproximado. Falta juzgarlo a ojo en el propio dispositivo y con arte real (VS-17, R-03).

Hallazgos:
- **El overlay tapa el patrón de prueba** con 330 px CSS de alto. No se puede juzgar la nitidez en la misma captura; hace falta otra sin `?debug` o un overlay plegable.
- **«lienzo n/d en este navegador»:** Safari no da el tamaño del lienzo en px físicos, así que en iOS la relación 1:1 con el búfer no se puede leer del overlay.
- **Con barras, Safari deja 330 de los 440 px CSS de alto**, y la escala cae en el camino fraccionario aproximado. Es el caso normal en iPhone en pestaña (VS-17).

## Gates

| Gate | Estado | Nota |
|---|---|---|
| G1 — Integrable | _(revisor)_ | |
| G2 — Jugable | _(revisor)_ | |
| G3 — Revisado | _(revisor)_ | |
| G4 — Seguro para `main` | _(revisor)_ | |

## Regresiones verificadas
- [x] Build y carga inicial (local; preview headless)
- [ ] Entrada táctil y teclado: no aplica en R-01 (sin entrada)
- [ ] Ruta crítica anterior afectada: no aplica (primera receipt de código)

## Netlify: qué falta (dueño de la cuenta: William)

**Actualización:** al subir `768246b` el deploy preview pasó y está publicado. El fallo anterior no se diagnosticó (no se vio el log) y `netlify.toml` no se cambió. Queda pendiente de William el paso 3 (tramo del log con la versión de Node). Hallazgo: Netlify sirve `/manifest.webmanifest` como `application/octet-stream` (en local, `application/manifest+json`); puede afectar a AC-09. Se corrige con una cabecera en `netlify.toml` si el iPhone lo confirma.

Pasos originales, por si vuelve a fallar:

1. Abrir el log del [deploy fallido](https://app.netlify.com/projects/umbral-videogame/deploys/6b144613d9905c454169a3ab) y pegar en la PR #7 el tramo del error.
2. Comprobar en **Project configuration → Build & deploy** que la UI no sobrescribe `netlify.toml`: base directory vacío, comando `npm run build`, publicación `dist`, sin `NODE_VERSION` distinto de `24.17.0` en las variables de entorno. El archivo manda.
3. Relanzar el deploy de la PR (**Retry deploy**). En el log debe aparecer `Now using node v24.17.0`; ese tramo es la evidencia de AC-02.
4. Con la preview en verde: `https://deploy-preview-7--umbral-videogame.netlify.app/?debug`. Comprobar en consola `[umbral] build <sha7>` = cabeza de la PR (AC-06) y anotar la URL aquí y en STATUS.md.
5. Para AC-07, abrir la rama de sonda (ver «Evidencia») y enlazar el log de CI fallido.

Si el error está en el código o en `netlify.toml`, lo corrige Desarrollo en esta rama.

## Prueba en móvil sin Netlify (provisional)

Mientras la preview falle, Mario puede ver el build de producción en el S23 y el iPhone 14 desde su Mac, en la misma red wifi:

```sh
npm run build && npm run preview -- --host
```

Vite muestra una dirección `Network: http://<ip-del-mac>:4173/`; abrirla en el móvil con `?debug`. Sirve para adelantar las capturas, registrar versiones en `dispositivos.md` y medir el viewport (AC-03, AC-05, AC-08, AC-09, AC-11). **No cierra esos AC:** la spec pide la preview de Netlify (AC-02 y AC-06 la nombran) y el sha que muestra es el local. Si se quiere aceptar esta vía como evidencia, hay que enmendar la spec de R-01 en esta PR. Riesgo: es HTTP, no HTTPS; el modo pantalla de inicio de iOS (AC-09) puede no comportarse igual que en la preview.

**Capturas que faltan (Mario):** con el overlay `?debug`, rellenar en `dispositivos.md` las versiones de SO y navegador (modelos ya fijados, P-04): S23 en Chrome y en Samsung Internet, en horizontal y vertical; iPhone 14 en pestaña de Safari con barras visibles y ocultas, y desde la pantalla de inicio en horizontal y vertical (anotar si iOS deja fijar la horizontal; riesgo de la spec); escritorio Chrome y Firefox a dos tamaños y un vídeo corto de redimensionado y zoom. Anotar el tiempo de carga de la preview (informativo, GDD §9). Para ver el patrón sin el overlay encima, cargar sin `?debug`.

## Desviaciones de la spec y decisiones tomadas

1. **Escala fraccionaria: *sharp-bilinear* aproximado, no el shader de render-notas §3.** Se amplía el mundo con nearest a ⌈K⌉ y se reduce con filtro lineal al búfer. El borde de cada píxel lógico se mezcla en menos de 1 px físico (medido en la captura fraccionaria). No usa shaders propios, así que funciona igual con el respaldo WebGPU/Canvas de PixiJS que permite ADR-001. Coste: una textura intermedia de `ancho lógico × ⌈K⌉ × 360 × ⌈K⌉` (en un móvil ≤ ~3400 px de ancho; en un monitor 4K con barra puede llegar a ~4230 px, cerca del límite de textura de algunas GPU). El shader analítico y el límite de búfer quedan para R-03. VS-17 sigue abierta: se valida en el móvil real.
2. **Límite de búfer de ~2,1 MP: no implementado.** La spec dice que el umbral se decide con datos de R-03; no hay ningún número en el código ni en `display.json`.
3. **Node 24.17.0 y no la última 24.x ni Node 26.** Es la versión instalada en la máquina de Mario y la única que se pudo verificar aquí. Node 24 es LTS en mantenimiento (hasta 2028-04-30); la última del 24 es 24.23.0 (2026-11-30) y Node 26 es la LTS activa desde 2026-10-28. Netlify acepta cualquier versión publicada (vía nvm) y `actions/setup-node@v7` lee `.nvmrc`. **Propuesta:** subir a 24.23.0 (parches de seguridad) en cuanto Mario la tenga instalada; cambiar `.nvmrc`, `NODE_VERSION` y el límite inferior de `engines` a la vez (el test de coherencia lo exige).
4. **Dependencia de desarrollo `@types/node` 24.19.4.** Hace falta para `vite.config.ts` (sha por `git` y `process.env`) y para los tests que leen archivos. Listada en ADR-001 como permite el propio ADR. Render-notas §6 proponía un ADR nuevo para ella junto con `playwright` y `sharp`. Si William prefiere ese ADR, se mueve allí.
5. **TypeScript 7.0.2 (nativo).** Es la estable que resuelve npm. `tsc` compila los tipos de pixi.js 8.23 sin errores (con `skipLibCheck`) y el build con Vite 8/rolldown no da problemas. Eso cierra dos «no verificado» de render-notas.
6. **Colores en código, de forma provisional.** `src/Render/palette.ts` (patrón) y `styles.css` (`N0`, `N1`, `N8`) copian los hex de visual-style §5.1 hasta que exista `assets/palette.json` (William, R-03). No son valores de juego, pero quedan duplicados.
7. **Textos del overlay `?debug` en código.** Son etiquetas de depuración (`sha`, `viewport`, `dpr`, `escala`…), no texto del juego. Los textos del juego (`title`, `rotateNotice`) salen de `content/text/ui.json`. El `<title>` y `apple-mobile-web-app-title` se rellenan en el build desde `ui.json`. `manifest.webmanifest` repite «Umbral» (archivo estático que pide la spec); un test exige que coincida con `ui.json`.
8. **Medidas de UI de R-01.** Margen 16 px y texto 16 px (visual-style §8.2–8.3). El tamaño del aviso (18 px), el título sobre placa `N1` y la fuente del sistema (VS-14 abierta) son provisionales; los decide William.
9. **`content/levels/` no se creó** (restricción de esta sesión: es de William). Es la única carpeta de §8 que falta. `tests/manual/` tampoco: es de QA.
10. **`content/text/ui.json` lo crea Desarrollo** con los valores de la spec («Umbral», «Gira el móvil», decisión de Mario). PLAN §2 asigna los datos de `content/text/` a William: debe revisarlos con `anti-slop-game` en esta PR.
11. **Sin bloqueo de gestos.** No hay `user-scalable=no` ni `touch-action` propios (sólo el `touch-action: none` que pone PixiJS en el canvas). Bloquear el pellizco y el doble toque es R-02 (AC-06). Mientras tanto, un zoom con pellizco en móvil reduce `visualViewport` y el canvas deja de ser 1:1. Las posiciones se redondean a px físicos enteros.
12. **CI y el sha:** en `pull_request`, `GITHUB_SHA` es el commit de merge, no la cabeza de la PR. No afecta a AC-06 porque la preview es de Netlify (`COMMIT_REF`), pero el build de CI no lleva el sha de la cabeza.
13. **Sin bucle de render.** R-01 dibuja sólo cuando cambia el viewport o se recupera el contexto WebGL (`webglcontextrestored`, no probado en dispositivo). R-02 añade el bucle.

## Preguntas abiertas

- **Spec — AC-07 «módulo de fuera de `src/Game/`»:** desde R-02 el núcleo necesita valores de `content/balance/*.json`. Tal como está, el detector rechaza `import … from '../../content/…'`. Propuesta: los datos se cargan en `src/Client` y se pasan al núcleo como parámetros (el núcleo no importa JSON). Si se prefiere permitir `content/`, hay que enmendar AC-07.
- **VS-01** sigue abierta (Mario + William): A, 320 × 180 y tile 16, o B, 640 × 360 y tile 32. La implementación usa 640 × 360 y ancho hasta 800 de `display.json`. Ya dibuja el mundo a resolución lógica en una textura, como piden las dos propuestas. Con la A cambian los números de `display.json` y las filas de AC-10 (tabla de visual-style §2); con la B, sólo si se fija el ancho. Bloquea los casos de pantalla ancha de AC-03, AC-08 y AC-10.
- **VS-02** (escala < 1): sin definir. Ejemplo: una ventana de escritorio de 600 × 900 da ×0,938 fraccionaria.
- **VS-18:** 0,08 adoptado en `display.json`; falta anotarlo como cerrado en visual-style.
- ~~Dueño de `display.json`~~ **Resuelto (2026-12-05):** es del rol Desarrollo; el rol Visual aprueba los valores visuales (PLAN §2).
- **Manifest:** ¿añadir `"orientation": "landscape"`? La spec no lo pide e iOS lo ignora; se dejó fuera.
- **Harness §4** pedía fijar los mínimos de viewport antes de R-01; con D-04 se fijan dentro (AC-11). Señalarlo en la PR.
- **AGENTS.md («Comandos»):** pendiente de la PR `docs/` aparte (spec §Alcance). Los comandos ya están en README.

## Decisiones/seguimiento
- Siguiente receipt: R-02 (comandos, movimiento, colisión, bloqueo de gestos).
- R-03: shader *sharp-bilinear* analítico, límite de búfer con divisor entero, `assets/palette.json`.
