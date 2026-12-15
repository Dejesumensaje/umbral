# Informe — Rendimiento — Ronda 1
**Veredicto:** aprobado con hallazgos (sin bloqueantes por la regla de §5: ninguna cifra de portátil puede bloquear; hay 3 `mayor` y la prueba de AC-06 en el móvil sigue sin hacerse)
**Build / commit:** `6c243ae` (artefactos `artifacts/ronda-1/render-v2/rendimiento.json` y `artifacts/ronda-1/metricas.json`; árbol `/Users/dejesumensaje/Developer/umbral-render`, HEAD `25b9d41`)   **Comparado con:** ninguna (ronda 1)

Lo que ejecuté yo: `npm run build` (limpio, 162 ms, gzip por archivo con `gzip -9`) y un microbench mío de `visibilityPolygon` + `bleedPolygon` sobre `content/rooms/muestra-lobby.json` (`/tmp/rdbench/b.mjs`, Node 24, Apple M5, con otros agentes activos). No repetí `npm run capture`: el análisis estático bastaba y la máquina estaba compartida.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| P1 | Tiempo de fotograma | 4 | n/a |
| P2 | Fotogramas largos | 5 | n/a |
| P3 | Draw calls | 7 | n/a |
| P4 | Memoria de texturas | 7 | n/a |
| P5 | Tamaño del bundle | 8 | n/a |
| P6 | Primer fotograma / primer movimiento | 6 | n/a |
| P7 | Coste de la capa de luz (alternativa barata) | 3 | n/a |

Por qué P1 y P2 no pasan de 5: la medida está clavada al vsync y la escena medida no es la de AC-06 (RD-1, RD-2). La arquitectura no es mala; la medida no dice nada del margen.

## Métricas M12–M16

| Métrica | Valor medido | Objetivo | Validez de la medida |
|---|---|---|---|
| M12 p50 / p95 | M5 GPU: 16,7 / 17,6 ms (n = 720 = 12 s, no 60 s). M5 CPU ×4: 16,6 / 17,5 ms. SwiftShader (`metricas.json`): 16,7 / 33,3 ms | p50 ≤ 12; p95 ≤ 16,7 | **No válida.** p50 = periodo del vsync a 60 Hz: es el tope, no el coste. Un p50 ≤ 12 ms no se puede demostrar con rAF. SwiftShader es CPU por software: descartar. |
| M12b CPU de JS por fotograma | M5 ×1: p50 0,8 / p95 1,3 ms. ×4: p50 0,9 / p95 2,1 ms | sin objetivo | **Parcial.** Mide sólo `app.render()` (`src/Client/main.ts:62-64`): envío de órdenes y trabajo JS. No incluye GPU, ni `app.step`, ni composición del navegador. Es el único dato con margen y es bueno (≈ 8× de margen a ×4). |
| M13 % > 18,2 ms | M5: 0 % (p99 17,7 ms). El JSON da `over20` (umbral 20 ms, no 18,2) | ≤ 2 % | **No válida para móvil.** Válida sólo como «el portátil no baja de 60 Hz». |
| M14 draw calls | 10 (`drawCalls` del perfil), pero el mismo build da 8 (`metricas.json` x1/x4/x6), 16 (SwiftShader `info`) y 18 (M5 `info`) | ≤ 60 | **Válida con reservas.** Contador envolviendo `drawElements/drawArrays` (`src/Client/debug/stats.ts:6-22`). Cuatro cifras distintas sin explicar (RD-8). Escena sin partículas ni HUD. |
| M15 memoria de texturas | 6 648 516 B ≈ 6,3 MB (estimación RGBA8 = `Pipeline.rtBytes()` + `KitSource.textureBytes()`) | ≤ 64 MB | **Estimación, no medida en GPU.** No cuenta el búfer del canvas (ver §2: 12–35 MB a DPR 3) ni los 3 atlas no cargados. |
| M16 bundle | JS total gzip 206 490 B; entrada 112 799 B; atlas PNG 35 265 B. Mi build: `index` 112,3 KB gzip; con los trozos que carga WebGL ≈ 181 KB gzip; + 35 KB de atlas ≈ 216 KB | ≤ 1500 KB | **Válida.** Muy por debajo. |
| M16 primer fotograma | M5: 146 ms (gpu), 141 ms (×4), 133 ms (SwiftShader) | ≤ 2000 ms | **No válida para móvil.** `performance.now()` en servidor local, sin red, sin caché fría. El móvil sí carga por red y lee píxeles de cada atlas en serie (RD-6). |

