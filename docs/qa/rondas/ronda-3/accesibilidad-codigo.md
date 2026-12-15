# Informe — Accesibilidad y código — Ronda 3
**Veredicto:** aprobado con hallazgos (sin bloqueantes; A8 = 7)
**Build / commit:** `8681388` (`feat/R-03-camara-luz`, árbol `umbral-wt/render`, copiado sin `.git` a `/private/tmp/claude-501/critica-r3-accesibilidad/arbol` para ejecutar)   **Comparado con:** ronda 2 (`0f5dc4c`)

Los IDs `AC-1xx`/`AC-2xx` son hallazgos de este crítico, no los criterios de aceptación `AC-01…AC-11` de la spec.

## Comandos ejecutados por mí (en la copia, con el `node_modules` del árbol de render, Node 24.17.0)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | limpio (`tsconfig.json` y `tsconfig.game.json`, `strict`) |
| `npm test` | 20 archivos, 280 tests, todos pasan (6,3 s). Ronda 2: 18 archivos, 239 tests |
| `npm run build` | OK; `dist/` con `index.html`, `medicion.html` y `particulas.html` |
| `node scripts/assets/check.ts` | `assets:check OK (132 assets)`, sale 0 |
| `node scripts/capture/contexto-check.ts --out …/contexto` | `OK: 16 comparaciones idénticas tras perder y recuperar el contexto`, perfil `ci` (SwiftShader) |
| `node scripts/capture/capture.ts --ronda 3 --modos parpadeo --out …/cap-base` | reproduce `artifacts/ronda-3/metricas.json › parpadeo` cifra a cifra |

Comprobaciones propias, todas en `/private/tmp/claude-501/critica-r3-accesibilidad/` (scripts en `scripts/`):
- **Procedencia reproducida** (`repro/`, `scripts/cmp.mjs`): ejecuté `assets/source/tools/r2-kit-props.mjs`, `r3-columna.mjs` (sobre la columna de la ronda 2) y `r3-daniel-lampara.mjs` (sobre `assets/sprites/daniel/` de `0f5dc4c`). Las 28 piezas que declaran esos scripts (6 de la ronda 2, `columna` en sus dos pasos, 17 celdas `daniel_caminar_lampara_*`, `daniel_lampara_e`, `_o` y `_s`) salen **idénticas byte a byte** a las del repo. Las 21 piezas que cambian entre `0f5dc4c` y `8681388` son exactamente esas 20 celdas de Daniel y `columna`.
- **Mutaciones** (`scripts/mutar.mjs` + `mutaciones.json`, sobre la copia `mut/`), resultado de `npm test`:

| # | Mutación | ¿La detecta `npm test`? |
|---|---|---|
| M1 | `LightPass.intensityOf` pasa `reduceFlicker: false` | no (sí la detecta la captura, ver abajo) |
| M2 | `LightPass.intensityOf` ignora el veto | no (ni la captura) |
| M3 | `roomLightIntensity` ignora `reduceFlicker` | sí |
| M4 | `roomLightIntensity` ignora el veto | sí |
| M5 | `App.frame()` entrega `NO_FLICKER_VETO` | sí |
| M6 | `App.step()` ignora `flickerVetoRequested` | sí |
| M7 | `App.step()` llama a `stepFlickerVeto` con `reduceFlicker` falso | **no** |
| M8 | `main.ts` no carga los ajustes guardados | no |
| M9 | `main.ts` no guarda al pulsar R | no |
| M10 | veto en reducido: salto a la base en vez de rampa | sí |
| M11 | rampa del veto ×3 | sí |
| M12 | `selectionPulse` ignora `reduceFlicker` | sí |
| M13 | `globalThis.localStorage` dentro de `src/Game/Systems/rng.ts` | **no** (AC-12) |
| M14 | `import "pixi.js"` dentro de `src/Game` | sí |

