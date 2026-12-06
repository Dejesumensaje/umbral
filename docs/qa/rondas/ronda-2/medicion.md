# Medición de rendimiento — Ronda 2

> Ronda 3: fotogramas largos y perdidos, suelo de las consultas por pasada, lote sin vsync, partículas y niebla por medida, y guardado de la página. Ver [`ronda-3/medicion.md`](../ronda-3/medicion.md); donde los dos documentos difieran, vale el de la ronda 3.

> **Nada de este documento vale para AC-06.** La puerta de AC-06 (FPS medio ≥ 55 sin caídas de más de 1 s, [spec R-03](../../../specs/R-03-lectura-visual-luz.md)) es una medición hecha por una persona en el dispositivo **Primario** de [`dispositivos.md`](../../dispositivos.md), que sigue sin registrar (P-04). Las cifras de aquí salen de un portátil y de un render por software: sirven para comprobar que la herramienta mide y para comparar antes y después en el mismo equipo. AC-06 sigue **sin evidencia**.

Responde a los hallazgos RD-1, RD-2, RD-3, RD-8 y RD-10 de `ronda-1/rendimiento.md` (ese informe está en la rama `feat/R-03-camara-luz`, no en esta).

## 1. Qué hay

| Pieza | Dónde | Para qué |
|---|---|---|
| Sonda de coste | `src/Client/debug/perfProbe.ts` | Mide en el navegador. Sólo la cargan el gancho de captura y `medicion.html` |
| Resúmenes e informe | `src/Client/debug/perfReport.ts` | Lógica pura (percentiles, peor segundo, memoria, validez, piso más caro). Tests en `tests/unit/perfReport.test.ts` |
| Protocolo y textos | `content/capture/medicion.json` | Escenario, pisos, calidades, duración, umbral de fotograma largo, textos de la página y del JSON |
| Escenario de peor caso | `content/capture/escenarios.json` › `perf-peor-caso` | Todas las luces, cono y halo, Daniel caminando por `demoPath`, parpadeo sin reducir. Un test comprueba que sigue siéndolo |
| Captura de escritorio | `npm run capture -- --modos rendimiento` | Escribe `rendimiento.json` y `metricas.json › rendimiento` |
| Página para el móvil | `medicion.html` (se publica con el build) | La abre una persona en el dispositivo; enseña y exporta las cifras |
| Prueba de humo de la página | `scripts/capture/medicion-check.ts` | Comprueba en Chromium, a viewport de móvil, que la página funciona |

La medida recorre **los cinco pisos** (preajustes de atmósfera) y las dos calidades (`alta`, `baja`): diez medidas de 10 s de calentamiento + 60 s registrados, como pide `dispositivos.md` §3.

## 2. Qué mide cada cifra

| Cifra | Qué es | Qué no es |
|---|---|---|
| `cpuMs` | `performance.now()` alrededor de los pasos de simulación + `app.render` de cada fotograma: JS y envío de órdenes GL | No incluye GPU ni composición del navegador. El reloj del navegador salta de 0,1 en 0,1 ms (`relojResolucionMs`): por debajo de eso sólo vale la media |
| `gpuMs` | Consulta de tiempo de GPU (`EXT_disjoint_timer_query_webgl2`) alrededor de `app.render`, en uno de cada dos fotogramas | No incluye la composición ni la presentación en pantalla. Si el navegador no expone la extensión, no hay cifra (pasa con SwiftShader; en el móvil se sabrá al abrir la página) |
| `pasadas[]` | Por cada `renderer.render` del fotograma (albedo, bases, luz, composición, presentación): CPU, llamadas de dibujo y GPU con una consulta por pasada en los fotogramas alternos | `gpuSumaPasadasMs` sale mayor que `gpuMs`: cada consulta obliga a cerrar la pasada. Vale para el reparto entre pasadas, no como coste del fotograma |
| `sinVsyncMs` | Bucle cerrado de N fotogramas (simulación + render), cada uno terminado con `gl.finish()` y una lectura de 1 px. CPU + GPU sin esperar al refresco: es la respuesta a RD-1 cuando no hay consultas de GPU | Incluye el coste de sincronizar; no incluye composición ni presentación. `loteMsPorFotograma` es lo mismo con una sola sincronización al final |
| `fpsMedio`, `peorSegundo`, `intervaloRaf.pctLargos` | Sobre las marcas de `requestAnimationFrame`: FPS medio, la ventana de 1 s con menos fotogramas y el % de intervalos > 18,2 ms | El p50 del intervalo es el periodo del vsync, no el coste. En el portátil sólo dicen «no pierde fotogramas a 60 Hz» |
| `llamadasDeDibujo` | **Una sola definición (RD-8):** llamadas a `drawElements`/`drawArrays` dentro de `app.render` en cada fotograma del bucle medido. Mediana y máximo, y por pasada | Depende del límite de unidades de textura del equipo (`maxUnidadesDeTextura`); ver §5 |
| `memoria` | Texturas y render targets (estimación RGBA8 del juego y lectura de las texturas que gestiona Pixi) y, aparte, el **canvas físico** (RD-10): ancho × alto × 4 B por búfer, con uno, dos y tres búferes | No es lectura de la memoria de la GPU. Cuántos búferes reserva el compositor no se ve desde JS |
| `pisoMasCaro` | Piso con el `gpuMs.p50` más alto por calidad (o `sinVsyncMs.p50` si no hay GPU) y la diferencia relativa entre pisos | Si la diferencia es del orden del ruido, no hay piso más caro |
| `validez` | Para qué sirve cada cifra según el equipo. `decideAC06` es siempre `false` | La herramienta no da veredictos |

