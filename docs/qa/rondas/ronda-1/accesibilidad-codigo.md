# Informe — Accesibilidad y código — Ronda 1
**Veredicto:** aprobado con hallazgos (sin bloqueantes; A2, A6 y A8 por debajo de 8)
**Build / commit:** `6c243ae` (instantánea `/Users/dejesumensaje/Developer/umbral-wt/critica`)   **Comparado con:** ninguna (ronda 1)

Comandos ejecutados por mí: `npm run typecheck` (tsc `tsconfig.json` y `tsconfig.game.json`, limpio), `npm test` (12 archivos, 108 tests, todos pasan), `npm run assets:check` (OK, 66 assets). Además, un script mío en `/tmp/qa-flick/run.mjs` que muestrea el parpadeo en 300 semillas × 120 s a 240 Hz: máximo 6 cambios en una ventana de 1 s (3 destellos) y cadena continua más larga 1,15 s.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| A1 | Parpadeo | 8 | n/a |
| A2 | `Reducir parpadeo` | 4 | n/a |
| A3 | Contraste reforzado | 7 | n/a |
| A4 | Contraste de texto | 8 | n/a |
| A5 | Núcleo puro | 9 | n/a |
| A6 | Números de juego y textos | 6 | n/a |
| A7 | Dependencias | 8 | n/a |
| A8 | TypeScript y tests | 6 | n/a |
| A9 | Manifiesto | 8 | n/a |

## Comprobaciones mínimas (resumen con evidencia)

**1. Frontera del núcleo.** `tests/unit/boundaries.test.ts:8-18` lista imports de `pixi.js`, `Render/`, `Client/` y las palabras `document`/`window` tras quitar comentarios; `:33-40` prueba el detector con 6 casos y falla de verdad si se añade un import. Además `tsconfig.game.json:5,12,15` compila `src/Game` sin lib DOM, con `types: []` y con `pixi.js` redirigido a un `.d.ts` vacío: segunda barrera real. Huecos del test (no del typecheck): no detecta `globalThis`, `navigator`, `localStorage`, `performance` ni imports dinámicos con variable (`:10-11`); el quitado de comentarios `//` puede borrar texto tras una cadena con `//` (`:10`). Ningún `src/Game/**` viola hoy (el test pasa). Nota: `src/Game/Presentation/demo.ts` y `scriptedPath.ts` son andamiaje de la sala de muestra dentro del núcleo; ADR-001 no lo impide, pero no son reglas de juego.

**2. Literales numéricos y hex en `src/`.**
Legítimos (matemáticas, índices, hash, GL):
- `src/Game/Systems/rng.ts:5-25` constantes del hash; `src/Render/world/AtlasTileSource.ts:42` y `ProceduralTileSource.ts:76` primos de hash espacial (duplicados; menor).
- `src/Game/Systems/visibility.ts:106,110,152,159,171` épsilon y 2π; `camera.ts:35-36,79-82` y `rig.ts:64,68` medio/2π.
- `src/Render/passes/quad.ts:9-11`, `*Pass.ts` inicializadores de uniformes (0/1), `CompositePass.ts:81` cuatro balizas, `LightMeshes.ts:14` `MAX_VERTS = 2048` (límite técnico), `Pipeline.ts`/`RoomView.ts` `* 2`, `* 4` (bytes).
- Shaders: matriz Bayer 4×4 (`composite.frag:35`), `LUMA` (`:30`), constantes de hash (`:40-41`), épsilon (`:53`).
No legítimos (deberían ir a `content/` o `assets/palette.json`):
- `src/Render/createRenderer.ts:27` `backgroundColor: 0x0b0d12` (es N0 de la paleta; usar `pal("N0")`). Mismo hex en `index.html:9` y `:10` (`#0b0d12`), más `#d8dbe2` (`:9`), `#e6e2d8` y `rgba(22,25,33,0.92)` (`:11`): ninguno en `assets/palette.json`.
- `src/Render/passes/CompositePass.ts:147-150` caja del anillo de selección `cx-10, cy-7, 20, 14`; `:152-154` márgenes 1/2/4/5/8/10 según contraste; `:158-170` glifo de la señal de salida 14×10 con coordenadas fijas; `:190` longitud de esquina `k = 3`. Son geometría de arte pero fijan el tamaño del interactuable y de la salida, que el GDD trata como legibilidad. Van a `content/balance/ui.json`.
- `src/Client/debug/captureHook.ts:66` caja de interactuable/salida `-10, -8, 20, 16` (no coincide con la de `CompositePass.ts:149-150`, 20×14), `:72` caja de Daniel `-16, -44, 32, 48`, `:117` ventana de búsqueda `120` s, `:119` factor `0.9`. Duplican datos que ya están en `animacion-daniel.json` y `ui.json`; la medición de legibilidad depende de ellos.
- `src/Game/Content/room.ts:90` `floor` entre 1 y 5 (número de pisos fijo en código; `app.ts:81` ya lo deriva de las atmósferas).
- `src/Render/passes/CompositePass.ts:126` `% 997` (módulo de la semilla de grano): legítimo.
- `src/Render/world/ProceduralTileSource.ts:76-205`, `RoomView.ts:128-146`: píxeles de arte de relleno (`placeholder`) con ids de paleta; aceptable mientras sea andamiaje, pero 130 líneas de arte en TypeScript no son datos (menor).