- **El arnés de captura frente a builds mutados** (`mc-*/`, modo `parpadeo`): con `lowIntensity: 1` (la luz no parpadea), `emergency-flicker` sale `veredicto.ok: false` («la región de la luz no registra ningún episodio»); con M1, los dos casos reducidos salen `ok: false` («con Reducir parpadeo hay transiciones bruscas», 2 transiciones en `zonaLuz`). En los dos casos `capture.ts` **termina con código 0**.
- **Persistencia y tolerancia a fallo** (`scripts/e2e.mjs`, Playwright sobre `vite preview` del build): R y H guardan `{"version":1,"data":{"reduceFlicker":true,"highContrastInteractables":true,"quality":"alta"}}`; tras recargar, «reducir parpadeo sí · contraste sí»; con `{{{` guardado, valores por defecto. Con `localStorage` que lanza al acceder y con `setItem` que lanza (cuota): el juego arranca, R cambia el ajuste en memoria y no hay errores de página. En vertical (390×844) el aviso dice «Gira el dispositivo» (texto de `content/text/sistema.json`), `#d8dbe2` sobre `#0b0d12`, canvas oculto. `medicion.html` con `localStorage` bloqueado: termina la medida, `puedeGuardar: false` y muestra el aviso «no deja guardar»; con `requestFullscreen` que lanza de forma síncrona: termina, `pantallaCompleta: false`, guarda y lo recupera al recargar. Sin `?debug` no hay overlay ni `__capture`; con `?debug&capture=1` en producción, `typeof window.__capture === "object"`; `/medicion.html` y `/particulas.html` responden 200.
- **Parpadeo en píxeles** (`scripts/flick.mjs` + `flick-an.mjs`, el mismo método de la ronda 2): 1200 pasos (20 s), búfer interno 640×360, luminancia relativa WCAG lineal por bloques de 32×30.
- **Rampa del veto con el detector del propio proyecto**: 200 semillas, veto pedido en el fondo de la caída suave, `abruptTransitions` con `p.limits` de `light.json` sin tocar.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| A1 | Parpadeo | 8 | = (8) |
| A2 | `Reducir parpadeo` | 8 | = (8) |
| A3 | Contraste reforzado | 8 | = (8) |
| A4 | Contraste de texto | 8 | = (8) |
| A5 | Núcleo puro | 9 | = (9) |
| A6 | Números de juego y textos | 8 | +1 (7) |
| A7 | Dependencias | 8 | = (8) |
| A8 | TypeScript y tests | 7 | +1 (6) |
| A9 | Manifiesto | 8 | +1 (7) |

### Por criterio (resumen con evidencia)

**A1 — 8.** El arnés ya ve el parpadeo: en `metricas.json › parpadeo.emergency-flicker.zonaLuz` hay 2 episodios, el más largo de 0,40 s, 2 transiciones/s como máximo y una variación del 42 % (0,1087–0,1873) en la región de 64×64 de la luz. Además falla cerrado (AC-102). Mi medida por bloques da 2 episodios, el más largo de 0,57 s y 1 destello/s como máximo. El peor bloque, (288,0,32,30) de `emergency-flicker.interno.png`, baja de 0,154 a 0,045. Con veto (`emergency-flicker-veto`) el rango del peor bloque es 0,0008. El veto en modo reducido ya no espera al final de la caída: sube a la base por una rampa (AC-106). Pero esa rampa va justo en el límite de «brusco» y el test lo tapa (AC-201). `temblorLuz` sigue sin tope de episodio (AC-108). Por eso no subo a 9.

**A2 — 8.** Con `Reducir parpadeo`, el peor bloque, (288,60,32,30), varía entre 0,2023 y 0,1569 con una pendiente máxima de 0,155/s. Ningún cambio entre fotogramas llega al 10 % y el episodio más largo dura 1,43 s (≤ 2 s). Hay hasta 53 píxeles sueltos con Δ ≥ 0,1 en un fotograma (45 en la ronda 2), del cruce de bandas del tramado: no forman un destello de área. El ajuste persiste y aguanta un almacenamiento roto (arriba). Sigue sin control fuera de `?debug` (AC-2, decisión humana).