## 1. ¿Son creíbles las cifras?

Creíbles como «a 60 Hz el portátil no pierde fotogramas». No dicen nada más.

- No hay medida de tiempo de GPU. `grep` por `EXT_disjoint_timer_query`, `getQuery` y `TIMESTAMP` en `src/` y `scripts/`: cero resultados. El «cpu» del overlay (`src/Client/main.ts:62-64`) es el tiempo de JS dentro de `render()`.
- `cpuX: 4` usa `Emulation.setCPUThrottlingRate` (`scripts/capture/capture.ts:252`). Frena sólo el hilo principal. No frena la GPU ni el proceso de GPU. Un móvil de gama media tiene la GPU relativamente más floja que la CPU: el ×4 no sustituye al móvil.
- Escena medida (`scripts/capture/capture.ts:244`, escenario `lamp-cone-E`, `content/capture/escenarios.json`): **apaga `lampara-recepcion`** (`"lights": {"lampara-recepcion": false}`), que es la luz de mayor radio (7 tiles). Daniel está quieto, sin guion (`--script` no se pasó). Por tanto no es «todas las luces + atmósfera más cara» (AC-06, dispositivos.md §3).
- Dos perfiles distintos en dos archivos: `rendimiento.json` (M5) y `metricas.json` (SwiftShader, `perfil: ci`). El segundo da p95 33 ms y 54 fps; es software y no debe citarse.

Qué mediría el coste de verdad (sin tope de vsync):
1. Consultas de tiempo de GPU (`EXT_disjoint_timer_query_webgl2`) por pasada, o en Chrome `--disable-frame-rate-limit --disable-gpu-vsync` y contar fotogramas completados por segundo con un bucle que renderiza N veces por rAF.
2. Con el móvil real: Chrome remoto (`chrome://inspect`) con la pista de rendimiento y GPU; o cuenta de FPS con 4× carga artificial (ver §8).
3. `performance.now()` alrededor de `app.step` + `app.render` + `gl.finish()` (sólo en depuración; `finish` bloquea y mide GPU+CPU de verdad).

## 2. Coste por fotograma del pipeline

Pasadas (`src/Render/Pipeline.ts:90-108`): 5 llamadas a `renderer.render` por fotograma. Cada una cambia de render target (en GPU de móvil con renderizado por teselas, cada cambio es una resolución de teselas; con RT pequeños es barato, pero cuenta).

| Pasada | Destino | Píxeles | Qué hace por píxel |
|---|---|---|---|
| 1 albedo | `albedoRT` 642×362 | 232 404 | sprites; incluye un sprite del suelo horneado (`RoomView.ts:132`) |
| 1b bases | `baseRT` 642×362 | 232 404 | siluetas teñidas; se omite con `frame.flat` |
| 2 luz | `lightRT` 642×434 (+72 filas, `display.json`) o `lightRTLow` 321×217 en `baja` | 278 628 (alta) | limpiar + hasta 4 abanicos aditivos (2 luces de sala, halo, cono) |
| 3 composición | `sceneRT` 642×362 | 232 404 | shader pesado (abajo) |
| 5 presentación | canvas | rectángulo `fitPixel` | 1 lectura por píxel |

Todas las texturas intermedias van a **642×362 (resolución interna), no a resolución de pantalla**: `resolution: 1` en cada `RenderTexture.create` (`Pipeline.ts:49,51`, `LightPass.ts:49-51`, `CompositePass.ts:34`). Es la decisión correcta y es lo que hace barato el juego.

**Shader de composición** (`src/Render/shaders/composite.frag`), por píxel:
- Lecturas: albedo (1) + bases (1) + luz: 1 si no es objeto alto; 2 (sur sólo) o 5 (cuatro sondas más la central, `:80-93`) si lo es. Máximo 7 lecturas, de ellas 5 con coordenadas calculadas (dependientes), dentro de una rama no uniforme por `tall`.
- ALU: 3 `pow` (`:112-120`), 4 `smoothstep` en el bucle de balizas (`:134-140`), 1 en gradación, 1 en viñeta, `hash12`, `bayer4`.
- Ramas y bucles: `if (uFlat)`, `if (tall)` con subrama `perPixel`, `if (uBandCount…)`, bucle `for (i<4)` con `continue` sobre un array `vec4 beacons[4]` indexado dinámicamente (`:131-136`), y `float m[16]` inicializado dentro de `bayer4` con índice dinámico (`:47-52`). En Mali y Adreno de gama media los arrays con índice dinámico pueden pasar a memoria local o a la pila del shader. Con 232 k píxeles el coste absoluto sigue siendo pequeño, pero es lo primero que miraría si falla (RD-5).
- `precision highp float` en todos los shaders. En GPU móvil `highp` en fragmento es obligatorio en WebGL2, pero consume más registros; con estos shaders es aceptable.

