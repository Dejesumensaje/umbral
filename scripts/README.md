# Herramientas de desarrollo (`scripts/`)

Se ejecutan con Node 24 (borrado de tipos nativo): `node scripts/…/x.ts`. Sólo usan `sharp` (E/S de imagen) y `playwright` (como librería). Toda la lógica de píxel vive en `scripts/assets/lib/` y se prueba en `tests/unit/tools/`.

| Herramienta | Qué hace | Ejemplo |
|---|---|---|
| `assets:pixelize` | Imagen fuente + JSON de recortes → PNG finales a rejilla y paleta (cuantizar y votar, alfa binario, limpieza, contorno opcional). | `npm run assets:pixelize -- assets/source/kit.json --out assets/source/out` |
| `assets:pack` | Carpeta de PNG → atlas determinista `assets/atlas/<nombre>.png` + `.json` (TexturePacker hash). | `npm run assets:pack -- assets/source/out kit-piso1 --anclas anclas.json` |
| `assets:check` | Verifica manifiesto ↔ archivos, celdas, paleta, alfa y atlas. Sale ≠ 0 si falla; sin manifiesto, sólo avisa. `--prod` rechaza `placeholder: true`. | `npm run assets:check -- --json artifacts/ronda-1/assets.json` |
| `assets:metrics` | Métricas de una captura PNG (paleta, colores únicos, oscuridad, luminancia, histograma, distancia a referencia, rejilla ×k). | `npm run assets:metrics -- captura.png --ref lamina.png --ref-rect 0,0,640,360 --k 4` |
| `scripts/assets/contact-sheet.ts` | N PNG → rejilla etiquetada. | `node scripts/assets/contact-sheet.ts a.png b.png --out hoja.png --cols 4` |
| `video:frames` | Frames PNG de un clip con `ffmpeg` (cadencia y recorte). | `npm run video:frames -- clip.mp4 --out tmp/f --fps 12 --crop 100,40,200,300` |
| `video:medir` | Mide ciclo de un personaje sobre fondo liso: caja, centroide, periodo, balanceo, zancada, fase de contacto. JSON para `content/balance/animacion-*.json`. | `npm run video:medir -- tmp/f --fps 12 --json tmp/ciclo.json` |
| `capture` | Evidencia con Playwright contra `window.__capture`: fotos, hojas, legibilidad, parpadeo y rendimiento → `artifacts/ronda-N/` + `metricas.json`. Sin `--url` arranca `vite preview` sobre `dist/` (ejecuta antes `npm run build`). | `npm run capture -- --ronda 2 --perfil gpu` |
| `capture --modos rendimiento` | Sonda de coste sobre el escenario `perf-peor-caso`, en cada piso y calidad: ms de CPU y de GPU por fotograma y por pasada, bucle sin vsync, llamadas de dibujo (mediana y máximo) y memoria con el canvas físico → `rendimiento.json` y `metricas.json › rendimiento`. Parámetros en `content/capture/medicion.json`; `--pisos`, `--calidades`, `--coste-s`, `--coste-n` los acortan. Qué mide y qué no: [`docs/qa/rondas/ronda-2/medicion.md`](../docs/qa/rondas/ronda-2/medicion.md). **Nada de esto vale para AC-06.** | `npm run capture -- --ronda 2 --perfil gpu --modos rendimiento` |
| `scripts/capture/medicion-check.ts` | Prueba de humo de `medicion.html` (la página de medición para el móvil): la abre a viewport de móvil, pulsa «Iniciar» y falla si hay errores de consola o faltan las cifras o la exportación. | `node scripts/capture/medicion-check.ts --pisos 1,5 --s 3` |
| `scripts/capture/contexto-check.ts` | Pérdida real del contexto WebGL en Chromium: dibuja varios escenarios en `alta` y `baja`, fuerza `WEBGL_lose_context.loseContext()` y `restoreContext()`, y falla si el contexto no vuelve, si hay errores de página o si algún escenario no sale idéntico al de antes (comprueba que `app.rebuildResources()` rehace el suelo horneado, los gradientes de `baja` y las siluetas). Escribe `artifacts/contexto-check/contexto-check.json`. | `node scripts/capture/contexto-check.ts --ciclos 2` |

El modo `raf` (intervalos de `requestAnimationFrame` con limitación de CPU, antes llamado `rendimiento`) ya no corre por defecto: a 60 Hz su p50 es el periodo del vsync, no el coste (RD-1). Se pide con `--modos raf` y escribe `metricas.json › rafConLimiteCpu`.

Prueba de `capture` sin el juego, con la página falsa: `npm run capture -- --url file://$PWD/scripts/capture/fixtures/page.html --ronda 0 --out /tmp/art --modos fotos,hojas,legibilidad,parpadeo,raf --perf-dur 2 --perf-warm 1 --parpadeo-s 10`.

## Formato del JSON de recortes (`assets:pixelize`)

```json
{ "fuente": "lamina.png",
  "salidas": [{ "id": "daniel_reposo", "rect": [10, 20, 128, 192], "celda": [32, 48],
                "ancla": [16, 44], "fondo": { "tolerancia": 24 }, "contorno": true, "k": 4, "limpiar": 1 }] }
```

`fondo: false` desactiva la eliminación de fondo; `contorno` admite un hex (por defecto `N0`); `k` fuerza el tamaño de píxel de la fuente (sólo informativo: la reducción usa el rectángulo y la celda).

## Contrato asumido de `window.__capture`

`ready` (bool o Promesa), `info()` (admite `dt`), `load(esc)`, `set(ajustes)`, `input(cmds)`, `step(n)`, `luma()` (número, o `{global, bloques}`), `pixels(capa)` (capas `final`, `scene`, `albedo`, `light` y, opcional, `base` —capa de bases, con la que `legibilidad` mide la silueta de Daniel—; cadena PNG/data URL, o `{width,height,data}` con `data` typed array, ArrayBuffer, array o base64 RGBA), `describe()` (`player|jugador`, `interactable|interactuable`, `exit|salida`, `tile`, opcional `muros|walls`; rectángulos `{x,y,w,h}` o `[x,y,w,h]`, en píxeles del búfer interno; desde la ronda 2 también `marca` —anillos, corchetes y caja de la marca de selección— y `senalSalida` —marco, panel y pictograma—, informativos), `startPerf()`/`stopPerf()` (array de ms, o `{frameTimes|frames|ms|dt}`). Para el modo `rendimiento`: `perf({calidad, segundos, calentamientoS, fotogramasSinVsync})` → datos crudos de la sonda (`PerfRaw`, `src/Client/debug/perfReport.ts`), y `set({floorGrade})` + `describe().floorGrade`. Si falta un método, el modo anota «no disponible» en `metricas.json › noDisponible` y sigue.