**A3 — 8.** En escala de grises (recorte ×8 de (124,160,48,40) de `high-contrast-pulso-bajo.interno.png`) el interactuable se identifica por el marco claro entre contornos oscuros y por los corchetes, también con el pulso en su mínimo. En la fila y = 181 de los dos modos, el anillo (L 0,683) da 13,6:1 frente al contorno contiguo (L 0,004). En modo normal (`worst-case-dark-piso-1.interno.png`) da 7,1:1 frente al suelo exterior (L 0,053), y 7,5:1 con brillo al 50 % simulado. Sigue el defecto menor de la ronda 2: los dos modos se diferencian poco.

**A4 — 8.** Sin cambios en el texto del juego. «Gira el dispositivo», `#d8dbe2` sobre `#0b0d12`: 14,0:1. Aviso sin WebGL: 15,87:1, con test. La página de QA `medicion.html` tiene texto `#e8e8e8` sobre panel `#0b0d12` al 93 % y botón `#fff` sobre `#2d5a8a` (7,1:1).

**A5 — 9.** `src/Game/**` no tiene `pixi`, `document`, `window`, `globalThis`, `localStorage`, `performance`, `navigator`, `Math.random`, `Date.now` ni `import(`. Los módulos nuevos de la ronda (`lightIntensity.ts`, `presentFraction.ts`, las funciones de contraste de `legibility.ts`) están en `src/Render/` y son puros. El hueco AC-12 sigue: la mutación M13 pasa test y typecheck.

**A6 — 8.** AC-9 queda corregido: `index.html:20` ya no lleva texto y `main.ts:25` lo toma de `content/text/sistema.json › girarDispositivo`. Los textos de `medicion.html` están en `content/capture/medicion.json`. Los módulos nuevos sólo traen constantes de algoritmo: `INTEGER_EPS`, la bisección de 40 pasos y el término 0,05 de WCAG en `legibility.ts`, el muestreo a 3–5 px de `composite.frag:268` (comentado) y los bits de banderas de `RoomView.ts:64,70`. Los valores de la línea de contacto y de la rampa están en `light.json`. Quedan defectos menores: colores fuera de paleta (AC-8: `index.html:9` `#d8dbe2`, `noWebglNotice.ts:4`, y los de `medicion.html`, aunque es página de QA), `room.ts:150` con pisos 1..5 fijos (AC-10) y `medicion.ts:136` `|| 640` / `|| 360` en vez de `display.internalWidth/Height` como hace `main.ts`.

**A7 — 8.** Ejecución: sólo `pixi.js 8.23.0`. `package.json` no cambia desde la ronda 2. La rama sigue 27 commits por detrás de `origin/main` y trae su propio `ADR-002-herramientas-de-desarrollo.md` «Propuesto» (AC-105). Los scripts versionados en `assets/source/tools/` no tienen red, claves ni rutas absolutas. `extraer-frames.swift` (AVFoundation, sólo macOS) es una herramienta de procedencia, no una dependencia del proyecto.

**A8 — 7.** Mejora clara: AC-101 se corrige en lo esencial con `roomLightIntensity` y el test de `App` (M3–M6 detectadas), AC-102 se corrige en la medida y AC-109 en la etiqueta. Pero quedan huecos de integración en el mismo punto que AC-101 debía cerrar:
- M7 pasa los 280 tests y, en modo reducido, produce un salto de 0,199 en un fotograma en 4 de 200 casos (AC-202);
- M2 no la detecta ni `npm test` ni la captura;
- un veredicto fallido de la captura sale con código 0 (AC-203);
- el test de la rampa relaja `abruptS` para pasar (AC-201);
- sigue sin CI en la rama (AC-6).

Fix único para subir a 8: el de AC-202.