**Estimación de relleno en un móvil de 1080p, DPR 3 (no medida):**
- Ejemplo: 844×390 CSS a DPR 3 → canvas 2532×1170 = 2,96 M px. `fitPixel` con `integerScaleMaxLoss 0.08` (`display.json:6`): K máx = 3,25, escala 3 (pérdida 7,7 % ≤ 8 %), rectángulo 1920×1080 = 2,07 M px. `renderer.resize` usa el tamaño físico (`app.ts:116`), así que el búfer del canvas es el de 2,96 M px y se limpia entero.
- Presentación: 2,07 M px × 1 lectura bilinear ≈ **lo más caro del fotograma en píxeles**, 9× más que cualquiera de las otras pasadas.
- Pasadas internas: 232 k × 3 + 279 k + sobredibujado de luz. El abanico del cono (`rangeTiles` 10 = radio 320 px, polígono de visibilidad completo de 360°, `LightPass.ts:141`) puede cubrir casi todo el `lightRT` aunque el factor de cono sea 0 fuera del arco: el fragmento corre igual (`light.frag:25-28`, sin `discard`). Peor caso: cono ≈ 232 k + halo ≈ 65 k + 2 luces de sala ≈ 100 k = ≈ 400 k fragmentos de luz.
- Suma ≈ 0,7 M (pasadas 1, 1b, 3) + 0,7 M (luz) + 2,07 M (presentación) ≈ **3,5 M fragmentos por fotograma**, ≈ 210 M fragmentos/s a 60 fps. Una GPU de gama media de móvil sostiene del orden de 1–3 G fragmentos/s sencillos. Mi estimación es 2–6 ms de GPU por fotograma: hay margen, pero no medido y con el ancho de banda de memoria (4 RT intermedios + canvas a 2,96 M px, doble búfer) como riesgo real en móviles con RAM compartida.
- Memoria del canvas a DPR 3: 2,96 M × 4 B × 2–3 búferes = 24–36 MB que no aparecen en M15.

## 3. Trabajo de CPU por fotograma

**Polígonos de visibilidad: se recalculan cada fotograma, no sólo al moverse.** `LightPass.render` llama a `this.poly()` para halo (`LightPass.ts:119`) y cono (`:141`) siempre que `frame.halo`/`frame.lampOn` sean ciertos, sin comprobar si Daniel o la orientación cambiaron. Las luces de sala sí se calculan una vez (`setRoom`, `:67`).

Mi microbench (sala de muestra: 34 segmentos tras fusionar; M5, otros agentes activos):

| Llamada | ms | Vértices |
|---|---|---|
| halo (r 144 px) | 0,045 | 48 |
| cono (r 320 px) | 0,104–0,113 | 96–108 |

≈ 0,15 ms por fotograma en el M5. En un móvil de gama media, 4–8× más: 0,6–1,2 ms. Es coste con complejidad O(rayos × segmentos) y rayos = 6 × segmentos; las salas reales (30×17, más props con huella) tendrán más segmentos. No es el cuello hoy; es el que crece. Basta con recalcular sólo si cambió la posición redondeada del origen o la orientación (RD-4).