**3. Parpadeo (`src/Game/Systems/flicker.ts`).**
- Episodio ≤ 2 s por construcción: `flicker.ts:54` `min(episodeMaxS, maxEpisodeS, room)`; `light.json` `maxEpisodeS 2.0`.
- ≤ 3 destellos/s por construcción: `flicker.ts:93` ranura = `max(slotS, 1/maxFlashesPerS)`, un destello por ranura; con `slotS 0.45` son ≤ 2,2 destellos/s sostenidos y 3 en el peor caso de ventana (mi barrido de 300 semillas: 6 cambios = 3 destellos, en el límite exacto, no por encima).
- Márgenes de 0,5 s a cada lado del ciclo (`:53,57`): entre episodios hay ≥ 1 s de base.
- `reduceFlicker`: `:86-91` sustituye los escalones por una caída en coseno de `depth 0.3` durante `durationS 3.0` (pendiente máx. ≈ 0,31/s frente a `flashDelta/abruptS = 0,4/s`). Dura 3 s, más que los 2 s del episodio: no es un destello, pero conviene decirlo en la spec. También congela el grano (`CompositePass.ts:126`) y apaga el pulso de selección (`:144`). No afecta a otras fuentes de variación (halo/cono no parpadean).
- «Nunca en transición ni con input crítico» (GDD §4.4, línea 84): **no existe ningún mecanismo ni test**. El parpadeo es sólo función del tiempo; no hay entrada para suprimirlo en cambios de sala, ni en el momento de una interacción. Hoy no hay transiciones ni input de juego, pero la garantía no está.
- Tests (`tests/unit/render/flicker.test.ts`): 5 semillas fijas (`:8`), 60 s, a 240 Hz (`:6-7`). Prueban topes del JSON (`:17-22`), episodios (`:25-34`), ventana de 1 s (`:36-47`), modo reducido sin transiciones bruscas (`:49-54`) y determinismo (`:57`). No cubren otra semilla, otros parámetros (si alguien sube `episodeMaxS` a 5 o baja `slotS`, el código lo recorta, pero ningún test lo ejerce), ni el cruce de ciclos con semillas adversas, ni el valor real de render (`flickerSeed 7331` de la sala está en la lista, bien). La prueba de ≤ 3/s cuenta cambios ≥ 0,1 entre muestras consecutivas, no destellos WCAG por pares; es equivalente aquí (onda cuadrada) pero no es la métrica de M9.