El umbral de 18,2 ms y la ventana de 1 s son las **propuestas** de QA (P-01, P-03). Están en `content/capture/medicion.json`, no en el código.

## 3. Cómo se ejecuta en escritorio

Node 24 (`.nvmrc`). El Chromium de Playwright tiene que estar ya instalado.

```sh
npm ci
npm run build
# Portátil con GPU (abre una ventana de Chromium; no la tapes ni la minimices). Enchufado: con batería baja el refresco cae a 30 Hz. Unos 13 min.
npm run capture -- --ronda 2 --perfil gpu --modos rendimiento
# Sin GPU (headless, SwiftShader): sólo comprueba que la sonda funciona.
npm run capture -- --ronda 2 --modos rendimiento
# Prueba corta: 2 pisos, 5 s.
npm run capture -- --ronda 2 --perfil gpu --modos rendimiento --pisos 1,5 --coste-s 5 --coste-n 100
```

Salida en `artifacts/ronda-2/` (`--out` cambia la carpeta): `rendimiento.json` con todo, y un resumen en `metricas.json › rendimiento` con las claves de la rúbrica (`frame`, `largos`, `draw_calls`, `texturas`). `npm run capture -- --ronda 2` sin `--modos` hace además fotos, hojas, legibilidad y parpadeo.

## 4. Cómo se ejecuta en el móvil

Lo hace una persona con el dispositivo en la mano.

1. Registra el dispositivo en `dispositivos.md` §2 (modelo, SO, navegador, resolución, DPR, refresco). Sin eso la medida no cuenta para nada.
2. Abre la preview de Netlify de la PR y añade `/medicion.html` a la dirección. Sin preview: en el portátil, `npm run build && npm run preview -- --host`, y en el móvil, en la misma wifi, `http://<IP-del-portátil>:4173/medicion.html`. Por `http` la pantalla puede apagarse sola y «Copiar JSON» puede fallar; «Descargar JSON» funciona.
3. Condiciones de `dispositivos.md` §3: horizontal, pantalla completa, sin otras pestañas, brillo al 50 %, batería ≥ 50 % sin cargar, ahorro de energía desactivado.
4. Comprueba la línea «GPU:». Si dice SwiftShader o llvmpipe, el navegador no usa la GPU: la medida no vale.
5. Escribe el modelo en «Dispositivo», marca la casilla si es el registrado como Primario y pulsa **Iniciar**. Son unos 12 min. No cambies de aplicación ni bloquees la pantalla: si la página pasa a segundo plano, el resultado lo avisa y hay que repetir.
6. Al acabar sale una tabla por piso y calidad: FPS medio, peor segundo, CPU y GPU en ms, bucle sin vsync, % de fotogramas largos y llamadas de dibujo. Pulsa **Descargar JSON** (o **Copiar JSON**) y guarda el archivo junto al receipt.
7. Anota a mano lo que la página no ve: temperatura al tacto, si el móvil avisó de calor, y el brillo real.

Para una prueba corta: `/medicion.html?s=10&pisos=1,5&calidades=alta`.

Límites que hay que conocer antes de leer el resultado:

