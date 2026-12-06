# Informe — Accesibilidad y código — Ronda 2
**Veredicto:** rechazado (un bloqueante: A9 < 8 por la autoría falsa de 7 assets, AC-103)
**Build / commit:** `0f5dc4c` (`feat/R-03-camara-luz`, árbol `umbral-wt/render`, copiado a `/private/tmp/claude-501/critica-accesibilidad/arbol` para ejecutar)   **Comparado con:** ronda 1 (`6c243ae`)

Los IDs `AC-1xx` son hallazgos de este crítico, no los criterios de aceptación `AC-01…AC-11` de la spec.

## Comandos ejecutados por mí (en la copia, con el `node_modules` del árbol de render, Node 24.17.0)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | limpio (`tsconfig.json` y `tsconfig.game.json`, ambos `strict`) |
| `npm test` | 18 archivos, 239 tests, todos pasan (3,0 s). Ronda 1: 12 archivos, 108 tests |
| `npm run build` | OK; `dist/` con `index.html`, `medicion.html` y `particulas.html` |
| `node scripts/assets/check.ts` | `assets:check OK (132 assets)`, sale 0 |
| `node scripts/capture/contexto-check.ts --out …/contexto` | `OK: 16 comparaciones idénticas` (4 escenarios × `alta`/`baja` × 2 ciclos), perfil `ci` (SwiftShader) |

Comprobaciones propias, todas en `/private/tmp/claude-501/critica-accesibilidad/`:
- **Mutaciones** (`mutar.sh`, sobre una segunda copia `mut/`): 7 mutaciones de `flicker.ts`, todas detectadas por `flicker.test.ts`; 3 de `legibility.ts`/`boot.ts`, detectadas; manifiesto sin `author`, sin `license` o con `placeholder: false`, detectado por `assets-manifest.test.ts`; `rebuildResources()` vaciado, detectado por `contexto-check` (8 escenas con 178–58 059 píxeles distintos). **No detectadas por ningún test:** las tres mutaciones del cableado ajustes → render (AC-101) y la carga de ajustes al arrancar (`main.ts:57`).
- **Persistencia de punta a punta** (`scripts/persist.mjs`, Playwright sobre `vite preview` del build): con `?debug`, R y H guardan `{"version":1,"data":{"reduceFlicker":true,"highContrastInteractables":true,"quality":"alta"}}` en `umbral.settings`; tras recargar, el overlay dice «reducir parpadeo sí · contraste sí». Con `{{{` guardado arranca con valores por defecto. Sin `?debug` no hay overlay ni `window.__capture`; con `?debug&capture=1` en el build de producción `typeof window.__capture === "object"`; `/medicion.html` y `/particulas.html` responden 200.
- **Parpadeo medido en píxeles** (`scripts/flick.mjs` + `flick-an.mjs`): 1200 pasos (20 s) por caso, búfer interno 640×360, luminancia relativa lineal WCAG por bloques de 32×30. Cuento un cambio cuando un bloque varía ≥ 10 % de su base entre fotogramas consecutivos y un destello por cada par de cambios en 1 s.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| A1 | Parpadeo | 8 | = (8) |
| A2 | `Reducir parpadeo` | 8 | +4 (4) |
| A3 | Contraste reforzado | 8 | +1 (7) |
| A4 | Contraste de texto | 8 | = (8) |
| A5 | Núcleo puro | 9 | = (9) |
| A6 | Números de juego y textos | 7 | +1 (6) |
| A7 | Dependencias | 8 | = (8) |
| A8 | TypeScript y tests | 6 | = (6) |
| A9 | Manifiesto | 7 | −1 (8) |

### Por criterio (resumen con evidencia)

**A1 — 8.** Por construcción, y probado: `flicker.ts:54` recorta el episodio a `maxEpisodeS`, `:75` recorta la caída reducida a 2 s y `:102` fuerza ranura ≥ 1/`maxFlashesPerS`. El veto existe (`flicker.ts:90-151`), lo avanza `app.ts:145` y lo consume `LightPass.ts:195`. Tests (`flicker.test.ts`): 240 semillas, pares WCAG, parámetros estropeados (`episodeMaxS 5`, `slotS 0.1`, `durationS 5`) y veto con 200 casos; las 7 mutaciones que probé fallan. En píxeles, mi medida da: modo normal con 2 episodios en 20 s, el más largo de 0,57 s, como mucho 1 destello/s, el peor bloque en `emergency-flicker.interno.png` (288,60,32,30) entre 0,220 y 0,180; veto (`emergency-flicker-veto`): rango 0,0006, sin cambios. Lo que impide el 9: `metricas.json › parpadeo` no ve el parpadeo (AC-102); con `Reducir parpadeo` el veto deja terminar la caída en curso durante una transición (AC-106); y `temblorLuz` es una variación continua sin tope de episodio, hoy sólo en `particulas.html` (AC-108).