**4. `Settings` (`src/Game/Settings.ts`).** Nombres `reduceFlicker` y `highContrastInteractables` coinciden con el contrato de la spec (línea 43); `quality: "alta" | "baja"` coincide con la enmienda. **Sin persistencia**: `Settings.ts:1-2` lo aplaza a «ronda 2»; ningún `localStorage` en `src/`. La spec (línea 43 y caso límite línea 66) exige que persistan. Además no hay cómo activarlos fuera de `?debug`: `main.ts:85-94` ata `R`, `H`, `K` sólo con `debug` y sin menú. Un jugador no puede encender «Reducir parpadeo» en la versión publicada. Contraste reforzado: `CompositePass.ts:144-154` dibuja anillo + esquinas + contorno exterior oscuro extra (`hc`) y un pulso de opacidad de 1,6 s (`ui.json`); por forma y movimiento, no sólo color (AC-05 por lectura de código; no lo vi renderizado). Sin test que lo demuestre. El pulso se apaga con `reduceFlicker`, pero el anillo y las esquinas se quedan: bien.

**5. Dependencias (`package.json`).** Runtime: sólo `pixi.js 8.23.0` (ADR-001). Dev: `typescript`, `vite`, `vitest` (ADR-001), `@types/node`, `sharp`, `playwright` (ADR-002, que sigue **Propuesto**, `ADR-002:3`). `video:frames` exige `ffmpeg` del sistema (`scripts/video/frames.ts:36`) y no está en ningún ADR. `@types/node` va con `^` y el resto exacto (menor). `engines.node >=24` frente a `.nvmrc` `24`: coherente.

**6. Textos y título.** El título antiguo no aparece en `src/`, `scripts/`, `tests/`, `content/`, `assets/`, `index.html`, `package.json`, `README.md` (grep sin resultados). Sí aparece en `AGENTS.md`, `docs/harness.md` y docs de diseño, como aviso o histórico: correcto. Textos visibles en duro: `index.html:22` «Gira el dispositivo» y `:23` «Este juego necesita WebGL. Prueba con otro navegador o dispositivo.»; `src/Client/main.ts:72-74` rótulos del overlay de depuración («calidad», «reducir parpadeo», «L lámpara · …»). No existe `content/` de textos; hay que crearlo (el aviso de WebGL es un AC, el overlay es sólo `?debug`). Los ids de luz en `main.ts:25-26` (`aplique-recepcion`, `emergencia-salida`) y de sala `app.ts:27,67` son datos de la sala de muestra metidos en el cliente.

**7. Cobertura de AC (spec R-03).**
| AC | Prueba automática |
|---|---|
| AC-01 (legibilidad en oscuro) | Ninguna. Sólo medición por captura (`scripts/capture/legibility.ts`), sin test de umbral |
| AC-02 (cámara) | `camera.test.ts:9-25` sí |
| AC-03 | `flicker.test.ts` sí (con los límites vistos) |
| AC-04 | `flicker.test.ts:49-54` sí |
| AC-05 (contraste reforzado) | Ninguna |
| AC-06 (FPS) | Ninguna (humana, fuera de ronda) |
| AC-07 (manifiesto) | Sólo `npm run assets:check` a mano; `npm test` no lo ejecuta (`tests/unit/tools/assets-atlas-check.test.ts` prueba la librería, no el manifiesto real) |
| AC-08 (paleta 100 %) | Igual que AC-07 |
| AC-09 (rejilla) | Ninguna fuera de `scripts/assets/lib/grid.ts` y su test de librería |
| AC-10 (grises) | Ninguna (revisión humana) |
| AC-11 (sin WebGL) | Ninguna; `createRenderer.ts:30-38` lanza y `main.ts:36-40` muestra el aviso, sin test ni captura |
No hay `.github/workflows`, ni `netlify.toml`, ni `tests/integration` en la instantánea: nada ejecuta `npm test` ni `typecheck` en CI.