**Asignaciones por fotograma (recolector):** sí hay, y no son pocas.
- `visibility.ts:81` (`edges` con 4 tuplas por segmento y por rayo de recorte), `:97-143` (objetos `segs`, tuplas `[s.ax, s.ay]` anidadas dentro del bucle, `angles` con 3 entradas por esquina, `hits` con un objeto por ángulo, `out`), `:186` (`poly.map` con un objeto por vértice). Un cálculo de cono crea del orden de cientos de objetos pequeños. Dos por fotograma.
- `LightPass.ts:124-125,146-147,156-157,183-184` y `CompositePass.ts:98-102`: `colorRgb01()` devuelve un array nuevo cada vez, `Math.max(...tint)`, `amb.map` (crea `Float32Array`/arrays). `colorRgb01` para IDs de paleta hace `Map.get`; para `#RRGGBB` hace `parseInt` y `replace` por cadena. Cada fotograma.
- `CompositePass.ts:104` `[0,1,2,3].map(...)` con interpolación de cadenas `` `uBeacon${i}` `` (crea 4 cadenas y un array por fotograma); `:157` `view?.placed.find` por fotograma.
- `Pipeline.ts:94,108` `[...intToRgb01(pal("N0")), 1]` dos veces por fotograma.
- `app.ts:147` `{ ...b.player, ... }` y el objeto `RenderFrame` completo por fotograma.
- `RoomView.coverage` (`RoomView.ts:260-275`): `this.placed.filter(...)` crea un array por fotograma, y el bucle interior hace `this.alphaOf(p.frame)` (búsqueda en `Map` por cadena) **dentro del bucle por píxel y por prop delante**. Sprite de Daniel 32×48 = 1536 px × props superpuestos. Se ejecuta aunque Daniel esté quieto.

Ninguna de estas asignaciones es gigantesca, pero en conjunto producen basura continua a 60 Hz. En Chrome móvil, el recolector menor aparece como un fotograma largo cada pocos segundos. El M12b del M5 (p95 1,3 ms) no lo ve porque ×4 no reproduce la presión de memoria de un móvil.

**Mallas y buffers:** bien resuelto. `LightMesh` reserva `Float32Array`/`Uint32Array` de `MAX_VERTS` una vez y sólo hace `buffer.update(bytes)` (`LightMeshes.ts:36-39,76-77`). No se crean geometrías por fotograma. El suelo se hornea una vez a `floorRT` (`RoomView.ts:130-132`).

**Subida de datos:** dos `Buffer.update` por fotograma con cono y halo; las luces de sala sólo cambian el uniforme de intensidad. Correcto.

## 4. Llamadas de dibujo y lotes

- Albedo: los tiles viven en el `floorRT` horneado, así que el suelo es 1 sprite. Props y muros van en un `Container` con `sortableChildren` (`RoomView.ts:136-137`) y comparten las fuentes de atlas `kit-piso-1` + `daniel`. Pixi 8 agrupa por fuente de textura (hasta 16 por lote); con 2 atlas es 1 lote.
- **Capa de bases: no va por atlas.** Cada silueta es una textura propia (`KitSource.derived`, `KitSource.ts:107-117`, una `BufferImageSource` por celda). Con N tipos de prop distintos en pantalla el pase de bases rompe lote cada 16 texturas; cada fotograma nuevo de Daniel crea una textura nueva la primera vez que se usa (+ el contorno cuando está tapado). Hoy son ~3 lotes; crece con el número de tipos de prop por sala. Solución: empaquetar siluetas en un atlas de siluetas al cargar, o hornearlas en un solo atlas en el paso de empaquetado.
- Luz: 4 mallas, 4 dibujos (cada `Mesh` con su `Shader` no se agrupa). Con más luces por sala crece 1 por luz.
- Composición: 1 quad + `RectPool` de la capa emisiva (sprites de `Texture.WHITE`: se agrupan en 1 lote).
- **5 atlas + partículas:** en `app.ts:41-47` sólo se cargan 2 atlas; `amenazas` e `interactuables` existen en `assets/atlas/` pero no se cargan. Con 5 atlas, el límite de unidades de textura de Pixi (16) aguanta en el pase de albedo, pero el pase de bases suma una silueta por celda. Partículas: la nota técnica prevé ≈ 300 (100 en bajo) con `ParticleContainer` experimental; **no hay partículas todavía**, así que M14 = 10 no incluye ese coste. No pasa nada hasta que existan; hay que medirlo cuando lleguen.
- Pixi reconstruye el conjunto de instrucciones de cada contenedor en cada `render` si el árbol cambia. `view.update` modifica `texture` de dos sprites de Daniel y `zIndex` cada fotograma, lo que fuerza reordenar (`sortableChildren`) y reconstruir instrucciones de los dos contenedores raíz. Con 35 hijos es poco; con salas de 150 props ya no.

## 5. Memoria de texturas