- Daniel sigue un guion (`demoPath`), no lo mueve la persona. `dispositivos.md` §3 pide moverlo a mano por toda la sala con el contador de `/?debug`; esa lectura sigue siendo el protocolo acordado y esta página no la sustituye sin que QA lo decida.
- Los pisos se miden en orden. Con el móvil calentándose, los últimos pueden salir peor por temperatura y no por atmósfera. Para separar las dos cosas, repite con `?pisos=5,4,3,2,1`.
- 60 s por medida no bastan para decir «sostenido» (P-03 sigue abierta).
- La escena no tiene todavía partículas ni HUD.

## 5. Resultados de esta ejecución

Ejecutado el 2026-12-05 sobre el árbol `wip/R-03-medicion` (build `8030c56` más los cambios sin commit de esta sesión). Equipo: portátil Apple M5, 16 GB, macOS 27.2.1, Chromium 159.0.8154.6 de Playwright, ventana de 1280 × 720 a DPR 1. La máquina estaba compartida con otros agentes y **con batería (7 % al acabar)**. Escenario `perf-peor-caso`, 10 s de calentamiento + 60 s por medida, 5 pisos × 2 calidades. Sin partículas ni HUD (no existen todavía).

**Ninguna de estas cifras vale para AC-06.**

### 5.1 Comandos y estado

| Comando | Resultado |
|---|---|
| `npm run typecheck` | sin errores |
| `npm test` | 14 archivos, 164 tests, todos pasan |
| `npm run build` | correcto; `dist/index.html` y `dist/medicion.html` |
| `npm run capture -- --ronda 2` (perfil `ci`, todos los modos) | termina con `no disponible: 0`; `artifacts/ronda-2/` |
| `npm run capture -- --ronda 2 --perfil gpu --modos rendimiento --out artifacts/gpu` | termina con `no disponible: 0`; `artifacts/gpu/ronda-2/` |
| `node scripts/capture/medicion-check.ts` (844 × 390 a DPR 3, SwiftShader) | página correcta, sin errores de consola; ver §5.5 |

### 5.2 ANGLE Metal, Apple M5 (perfil `gpu`)

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Consultas de tiempo de GPU disponibles: 5400 emitidas y 5400 resueltas por medida, 0 descartadas.

| Piso | Calidad | cpuMs p50 / p95 | gpuMs p50 / p95 | sinVsyncMs p50 / p95 | Dibujos med. / máx. |
|---|---|---|---|---|---|
| 1 | alta | 1,60 / 2,20 | 0,72 / 0,97 | 0,50 / 2,20 | 10 / 10 |
| 1 | baja | 1,60 / 2,10 | 0,67 / 0,96 | 0,50 / 1,50 | 10 / 10 |
| 2 | alta | 1,40 / 2,00 | 0,71 / 1,01 | 0,60 / 1,60 | 10 / 10 |
| 2 | baja | 1,30 / 2,00 | 0,67 / 0,97 | 0,80 / 1,00 | 10 / 10 |
| 3 | alta | 0,50 / 1,90 | 0,70 / 0,99 | 0,50 / 1,50 | 10 / 10 |
| 3 | baja | 1,40 / 2,10 | 0,67 / 0,97 | 0,70 / 1,40 | 10 / 10 |
| 4 | alta | 0,40 / 1,80 | 0,70 / 1,00 | 0,90 / 1,20 | 10 / 10 |
| 4 | baja | 1,10 / 2,00 | 0,66 / 0,94 | 0,50 / 1,80 | 10 / 10 |
| 5 | alta | 0,60 / 1,90 | 0,70 / 1,02 | 0,60 / 2,00 | 10 / 10 |
| 5 | baja | 0,30 / 1,80 | 0,66 / 0,96 | 0,50 / 2,20 | 10 / 10 |

Por pasada (piso 1, calidad alta): GPU p50 / p95 en ms y llamadas de dibujo.

| Pasada | cpuMs media | gpuMs p50 / p95 | Dibujos |
|---|---|---|---|
| albedo | 0,18 | 0,40 / 0,72 | 1 |
| bases | 0,09 | 0,17 / 0,45 | 2 |
| luz | 0,09 | 0,09 / 0,41 | 4 |
| composición | 0,06 | 0,26 / 0,53 | 2 |
| presentación | 0,04 | 0,35 / 0,61 | 1 |

La suma de las pasadas da 1,33 ms de p50 frente a 0,72 ms del fotograma entero: las consultas por pasada inflan la cifra. Vale el reparto, no la suma.