**A9 — 8.** AC-103 queda corregido: las 7 piezas (`manifest.json:718, 742, 874, 958, 1078, 1090, 1348`) dicen «Dibujo por código del agente constructor (Claude), dirigido por la sesión de Mario» y apuntan a `assets/source/tools/r2-kit-props.mjs`. Las 21 piezas tocadas en esta ronda declaran el origen real («fotogramas de clips… recompuestos por código», o «generación asistida…; W3 de la cara pasado a D3 por código»), y lo comprobé regenerándolas byte a byte. AC-104 también queda corregido: ninguna `source` del manifiesto apunta ya a `artifacts/` y los 20 scripts están versionados. Los clips de origen existen en `origin/fuentes/R-03-generacion` (`video/v4/daniel-*.mp4`, `video/v3/vigia-lado-v2.mp4`). Quedan dos defectos menores: los `fuente` de cinco archivos de recortes salen del repositorio (AC-204), y las 15 referencias de `assets/source/refs` siguen fuera del manifiesto (AC-16).

## Hallazgos
| ID | Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|---|
| AC-201 | A1 / A8: la rampa del veto en modo reducido va justo en el umbral de «brusco» y el test lo relaja | menor | `light.json:139` `vetoRampPerS: 0.4` = `flashDelta / abruptS` (0,1 / 0,25). Con `abruptTransitions(l, dt, p.limits)` sin tocar, el veto pedido en el fondo de la caída da una transición brusca en **200 de 200** semillas, a 1/60 y a 1/240 (sin veto: 0 de 200, pendiente máxima 0,314/s). `flicker.test.ts:256` pasa porque usa `abruptS: p.limits.abruptS - dt` | Bajar `vetoRampPerS` a 0,3 (≤ π·depth/durationS ≈ 0,314: la rampa no supera la pendiente del propio modo reducido; la base se alcanza en 0,67 s) y probar con `p.limits` tal cual en `flicker.test.ts:256` |
| AC-202 | A8: el argumento `reduceFlicker` de `App.step → stepFlickerVeto` no tiene test | menor | Mutación M7 (`app.ts:148`, `this.settings.reduceFlicker` → `false`): los 280 tests pasan. Con esa mutación, un veto de 0,1 s pedido al empezar la caída suave se suelta a mitad de ella. En 4 de 200 semillas la luz salta 0,199 en un fotograma con `Reducir parpadeo` activo, justo el cambio brusco que el modo prohíbe | En `tests/unit/render/lightIntensity.test.ts` (bloque `App`, línea 61), añadir para `reduceFlicker: true` un veto corto (0,1 s) pedido al inicio de la caída. Paso a paso, comprobar que `roomLightIntensity(emergency, a.frame(1), p)` no cambia más de `max(vetoRampPerS, π·depth/durationS)·dt + ε` entre pasos |
| AC-203 | A1 / A8: la captura no mide el veto en el tiempo y un veredicto fallido no cambia el código de salida | menor | Mutación M2 (`LightPass.ts:194`, el veto no llega a la luz): no la detectan `npm test` ni la captura, porque `modoParpadeo` (`capture.ts:281-285`) no tiene caso de veto y `emergency-flicker-veto` es sólo una foto. Con la luz sin parpadeo o con M1, `veredicto.ok: false` pero `capture.ts` sale con 0 (`main().catch` es la única salida ≠ 0, `capture.ts:577`) | En `modoParpadeo`, añadir los casos `emergency-flicker-veto` (normal y reducido) con veredicto «0 transiciones en `zonaLuz`», y poner `process.exitCode = 1` si algún `veredicto.ok` es falso |
| AC-204 | A9: el `fuente` de cinco archivos de recortes sale del repositorio | menor | `assets/source/kit/daniel-caminar.recortes.json:2` y `daniel-caminar-lampara.recortes.json:2`: `"../../../../render/artifacts/ronda-2/kit-daniel/mosaico-daniel.png"`. `daniel-vistas-r2.recortes.json:2` y `daniel-vistas-lampara-r2.recortes.json:2`: `"../../../../render/artifacts/fal/…"`. Las cuatro rutas suben por encima de la raíz del repo hasta un árbol hermano llamado `render`. `daniel-vistas.recortes.json:2`: `"../../../artifacts/fal/tanda-2/…"`, que queda dentro del repo pero en `artifacts/`, ignorado por git. `ronda-3.procedencia.json:45` dice «sin rutas absolutas de máquina», pero estas dependen de la disposición de los worktrees | Sustituir esos `fuente` por la ruta dentro del repo que escribe `generar.mjs` (`artifacts/ronda-2/kit-daniel/mosaico-daniel.png`) más una nota «se regenera con `assets/source/tools/generar.mjs` desde `fuentes/R-03-generacion:video/v4/`» (lo firma Kit) |