**A2 — 8.** Efecto medible: con `reduceFlicker` el peor bloque varía 0,220 → 0,195, con pendiente máxima de 0,081/s y ningún cambio ≥ 10 % entre fotogramas. Hay 45 píxeles sueltos con Δ ≥ 0,1 en algún fotograma, por el cruce de bandas del tramado y por las partículas; no forman un destello de área. El ajuste persiste: lo comprobé de punta a punta (arriba) y está probado con almacenamiento falso (`ajustes.test.ts:58-87`). AC-1 queda corregido. Sigue sin haber forma de activarlo fuera de `?debug` (AC-2, decisión humana).

**A3 — 8.** `legibility.ts:75-92`: el contraste reforzado añade un tercer anillo (contorno–selección–contorno), separa más los corchetes, sube la baliza de 0,4 a 0,6 y pulsa los corchetes (apagados con `reduceFlicker`, `:120-124`). En escala de grises (recorte ×8 de (112,150,64,50) en `high-contrast.interno.png`, `high-contrast-pulso-bajo.interno.png` y `worst-case-dark-piso-1.interno.png`) el interactuable se identifica por el anillo claro entre dos contornos oscuros y los corchetes, también con el pulso en su mínimo. Defecto menor: la diferencia entre el modo normal y el reforzado es de 1 px de anillo y 1 px de hueco; el modo normal ya cumple casi lo mismo.

**A4 — 8.** Aviso sin WebGL `#f2f0ea` sobre `#14161c`: 15,87:1, con test (`ajustes.test.ts:100-112`). «Gira el dispositivo» (`#d8dbe2` sobre `#0b0d12`): 14,02:1, calculado y sin test. No hay más texto de UI en el juego.

**A5 — 9.** `src/Game/**`, incluidos `flicker.ts`, `particles.ts`, `danielAnim.ts`, `rig.ts` y `Settings.ts`: sin `pixi.js`, `Render`, `Client`, `document`, `window`, `globalThis`, `localStorage`, `performance`, `navigator`, `Math.random`, `Date.now` ni `import(`. Sólo importa módulos propios. `legibility.ts` está en `src/Render/` y es puro (sólo tipos de `config.ts`). El hueco de AC-12 sigue: añadí a `rng.ts` `(globalThis as unknown as {performance:…}).performance.now()` y `…localStorage`, y pasaron tanto `boundaries.test.ts` como `tsc -p tsconfig.game.json`.

**A6 — 7.** AC-7 corregido: el anillo, la señal y el pulso están en `ui.json`, y `CompositePass.ts:137-201` y `captureHook.ts:96-99` los leen por `legibility.ts`. Siguen fuera de `content/`:
- texto visible `index.html:20` «Gira el dispositivo» (el mismo texto ya existe en `content/capture/medicion.json:76` para la página de medición);
- colores fuera de paleta: `index.html:9,12`, `createRenderer.ts:27` y, **nuevos en esta ronda**, `noWebglNotice.ts:4` `#f2f0ea`/`#14161c`, cuando la paleta tiene N8 (texto principal de UI) y N1 (fondo de paneles) para ese papel;
- `room.ts:127`, pisos 1..5 fijos (AC-10);
- `rig.ts:85,130,136,155`, franja de sombra del torso de 3 px y desplazamientos de 3 px (menor, arte del sustituto).

Shaders nuevos (`vignette.frag`, `fog.frag`, `particle.*`): sólo constantes de algoritmo (Bayer, hash, LUMA, lacunaridad 2,03, guardas de 0,1). Valores de juego: ninguno. `CompositePass.ts:146` usa `i < 4` en vez de `MAX_BEACONS` (trivial).

**A7 — 8.** Ejecución: sólo `pixi.js 8.23.0`. Desarrollo: `sharp`, `playwright` y `@types/node`, los tres admitidos por el ADR-002 aceptado en `main`. Pero **la rama no contiene `main`** (`git merge-base --is-ancestor origin/main HEAD` → no; 27 commits por detrás) y trae su propio `docs/adr/ADR-002-herramientas-de-desarrollo.md` en estado «Propuesto», con otro nombre que el aceptado (`ADR-002-herramientas-y-generacion.md`). Frente al ADR aceptado hay conflictos de desarrollo (AC-105), no de ejecución.