Cómo leerlo:

- **El rAF de esta ejecución fue a 30 Hz, no a 60** (FPS medio 30,0; intervalo p50 33,3 ms; 100 % de intervalos > 18,2 ms; peor segundo 30, y 26 en una medida). Una repetición corta dio lo mismo. Una prueba de 4 s unos 25 min antes, con el mismo código, había ido a 60 Hz. La causa más probable es la batería baja (el navegador o el sistema limitan el refresco); no la confirmé. El coste por fotograma era de 1–2 ms, así que el juego no es la causa. Por eso las columnas de FPS no están en la tabla: en esta ejecución no dicen nada del juego. Es el caso que describe RD-1: el intervalo de rAF es el tope que pone el equipo, no el coste.
- `cpuMs` p50 baila entre 0,3 y 1,6 ms de una medida a otra con el mismo trabajo. Es ruido del equipo (compartido, con batería), no diferencia entre pisos.
- **Piso más caro: no hay.** `gpuMs.p50` va de 0,696 a 0,717 ms en alta (3 % de diferencia) y de 0,656 a 0,674 ms en baja (3 %). Es ruido: hoy la atmósfera sólo cambia valores de uniformes (`fog.density` es 0 en los cinco pisos y no hay partículas). La pregunta de AC-06 («el preajuste más caro») no tiene respuesta hasta que la atmósfera tenga coste propio, y habrá que repetirla en el móvil.
- `baja` cuesta un 5 % menos de GPU que `alta` en este equipo (0,67 frente a 0,71 ms). Coincide con RD-7: el nivel bajo actual es una variante del alto.

### 5.3 SwiftShader (perfil `ci`, headless)

Renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)`. Render por software: **los tiempos no valen**. Sirve para ver que la sonda corre sin GPU y qué pasa cuando no hay consultas de tiempo: `gpuMs` sale «no disponible» en las diez medidas y queda `sinVsyncMs`.

| Piso | Calidad | cpuMs p50 / p95 | gpuMs | sinVsyncMs p50 / p95 | FPS medio | Peor segundo | % > 18,2 ms | Dibujos med. / máx. |
|---|---|---|---|---|---|---|---|---|
| 1 | alta | 0,20 / 0,30 | n. d. | 11,70 / 16,60 | 59,8 | 50 | 0,2 | 9 / 9 |
| 1 | baja | 0,20 / 0,30 | n. d. | 12,60 / 18,90 | 59,3 | 45 | 0,9 | 9 / 9 |
| 2 | alta | 0,20 / 0,40 | n. d. | 12,90 / 18,10 | 59,4 | 45 | 0,8 | 9 / 9 |
| 2 | baja | 0,20 / 0,30 | n. d. | 11,50 / 12,30 | 59,6 | 48 | 0,3 | 9 / 9 |
| 3 | alta | 0,20 / 0,40 | n. d. | 13,90 / 19,50 | 59,5 | 45 | 0,6 | 9 / 9 |
| 3 | baja | 0,20 / 0,30 | n. d. | 11,60 / 12,60 | 59,9 | 58 | 0,1 | 9 / 9 |
| 4 | alta | 0,20 / 0,40 | n. d. | 13,90 / 19,10 | 58,9 | 20 | 1,1 | 9 / 9 |
| 4 | baja | 0,20 / 0,40 | n. d. | 13,50 / 21,30 | 59,6 | 51 | 0,6 | 9 / 9 |
| 5 | alta | 0,20 / 0,30 | n. d. | 12,00 / 13,10 | 59,5 | 37 | 0,4 | 9 / 9 |
| 5 | baja | 0,10 / 0,30 | n. d. | 13,50 / 17,90 | 59,8 | 47 | 0,3 | 9 / 9 |

Aquí `cpuMs` es bajo (0,2 ms) porque con SwiftShader el dibujo ocurre en otro hilo y `performance.now()` sólo ve el envío de órdenes; el coste real está en `sinVsyncMs` (12–14 ms). Es la razón por la que `cpuMs` solo no basta. Las caídas del peor segundo (hasta 20) son del render por software en una máquina ocupada.

### 5.4 Llamadas de dibujo y memoria

- **Llamadas de dibujo:** 10 con Metal y 9 con SwiftShader, mediana igual al máximo en las diez medidas de cada perfil. La diferencia está en la pasada de bases: 2 lotes con Metal (`MAX_TEXTURE_IMAGE_UNITS` = 16) y 1 con SwiftShader (32), porque cada silueta es una textura propia y Pixi parte el lote al llenar las unidades (RD-9). Esto explica parte de las cuatro cifras distintas de RD-8: la cuenta depende del equipo. El JSON guarda `maxUnidadesDeTextura` junto a la cuenta.
- **Memoria** (igual en los dos perfiles): texturas y render targets 6,50 MB por la estimación del juego y 6,24 MB por la lectura de Pixi; canvas físico 1280 × 720 = 3,52 MB por búfer (7,03 con dos, 10,55 con tres). Total 10,0 MB con un búfer y 17,1 MB con tres.
- **Proyección del canvas en móvil** (mismo juego, otro canvas): 2532 × 1170 (844 × 390 a DPR 3) = 11,30 MB por búfer, 33,90 MB con tres; 2402 × 1082 (915 × 412 a DPR 2,625) = 9,91 MB por búfer, 29,74 MB con tres. Con tres búferes el total rondaría 40 MB.

### 5.5 `medicion.html`

Abierta con `scripts/capture/medicion-check.ts` en Chromium headless (SwiftShader), viewport 844 × 390 a DPR 3 con tacto, pisos 1 y 5, 3 s por medida: carga, «Iniciar» responde al toque, hace las cuatro medidas, pinta la tabla, el enlace de descarga contiene el JSON y «Copiar JSON» lo deja en el portapapeles. Canvas físico informado: 2532 × 1170. Sin errores de consola ni de página. El driver emite un aviso «GPU stall due to ReadPixels» por medida: lo causa la lectura de 1 px con la que la sonda sincroniza la GPU, y es esperado.

**No se ha abierto en ningún móvil real.** Tampoco con el perfil `gpu` a viewport de móvil.

## 6. Decisiones que siguen siendo de las personas

- **P-04:** modelo del dispositivo Primario. Sin él no hay medición de AC-06.
- **P-01 / P-03:** umbral de FPS y definición de «sostenido». La herramienta usa 18,2 ms y ventana de 1 s porque son la propuesta vigente; se cambian en `content/capture/medicion.json`.
- **Protocolo:** si la página con guion puede sustituir a mover a Daniel a mano con el contador de `/?debug` (`dispositivos.md` §3), y si los 10 + 60 s por medida se mantienen cuando son diez medidas seguidas.
- **Nivel por defecto** de calidad (pregunta abierta de AC-06): la herramienta mide los dos.
- **Presupuestos** de draw calls y memoria (M14, M15): siguen como «propuesto» en la rúbrica.
- Si `medicion.html` debe publicarse en producción o sólo en las previews. Hoy sale en todos los builds.

## 7. Pendiente y seguimiento

No hecho o no verificado:

- Ninguna medida en un dispositivo real. No sé si Chrome en el Android que se elija expone `EXT_disjoint_timer_query_webgl2`; si no, la página da `sinVsyncMs` y no `gpuMs`.
- La ejecución con GPU fue a 30 Hz (§5.2). Hay que repetirla con el portátil enchufado y en reposo antes de usar sus columnas de FPS para nada.
- Una sola ejecución por perfil: no hay medida del ruido entre repeticiones.
- El bloqueo de pantalla (`wakeLock`) y el aviso de «página oculta» no se han probado en un móvil.
- `medicion-check.ts` no tiene test propio ni script en `package.json`.
- No se ha pasado una revisión independiente del código (la hace quien revise la PR).

Seguimiento, fuera del alcance de este encargo:

- RD-4, RD-5, RD-6, RD-7, RD-9 y RD-11 siguen abiertos (son del render).
- El gancho de captura y la sonda entran en el bundle del juego porque `src/Client/main.ts` importa `captureHook.ts` de forma estática (ya era así). Cargarlo con `import()` sólo con `?debug&capture=1` lo sacaría del arranque.
- `performance.now()` salta de 0,1 en 0,1 ms. Con aislamiento de origen (cabeceras COOP/COEP en Netlify) bajaría a 5 µs; es una decisión de despliegue.
- Cuando existan partículas, HUD y las salas de 30 × 17, hay que repetir todo: hoy la sala de muestra es la única.
- El modo antiguo de intervalos de rAF queda como `--modos raf` y ya no corre por defecto. Si nadie lo usa, se puede borrar junto con `startPerf`/`stopPerf`.