### Estado de los hallazgos de las rondas 1 y 2
| ID | Estado | Cifra / evidencia |
|---|---|---|
| AC-2 control fuera de `?debug` | **sigue abierto** (decisión humana, VS-15) | `main.ts:113-126`: sólo teclas con `?debug` |
| AC-6 manifiesto en `npm test`; CI | **parcial** | Manifiesto dentro de `npm test`. `.github/` sólo tiene `pull_request_template.md`; sin workflow en la rama (la `ci.yml` de `main` llegará con el rebase) |
| AC-8 colores fuera de paleta | **sigue abierto** | `index.html:9` `#d8dbe2`; `noWebglNotice.ts:4` `#f2f0ea`/`#14161c` (fuera de `palette.json`). `#0b0d12` y el overlay `#e6e2d8`/`rgba(22,25,33)` sí son de paleta. Nuevos, en página de QA: `medicion.html` `#e8e8e8`, `#2d5a8a`, `#c9a227`, `#1a1d24` |
| AC-9 textos en duro | **corregido** | `index.html:20` vacío; `main.ts:25` ← `sistema.json › girarDispositivo`; comprobado en vertical |
| AC-10 pisos fijos | **sigue abierto** | `room.ts:150` «floor fuera de 1..5» |
| AC-11 balizas de salida | **parcial, sin cambios** | `RoomView.ts:243` toma sólo la primera `exit` |
| AC-12 detector de fronteras | **sigue abierto** | M13 (`globalThis.localStorage` en `rng.ts`) pasa `boundaries.test.ts` y typecheck |
| AC-13 `ffmpeg`, `msedge` | **sigue abierto** | `launch.ts:73` `channel: "msedge"`; `scripts/video/frames.ts:36` `ffmpeg` |
| AC-14 fallos silenciosos en scripts | **sigue abierto, y crece** | 7 `.catch(() => undefined)` en `capture.ts` (`:337, 361, 370, 382, 448, 500, 538`); `:448` puede medir «reforzado» sin activarlo. Además, veredicto de parpadeo fallido con código de salida 0 (AC-203) |
| AC-15 `debug` en producción | **sigue abierto** | `main.ts:7` importa `captureHook` de forma estática; `__capture` existe en el build con `?debug&capture=1` |
| AC-16 referencias fuera del manifiesto | **sigue abierto** | 15 `.jpg` versionados en `assets/source/refs`, 0 entradas en el manifiesto |
| AC-101 cableado ajuste → luz sin test | **corregido en lo esencial; queda AC-202** | `src/Render/lightIntensity.ts` (lo usa `LightPass.ts:194` en las dos calidades), `lightIntensity.test.ts` con test de `App` sin GPU; M3–M6 detectadas. Quedan sin cubrir el pegamento de `LightPass` (M1 la ve la captura; M2 nada), `App.step` (M7) y `main.ts` (M8, M9; cubiertos por mi prueba de punta a punta, no por un test) |
| AC-102 la medida de parpadeo no lo ve | **corregido** (con AC-203 como resto) | `capture.ts:219-230` mide 64×64 sobre la luz; `zonaLuz`: 2 episodios, 0,40 s, 2/s; fallo cerrado en `:301-305`, comprobado con la luz sin parpadeo (`ok: false`). La señal sólo queda en el JSON (exit 0) |
| AC-103 autor falso en 7 assets | **corregido** | `manifest.json:718…1348`; regeneradas byte a byte con `r2-kit-props.mjs` |
| AC-104 fuente de 15 assets fuera de git | **corregido** (resto en AC-204) | 0 `source` con `artifacts/`; 20 scripts en `assets/source/tools/`; `ronda-2.procedencia.json` y `kit-2.procedencia.json` apuntan ahí |
| AC-105 rama sin rebasar sobre ADR-002 | **sigue abierto** (personas) | `git merge-base --is-ancestor origin/main HEAD` → no; 27 commits por detrás; `ADR-002-herramientas-de-desarrollo.md` «Propuesto» frente a `ADR-002-herramientas-y-generacion.md` aceptado en `main` |
| AC-106 veto en reducido deja terminar la caída | **parcial** | `flicker.ts` `vetoedFlickerIntensity`: el veto entra al pedirse y la luz sube por una rampa (≤ 0,5 s, sin salto: paso máximo 0,005 por fotograma). La rampa está en el umbral (AC-201) |
| AC-107 páginas de QA en producción | **sigue abierto** (personas) | `vite.config.ts` mantiene las tres entradas; `medicion.html` y `particulas.html` responden 200; `medicion.ts:150` instala `__capture` sin `?debug` |
| AC-108 `temblorLuz` sin tope | **sigue abierto** (personas) | `particles.ts:404-408`; sólo lo usa `particulasDemo.ts:165` |
| AC-109 test etiquetado AC-06 | **corregido** | `legibility.test.ts:1,154` dicen AC-01 |