- Atlas cargados: `kit-piso-1` 508×264 (528 KB RGBA), `daniel` 250×258 (258 KB). No son potencia de dos ni lo necesitan en WebGL2. Sin mipmaps (no hay `autoGenerateMipmaps` en `src/`): correcto.
- RT: albedo 0,93 MB, bases 0,93 MB, luz alta 1,11 MB (642×434), luz baja 0,28 MB (existe siempre aunque se use sólo en `baja`, `LightPass.ts:50-51`), escena 0,93 MB, suelo horneado 768×448 = 1,37 MB (una sala de 30×17 serían 960×544 = 2,1 MB). Todo cuadra con los 6,3 MB declarados.
- Duplicados: `KitSource.loadKit` guarda además el RGBA completo de cada atlas en memoria JS (`KitSource.ts:158`, `readPixels` síncrono) y un `Uint8Array` por celda al derivar siluetas. Es memoria de CPU, pequeña con estos atlas.
- `renderer.extract.pixels(texture)` hace `gl.readPixels` síncrono por atlas en la carga (`KitSource.ts:158`): bloquea el hilo hasta que la GPU termina. Con 5 atlas y GPU móvil son 5 paradas seguidas en el arranque (RD-6).
- Faltan en M15: búfer del canvas (24–36 MB a DPR 3), atlas aún no cargados (`amenazas`, `interactuables` ≈ 7 KB PNG), texturas derivadas lazy.

## 6. Bundle

- Entrada `index--LDiUJaD.js` 357 KB (112 KB gzip) = código del juego + núcleo de Pixi. Trozos que Pixi importa dinámicamente según el renderer: `WebGLRenderer` 76 KB (20,6 KB gzip), `RenderTargetSystem`, `init`, `browserAll`, `BitmapFont`, etc. `WebGPURenderer` 61 KB y `CanvasRenderer` 27 KB existen pero no se descargan con `preference: ["webgl"]` (`createRenderer.ts:19`). El JSON suma todo (206 KB gzip); lo que viaja de verdad son ≈ 181 KB gzip + 35 KB de atlas.
- Pixi entra casi entero (extensiones registradas por defecto), incluyendo `BitmapFont` (11 KB gzip) sin usar texto aún. Hay margen de 1,3 MB sobre el presupuesto propuesto; no urge. Si se quiere ganar, `import "pixi.js/..."` selectivo; hoy sería esfuerzo sin motivo.
- No hay carga diferida de datos de juego: `content/` entra en el bundle por `import ... from "../../content/..."` (`app.ts:3-17`). Hoy son pocos KB.
- Carga serial: `loadKit` hace `await` por atlas dentro de un `for` (`KitSource.ts:153-163`); `Assets.load` de los 3 atlas futuros en serie suma latencias de red. Cargar en paralelo con `Promise.all` y hacer el `readPixels` después de que todos estén listos.
- Primer fotograma: 146 ms es el tiempo desde el origen de `performance.now()` en localhost. En 4G (≈ 1,6 Mbps, 150 ms RTT): ≈ 216 KB + HTML + 3 viajes (HTML, entrada, trozos, atlas) ≈ 1,2–2 s por estimación mía, **no medida**. Puede rozar el objetivo de 2 s en red lenta (RD-6).

## 7. Nivel de calidad `baja`

Existe, pero no es lo que pidió la revisión G0.
- Implementación: `frame.settings.quality === "baja"` sólo cambia el destino de la pasada de luz a `rtLow` 321×217, escala la cámara de luz a 0,5 y muestrea con filtro lineal (`LightPass.ts:100-102,152`, `content/balance/light.json:89` `lowQualityLightScale: 0.5`). Se activa con la tecla `K` sólo en `?debug` (`main.ts:103`); **no hay ajuste real de jugador, ni detección automática, ni persistencia**.
- Lo que no apaga: polígonos de visibilidad (siguen en CPU), la pasada de albedo, la de bases, la composición con bandas, el tramado, el grano, la viñeta, la presentación a resolución completa. Ahorra 1/4 de los fragmentos de luz: ≈ 0,5 M de 3,5 M de fragmentos del §2, un 12–14 %.
- La spec (AC-06, notas de implementación) y la G0 piden **medir primero el nivel bajo como gradiente precalculado** (sin oclusión) en el Primario, y dejar el *lightmap* con oclusión como nivel alto. No existe: no hay un camino sin polígonos ni sin lectura de luz dependiente. El nivel «bajo» actual es una variante del alto. Tampoco se ha medido en ninguna de las tres pasadas de captura (`rendimiento.json` y `metricas.json` corren con `quality: "alta"`, `escenarios.json` defaults).
- El `rtLow` se reserva siempre (0,28 MB, desperdicio mínimo) y la presentación sigue haciendo 2,07 M de lecturas bilineares en `baja` (RD-7).