**A8 — 6.** Mejora clara: AC-4 y AC-5 quedan corregidos y el manifiesto real entra en `npm test`. Las pruebas de lógica pura son sólidas y fallan si se rompen. Pero ninguna prueba automática une el ajuste con la pantalla (AC-101), la medida de píxel de la captura no detecta el parpadeo (AC-102) y la rama sigue sin CI (AC-6 parcial). Encaja en el ancla 6: cumple en lo fácil (lógica) y falla en lo difícil (integración).

**A9 — 7.** Las 132 entradas tienen `author`, `license` («Pendiente (harness §4)») y `placeholder: true`. No hay huérfanos fuera de `assets/source/`. El test falla si falta cualquiera de los tres campos. Pero 7 entradas declaran un autor que no es el real (AC-103) y 15 citan como fuente scripts que git ignora (AC-104). **Juicio pedido sobre las 7 piezas redibujadas:** no es correcto. `assets/source/kit/ronda-2.procedencia.json:2-3` dice que son «dibujo por código del agente constructor (Claude Fable 5.2) … sin servicio de generación» y que «el campo author del manifiesto no se ha cambiado». El manifiesto (`manifest.json:712, 736, 868, 952, 1072, 1084, 1342`) sigue diciendo «Generación asistida (google/nano-banana-2.1) dirigida por William». La licencia de estas piezas se decidirá con un dato falso: entrarían en el lote de «imágenes generadas» del ADR-002 sin serlo. Es un registro de procedencia erróneo, no un detalle de redacción.