## Regresiones
- **`metricas.json › parpadeo.episodio_max` 0 → 0,40 s y `destellos_s` 0 → 2.** Las cifras suben, pero no es un empeoramiento: en la ronda 2 la medida no veía el parpadeo (AC-102) y ahora sí. Siguen dentro de M8 (≤ 2 s) y M9 (≤ 3/s). Mi medida por bloques, con el mismo método en las dos rondas, da 0,57 s y 1 destello/s en las dos.
- Con `Reducir parpadeo`, los píxeles sueltos con Δ ≥ 0,1 en un fotograma pasan de 45 a 53 (cruce de bandas del tramado; no forman un destello de área). Está dentro del ruido.
- Ninguna nota baja.

## Lo que no pude verificar
- **Móvil real:** ni brillo al 50 % (sólo simulado), ni GPU real, ni Safari iOS. En particular, que el modo privado de Safari se comporte como mi simulación de `localStorage` que lanza, ni la rama `webkitRequestFullscreen` de `medicion.ts:116-118`: allí devuelve `true` sin comprobar que la pantalla completa entró, así que en un Safari antiguo podría faltar el aviso `sinPantallaCompleta`. La captura y mis medidas corrieron en Chromium sin cabeza (SwiftShader).
- **CI en Linux:** que `npm ci` + `npm test` instale `sharp` en el runner con la `ci.yml` de `main`. La rama no está rebasada.
- **Área WCAG del destello:** mido luminancia por bloques de 32×30 del búfer interno, no el área de 341×256 px a la distancia de visión de WCAG 2.3.1. Es una cota prudente.
- **Cadena completa de las piezas de vídeo:** comprobé que los clips existen en `origin/fuentes/R-03-generacion` y regeneré byte a byte la recomposición de la ronda 3. No regeneré el mosaico ni la pixelización de los fotogramas originales (`generar.mjs` + `pixelize`), porque el mosaico no está en git (AC-204).
- **La rampa del veto en píxeles:** el gancho de captura no deja pedir el veto a mitad de una caída (`load` lo activa antes de buscar el instante), así que sólo la verifiqué en la lógica y en el test de `App`, no en la imagen.
- **AC-2:** si el control visible de los ajustes es de R-03 o de otra receipt (VS-15), sin decidir.