## Hallazgos

| ID | Criterio | Severidad | Evidencia | Qué se pide |
|---|---|---|---|---|
| RD-1 | P1 / M12 | **mayor** | `rendimiento.json`: p50 16,7 / p95 17,6 = periodo de vsync a 60 Hz. Sin consultas de tiempo de GPU en `src/` ni `scripts/`. `cpuP50` 0,8 ms es sólo el JS de `render()` (`main.ts:62-64`). La nota técnica de rúbrica pide p50 ≤ 12 ms, imposible de demostrar con rAF. | Añadir al gancho de captura una medida sin tope de vsync: `EXT_disjoint_timer_query_webgl2` por pasada, o un bucle que ejecute N `app.render` + `gl.finish()` por fotograma y divida. Guardar `cpuMs`, `gpuMs` por pasada en `rendimiento.json`. Sustituir M12 por «ms de CPU + ms de GPU por fotograma» con el presupuesto en ms. |
| RD-2 | P1, P2 / M12, M13 | **mayor** | `escenarios.json`, `lamp-cone-E`: `"lights": {"lampara-recepcion": false}`. Daniel quieto. `capture.ts:244` lo fija como escenario de rendimiento por defecto. AC-06 pide todas las luces y la atmósfera más cara. | Crear un escenario `perf-peor-caso`: todas las luces encendidas, cono + halo, `reduceFlicker` desactivado, atmósfera del piso más caro (medir los 5), Daniel caminando con `--script`. Durante ≥ 60 s. No citar la cifra actual como M12/M13. |
| RD-3 | P2 / AC-06 | **mayor** | Todas las cifras de `rendimiento.json` son Apple M5 + ANGLE Metal; el ×4 sólo frena el hilo principal. `dispositivos.md` §2: Primario «pendiente» (P-04). | Nada en el código: registrar el Primario (P-04) y medir allí (ver §8). Entre tanto, no escribir «cumple AC-06» en ningún informe. |
| RD-4 | P1 (CPU) | menor | `LightPass.ts:119,141` recalcula `visibilityPolygon` + `bleedPolygon` cada fotograma aunque Daniel esté quieto; microbench: 0,15 ms en M5 (≈ 0,6–1,2 ms móvil, estimado); asignaciones en `visibility.ts:81,97-143,186`. | Recalcular sólo si cambia el origen redondeado, la orientación o la sala; reutilizar arrays (`segs`, `angles`, `hits`) entre llamadas. Estimado: −0,5 ms y casi sin basura en móvil. |
| RD-5 | P7 / shader | menor | `composite.frag:47-52` (`float m[16]` + índice dinámico), `:131-136` (`vec4 beacons[4]` + bucle con `continue`), 7 lecturas con rama no uniforme (`:80-93`). | Sustituir `bayer4` por aritmética (patrón de Bayer por bits) y desenrollar el bucle de balizas en 4 `if` sin array. Medir en el Primario antes y después; si no cambia, dejarlo. |
| RD-6 | P6 | menor | `KitSource.ts:153-163` (carga serial + `readPixels` síncrono por atlas), `main.ts:48-52` (el primer fotograma espera todos los atlas). M16 = 146 ms en localhost, sin red. | `Promise.all` en la carga; un solo `readPixels` por atlas después de la última; medir primer fotograma y primer movimiento con red 4G simulada y caché fría. Objetivo ≤ 2000 ms. |
| RD-7 | P7 | **mayor** | `LightPass.ts:100-102` y `light.json:89`: `baja` sólo reduce la textura de luz a 0,5 (−12–14 % de fragmentos). No hay gradiente precalculado ni ajuste de jugador; sólo tecla `K` en `?debug` (`main.ts:103`). La G0 de la enmienda de R-03 (AC-06, notas) pide medir primero el nivel bajo. | Implementar un nivel `baja` real: sin polígonos de visibilidad (luz como sprite de gradiente precalculado por luz, ya horneado), sin tramado ni grano, presentación a escala entera sin bilineal. Medirlo primero en el Primario. Si no llega a 55 fps, ADR; el umbral no se baja. |
| RD-8 | P3 / M14 | menor | Draw calls: 8 (`metricas.json`), 10 (`rendimiento.json`), 16 y 18 (`info.drawCalls`, mismo build, mismas escenas); `captureHook.ts:57-62` cuenta distinto en `renderNow`. | Una sola definición: contar sólo `app.render` en el bucle real. Informar de la mediana y el máximo; separar por pasada. |
| RD-9 | P3 | menor | `KitSource.ts:107-117`: una `BufferImageSource` por celda para silueta y contorno; cada fotograma de Daniel crea textura la primera vez (carga perezosa en pleno juego, `RoomView.ts:239-240`). Rompe el lote cada 16 siluetas en el pase de bases. | Hornear siluetas en un atlas al cargar (con los atlas, antes del primer fotograma). Así el pase de bases es 1 lote y desaparece el tirón de la primera aparición de cada fotograma. |
| RD-10 | P4 | menor | M15 = 6,3 MB excluye el búfer del canvas (24–36 MB a 2532×1170, doble o triple búfer) y no es medida de GPU. | Añadir al informe el tamaño del canvas físico y la suma real (`renderer.texture` + canvas). Con el límite de 64 MB propuesto sigue cumpliendo, pero hoy no se ve. |
| RD-11 | P1 (CPU) | menor | `RoomView.ts:260-275`: `filter` por fotograma y `alphaOf` (Map con cadena) dentro del bucle por píxel; `CompositePass.ts:98-104,157` y `LightPass.ts:124-157,183-184`: arrays y cadenas nuevos por fotograma (`colorRgb01`, `.map`, `[0,1,2,3].map`). | Calcular `coverage` sólo cuando cambie la posición/fotograma de Daniel y guardar `alphaOf` fuera del bucle. Pre-calcular colores de paleta en `setRoom`/al cargar atmósfera; reutilizar `Float32Array`. |