**8. `scripts/`.**
- Errores tragados: `scripts/capture/capture.ts:252,276,285,297,306,345,379` (`.catch(() => undefined)`) devuelven undefined y el modo sigue; `safe()` (`:80-91`) los anota en `noDisponible`, pero los `.catch` internos no. Una medición fallida puede salir como métrica ausente y no como fallo.
- `scripts/capture/capture.ts:385-390` y `scripts/assets/metrics.ts:17-22`: si la paleta no carga, `catch {}` deja `palette = undefined` sin aviso; M1 se omite en silencio.
- `scripts/assets/check.ts`: «sin manifiesto, sólo avisa» (README): si falta `assets/manifest.json` el verificador sale con 0 (falla abierta en CI).
- Rutas absolutas: `scripts/capture/launch.ts:30` y `:47-50` fijan `~/Library/Caches/ms-playwright` y rutas `chrome-mac-*`/`chrome-linux`: en Linux de CI `cacheDir` apunta a un directorio inexistente (no rompe: Playwright por defecto va primero), pero `launch.ts:73` intenta `channel: "msedge"` como último recurso, ajeno a ADR-002. No hay rutas `/Users/…` en el código.
- Red: ningún script descarga. `capture.ts:55-62` usa `fetch` sólo a `127.0.0.1` (vite preview). `README` documenta `npx playwright install chromium` como paso previo (ADR-002 lo reconoce).
- CI: `capture` necesita GPU/Chromium y `dist/`; el perfil `ci` es headless. Nada lo conecta a un job. Sin `process.exit` fuera de los `main().catch` (correcto).