## Hallazgos
| ID | Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|---|
| AC-103 | A9 / AC-07: autor falso en 7 assets | bloqueante | `assets/manifest.json:712` (cajas), `:736` (fregona), `:868` (columna), `:952` (muro_tapa), `:1072` (suelo_madera), `:1084` (suelo_moqueta), `:1342` (sombra_retroceso): `author` «Generación asistida (google/nano-banana-2.1)…»; `assets/source/kit/ronda-2.procedencia.json:3` dice que son dibujo por código y que el campo no se cambió | Cambiar `author` de esas 7 entradas a «Dibujo por código del agente constructor (Claude Fable 5.2), ronda 2 de R-03; referencia visual `assets/source/refs/arquitectura/lobby-albedo-plano.jpg`» (lo firma Visual) |
| AC-101 | A8 / A1 / A2: el cableado ajuste → luz no tiene ningún test | mayor | Tres mutaciones pasan los 239 tests: `LightPass.ts:195` con `reduceFlicker` → `false`; `LightPass.ts:195` con `frame.flickerSuppressed` → `false`; `app.ts:205` `flickerSuppressed: false`. También `main.ts:57` sin `store.load()`. Y la captura no lo detectaría (AC-102) | Sacar el cálculo de `LightPass.ts:195` a una función pura en `src/Render/` (p. ej. `lightIntensity(def, frame, cfg)`) que use `LightPass`, y testearla con `settings.reduceFlicker` y `flickerSuppressed` verdaderos y falsos, más un test de `App.frame()` que compruebe que `flickerSuppressed` sigue a `flickerVetoRequested` |
| AC-102 | A1 / M8–M9: la medida de parpadeo en píxeles no ve el parpadeo y da «ok» | menor | `artifacts/ronda-2/metricas.json › parpadeo.emergency-flicker`: 0 transiciones, 0 episodios, `veredicto.ok: true`; `episodio_max 0`, `destellos_s 0` (ronda 1: 0,40 y 2). Mi medida con bloques de 32×30: el bloque (288,60,32,30) de `emergency-flicker.interno.png` baja de 0,220 a 0,180 en 2 episodios (máx. 0,57 s). La media global varía 0,001 y los 3×2 bloques de `captureHook.ts:247-266` lo diluyen bajo el umbral de 0,02 (`capture.ts:221`) | En `modoParpadeo` (`capture.ts:219-247`), medir la región de 64×64 centrada en la luz `seekFlicker.light` (posición desde `describe()`) y que el caso sin `reduceFlicker` falle si detecta 0 episodios (fallo cerrado). Va con MV-10 |
| AC-104 | A9: la fuente de 15 assets no está en git | menor | `manifest.json:1183,1195…` `source` «artifacts/tools/kit-vigia-caminar.mjs» (8 entradas) y «artifacts/tools/r2-kit-props.mjs» (7, vía `ronda-2.procedencia.json:2`); `.gitignore:43` ignora `artifacts/` (`git check-ignore` lo confirma) | Versionar `r2-kit-props.mjs`, `r2-lib.mjs` y `kit-vigia-caminar.mjs` en `assets/source/tools/` y apuntar `source` ahí |
| AC-105 | A7: la rama choca con el ADR-002 aceptado | menor | ADR-002 de `main` (PR #8): «El build de producción y `npm test` no las necesitan», «versión exacta», «no entra ninguna herramienta de vídeo». En la rama: `tests/unit/tools/assets-manifest.test.ts:5` → `scripts/assets/lib/verify.ts:8` → `png.ts` → `sharp`; `package.json` `"@types/node": "^24.19.4"`; `scripts/video/` y `video:frames`/`video:medir` (con `ffmpeg`); y un segundo ADR-002 «Propuesto» con otro nombre | Al rebasar sobre `main`: borrar `ADR-002-herramientas-de-desarrollo.md` de la rama y pedir a Mario una enmienda del ADR-002 aceptado que admita `sharp` en `npm test` (lo exige el test del manifiesto de AC-6) y diga qué pasa con `scripts/video/` |
| AC-106 | A1: con `Reducir parpadeo`, la caída suave puede coincidir con una transición | menor | `flicker.ts:149` (en modo reducido el veto sólo entra con todas las luces en su base); `flicker.test.ts:236-253` lo fija como comportamiento (entrada hasta `t0 + n·2 s`). GDD §4.4 línea 84: «nunca coincide con … una transición» | En `stepFlickerVeto`, modo reducido: al pedirse el veto, llevar la luz a su base con pendiente ≤ `flashDelta/abruptS` (0,4/s; con `depth` 0,2 son ≤ 0,5 s) en vez de esperar al final de la caída; o que la spec diga que la caída suave no cuenta como parpadeo |
| AC-107 | AC-15 / A6: páginas de QA en el build de producción sin decisión escrita | menor | `vite.config.ts:20-26` mete `particulas.html` y `medicion.html` en `rolldownOptions.input`; `vite preview` las sirve con 200; `medicion.ts:82` instala `window.__capture` sin `?debug`. Ni la spec ni `docs/` deciden publicarlas | Condicionar esas dos entradas a una variable de build (`UMBRAL_QA_PAGES=1` o `vite build --mode qa`) y anotar en la spec si la preview de Netlify las publica para la medición de Mario (RD-3) |
| AC-108 | A1: `temblorLuz` es una variación continua sin tope de episodio | menor | `content/atmosphere/efectos.json:77` (piso 2: amplitud 0,25 a 2,5 Hz; 0,2 Hz en reducido); `particles.ts:404-408`; hoy sólo lo usa `particulasDemo.ts:165` | Antes de llevarlo al juego, que la spec decida si el temblor del televisor cuenta como parpadeo; si cuenta, envolverlo en episodios ≤ `maxEpisodeS` con el mismo veto que `flicker.ts` |
| AC-109 | A8: trazabilidad, tests etiquetados con el AC equivocado | menor | `tests/unit/render/legibility.test.ts:1,126` citan «AC-06» para la señal de salida; AC-06 es el umbral de FPS | Cambiar la etiqueta a AC-01 (lectura de la salida) |

Fix único para A6 < 8: mover «Gira el dispositivo» de `index.html:20` a `content/text/sistema.json` (clave `girar`) e inyectarlo desde `main.ts`, como ya se hace con `noWebgl`. Los colores van con AC-8.

### Estado de los hallazgos de la ronda 1
| ID | Estado | Cifra / evidencia |
|---|---|---|
| AC-1 persistencia | **corregido** | Probado de punta a punta (recarga con «reducir parpadeo sí · contraste sí»; con datos corruptos, valores por defecto); `ajustes.test.ts:58-87`; clave `umbral.settings`, versión 1 en `content/balance/settings.json` |
| AC-2 control fuera de `?debug` | **sigue abierto** (decisión humana) | `main.ts:110-126`: sólo teclas con `?debug`. La spec no da AC-04/AC-05 por cerrados: no hay marca de cierre y no existe `docs/receipts/R-03/` |
| AC-3 veto en transición | **corregido** (con AC-106 como resto) | `flicker.ts:90-151`, `app.ts:95-99,145,205`, `LightPass.ts:195`; 200 casos por modo en `flicker.test.ts:213-253`; en píxeles, `emergency-flicker-veto` con rango de bloque 0,0006. No hay quien pida el veto (R-06): sólo el gancho de captura |
| AC-4 semillas y parámetros | **corregido** | 240 semillas (`flicker.test.ts:101-126`), parámetros estropeados (`:139-172`), pares WCAG (`:70-78`); las 7 mutaciones de `flicker.ts` fallan |
| AC-5 tests de AC-01/05/11 | **corregido** (en lógica) | `legibility.test.ts` (balizas, marca, señal), `sin-webgl.test.ts` (aviso, motivo, error al crear); las mutaciones fallan. Sin test de píxel ni de cableado: AC-101 |
| AC-6 manifiesto en `npm test`; CI | **parcial** | Manifiesto real dentro de `npm test` (`assets-manifest.test.ts`, mutaciones detectadas). Sin `.github/workflows` en la rama; `main` ya trae `ci.yml` (typecheck, test, build), que correrá al rebasar. Choca con el ADR-002 (AC-105) |
| AC-7 medidas en `ui.json` | **corregido** | `ui.json › selection`, `exitSign`; `legibility.ts:75-117`; `captureHook.ts:96-99`. Resto trivial: `CompositePass.ts:146` `i < 4` |
| AC-8 colores fuera de paleta | **sigue abierto, y crece** | `index.html:9,12`; `createRenderer.ts:27`; nuevo: `noWebglNotice.ts:4` (`#f2f0ea`, `#14161c`, no están en `palette.json`; N8 `#E6E2D8` sobre N1 `#161921` da 13,58:1) |
| AC-9 textos en duro | **parcial** | Aviso sin WebGL en `content/text/sistema.json`; «Gira el dispositivo» sigue en `index.html:20` |
| AC-10 pisos fijos | **sigue abierto** | `room.ts:127` |
| AC-11 balizas de salida | **parcial** | `frameBeacons` lanza si hay > 4 (`legibility.ts:61`), pero `RoomView.ts:237` sólo toma la primera `exit`: una segunda salida queda sin señal ni baliza, sin aviso |
| AC-12 detector de fronteras | **sigue abierto** | Fuga con `globalThis` aceptada por test y typecheck (mutación arriba) |
| AC-13 ADR-002, `ffmpeg`, `msedge` | **sigue abierto** | ADR-002 aceptado en `main` pero la rama no lo contiene; `launch.ts:73` `channel: "msedge"`; `frames.ts` usa `ffmpeg`. Ver AC-105 |
| AC-14 fallos silenciosos en scripts | **sigue abierto** | `capture.ts:262,286,295,307,368,420,458` `.catch(() => undefined)`; `:368` puede medir «reforzado» sin haberlo activado |
| AC-15 `debug` en producción | **sigue abierto** | `main.ts:6` importa `captureHook` de forma estática; `window.__capture` existe en el build con `?debug&capture=1`; la sonda (`fotogramasSinVsync`, `EXT_disjoint_timer_query`) va en `viewportDom-*.js`, precargado por `index.html` |
| AC-16 referencias fuera del manifiesto | **sigue abierto** | 15 `.jpg` en `assets/source/refs` (versionados, no llegan a `dist/`) sin autor ni licencia en el manifiesto |

## Regresiones
- **A9: 8 → 7** (AC-103: en esta ronda entran 7 piezas con autor falso).
- **`metricas.json › parpadeo`: `episodio_max` 0,40 → 0 y `destellos_s` 2 → 0.** La cifra baja, pero no es una mejora: la medida dejó de ver el parpadeo (0 episodios en modo normal con `veredicto.ok`, AC-102). Mi medida por bloques: 0,57 s y 1 destello/s.
- Ninguna otra nota baja. `npm test` pasa de 108 a 239 tests.

## Lo que no pude verificar
- **Móvil real:** ni brillo al 50 %, ni Safari iOS en modo privado (que `localStorage` lance o no persista), ni GPU real. `contexto-check` y mis medidas de parpadeo corrieron en Chromium sin cabeza (SwiftShader).
- **CI en Linux:** que `npm ci` + `npm test` instale el binario de `sharp` en `ubuntu-24.04` con el `ci.yml` de `main`. La rama no está rebasada y no lo ejecuté.
- **Área WCAG del destello:** sólo medí luminancia por bloques de 32×30 en el búfer interno, no el área de 341×256 px a la distancia de visión de WCAG 2.3.1. Mis cifras son una cota prudente, no la definición formal.
- **AC-2:** si el control visible de los ajustes es de R-03 o de otra receipt (VS-15), sin decidir.
- **Clips v4 de Daniel** (`daniel-caminar*.recortes.json`): si se generaron después del ADR-002, que congela la generación de vídeo. Es procedencia del área de Kit y de FAL; no lo comprobé.
- **`sustitutos: llave`:** el overlay indica que el sprite del interactuable `llave` sale del sustituto procedural porque falta en el atlas. No es de mi criterio y no lo seguí.