No hay hallazgos `bloqueante`: ningún invariante de AGENTS.md ni AC se rompe con evidencia propia. AC-06 queda **sin evidencia**, que es distinto de «fallado».

## 8. Qué cifras no valen para AC-06 y qué prueba mínima hace falta

No valen para AC-06:
- Todo `rendimiento.json` y `metricas.json › rendimiento` (M5 y SwiftShader).
- El ×4 de CPU (no frena la GPU ni la memoria).
- p50/p95 de rAF a 60 Hz (cap del vsync).
- Draw calls y memoria como prueba de fps (son presupuestos, no resultado).
- El tiempo de primer fotograma en localhost.

Prueba mínima en el Primario (dispositivos.md §3, ya definida):
1. Registrar modelo, SO, Chrome, resolución, DPR y refresco en `dispositivos.md` §2 (P-04).
2. Escena `perf-peor-caso` (RD-2), ≥ 60 s, `/?debug` visible, brillo estándar, sin otras pestañas.
3. Leer FPS medio y mínimo del overlay (`main.ts:73-90`), por cada nivel (`alta` y, cuando exista, `baja` real) y por cada uno de los cinco preajustes de atmósfera.
4. Repetir con la carga artificial de 4× en el hilo principal para ver cuánto margen queda: si con ×2 aún sostiene 55 fps, hay margen real.
5. Anotar en `docs/qa/` fps medio, fps mínimo, tiempo de primer fotograma por red móvil real y temperatura (el estrangulamiento térmico se nota a los 3–5 min; 60 s no basta para decir «sostenido»).

## Regresiones
Ninguna (ronda 1, sin base anterior).

## Lo que no pude verificar
- Tiempo de GPU por pasada: no hay consultas de tiempo ni instrumentación; no medí GPU.
- Rendimiento en cualquier móvil: no hay dispositivo registrado (P-04) y yo no tengo uno.
- Repetir `npm run capture`: no lo ejecuté (máquina compartida; una medida mía de tiempos habría salido peor y no habría añadido nada a las conclusiones).
- Coste real de la basura en móvil: sólo identifico las asignaciones por lectura de código; no hice un perfil de memoria.
- Primer fotograma por red móvil: sin simulación de red ni caché fría en ninguna cifra existente; mi estimación de 1,2–2 s es de papel.
- Coste de las salas de 30×17 y de las otras cuatro atmósferas: sólo hay la sala de muestra y se midió una sola atmósfera.
- Partículas y HUD: no existen todavía (nota de `Pipeline.ts`: la pasada 4 no existe), así que su coste no está en ninguna cifra.