## Hallazgos
| ID | Métrica / criterio | Severidad | Evidencia | Qué se pide | ¿Persiste en la v2? |
|---|---|---|---|---|---|
| AC-1 | A2 persistencia de ajustes | mayor | `src/Game/Settings.ts:1-2`; ningún `localStorage` en `src/`; spec línea 43 y 66 | Adaptador de storage en `src/Client/` que lea/escriba `{reduceFlicker, highContrastInteractables, quality}` (validado, valores por defecto si falta o está corrupto) y test con storage falso. Propuesto: clave `umbral.settings.v1` | probable |
| AC-2 | A2 ajustes inalcanzables | mayor | `src/Client/main.ts:85-94` (teclas sólo con `?debug`) | Control visible y accesible para `Reducir parpadeo` y contraste reforzado fuera de `?debug`; si es de otra receipt, anotarlo en la spec y no dar AC-04/AC-05 por cerrados | probable |
| AC-3 | A1 «nunca en transición ni con input crítico» sin implementar ni probar | mayor | `src/Game/Systems/flicker.ts:82-101` sólo depende de `t`; GDD §4.4 línea 84 | Añadir a `flickerIntensity` (o a su llamador en `LightPass.ts:66-68`) una entrada `suppress: boolean`; test que la fuerce durante una transición de sala e interacción. Hasta entonces dejarlo como riesgo abierto en la spec | probable |
| AC-4 | A8 tests de parpadeo sólo con 5 semillas y parámetros fijos | menor | `tests/unit/render/flicker.test.ts:8,5` | Barrer ≥ 200 semillas (mi script lo hace en < 5 s) y un caso con parámetros del JSON estropeados (`episodeMaxS 5`, `slotS 0.1`) para probar el recorte; medir destellos WCAG por pares | probable |
| AC-5 | A8 sin test de contraste reforzado ni de legibilidad (AC-01, AC-05, AC-11) | mayor | `tests/` (sin `AC-01`, `AC-05`, `AC-11`); `grep AC-` sólo en `flicker.test.ts:16`, `camera.test.ts:9` | Test unitario de la lógica pura de balizas (mínimos de luz ≥ `ambientMin`, `minLightHighContrast > minLight`) y test de `main.ts` con `createRenderer` que lanza, comprobando que `#no-webgl` queda visible | probable |
| AC-6 | A8 `npm test` no ejecuta `assets:check` y no hay CI | mayor | `package.json` scripts `test`; `.github/` sólo `pull_request_template.md`; sin workflows | Workflow que corra `typecheck`, `test`, `assets:check` en cada PR; o un test que lea el manifiesto real y lo valide (AC-07, AC-08) | probable |
| AC-7 | A6 números de arte del anillo/salida en el código | mayor | `CompositePass.ts:147-170,190`; `captureHook.ts:66,72,117,119` | Mover tamaños del anillo, márgenes, esquinas y glifo de salida a `content/balance/ui.json`; que `captureHook.describe()` los lea (hoy 20×16 frente a 20×14 y 32×48 sueltos) | incierto (`CompositePass.ts` y `captureHook.ts` se reescriben) |
| AC-8 | A6 colores fuera de la paleta en código/HTML | menor | `createRenderer.ts:27`; `index.html:9,10,11` | Usar `pal("N0")` y, en CSS, variables generadas desde `assets/palette.json`; añadir `#d8dbe2`/`#e6e2d8` a la paleta o sustituirlos por ids existentes | probable (`createRenderer.ts`, `index.html` no están en la reescritura) |
| AC-9 | A6 textos visibles en duro | menor | `index.html:22-23`; `main.ts:72-74` | Crear `content/ui/es.json` con los avisos (el de WebGL cubre AC-11) e inyectarlos al arrancar | probable |
| AC-10 | A6 número de pisos fijo en el validador | menor | `src/Game/Content/room.ts:90` | Pasar el número de pisos como parámetro de `parseRoom` (viene de `atmospheres.length`) | incierto (`room.ts` se reescribe) |
| AC-11 | Exit siempre iluminado: sólo 4 balizas, el resto se descarta sin aviso | menor | `CompositePass.ts:81-91` (`put` ignora si `bi` pasa de 4); `composite.frag` `uBeacon0..3` | Con 3+ salidas la quinta baliza se pierde (AGENTS.md: la oscuridad nunca oculta la salida). Subir el tope o lanzar error al construir la sala | incierto |
| AC-12 | A5 detector de fronteras incompleto | menor | `tests/unit/boundaries.test.ts:10-16` | Añadir `globalThis`, `navigator`, `localStorage`, `requestAnimationFrame`, `performance` y `import(` con variable; no quitar `//` dentro de cadenas | probable |
| AC-13 | A7 ADR-002 sin aceptar; `ffmpeg` y `msedge` fuera de ADR | menor | `docs/adr/ADR-002-…:3`; `scripts/video/frames.ts:36`; `scripts/capture/launch.ts:73` | Que Mario acepte el ADR y que añada `ffmpeg` (herramienta local) y quite el `channel: "msedge"`, o los documente | probable |
| AC-14 | Scripts: fallos silenciosos | menor | `capture.ts:252,276,285,297,306,345,385-390`; `metrics.ts:17-22`; `check.ts` sin manifiesto sale 0 | Con `--ci`, que una paleta ilegible o un manifiesto ausente salga ≠ 0; que los `.catch` internos escriban en `noDisponible` | probable (`scripts/` persiste; `captureHook.ts` cambia pero el contrato `__capture` no) |
| AC-15 | A6/A9 `debug` en el bundle de producción | menor | `main.ts:5,96` importa `captureHook` (y `escenarios.json`) estático; `?debug` activa teclas y overlay en producción | Carga dinámica (`import()`) detrás de `import.meta.env.DEV` o de una variable de build | incierto (`captureHook.ts` se reescribe) |
| AC-16 | A9 fuentes de referencia en `assets/source/refs` fuera del manifiesto | menor | `assets/source/refs/**/*.jpg`; `assets/source/refs/LOCK.md` | Confirmar que no se publican (no están en `dist`) y documentar autor/licencia de las referencias, o excluirlas del criterio | probable |

## Regresiones
Ninguna (ronda 1: no hay valores anteriores).

## Lo que no pude verificar
- Parpadeo real en pantalla (M8/M9 sobre píxeles renderizados): sólo la envolvente de `flickerIntensity`, no la luminancia del canvas. No ejecuté `npm run capture` (necesita Chromium con GPU y `dist/`).
- AC-05 renderizado (forma/contorno sin color) y AC-01 en la sala más oscura: lo leí en `CompositePass.ts`, no lo vi en una captura.
- A4 (M7): el único texto de UI son los dos avisos de `index.html` y el overlay de depuración; calculé a mano ≈ 14:1 para `#d8dbe2` sobre `#0b0d12`, sin medirlo en pantalla. No hay otro texto.
- Comportamiento de `scripts/` en CI de Linux: sólo lectura; no los ejecuté salvo `assets:check`.
- `npm ls` marca los paquetes de `node_modules` como `extraneous` enlazados a `../../umbral-render/node_modules`: el árbol de dependencias real es de otro worktree; no comprobé que `package-lock.json` coincida.
- Si la segunda pasada corrige alguno de estos puntos: miré el commit `6c243ae`; las columnas «persiste» son estimaciones.
