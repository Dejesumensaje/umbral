# Informe — Rendimiento — Ronda 2
**Veredicto:** aprobado con hallazgos (sin `bloqueante`; 3 `mayor` nuevos y 3 `mayor` de la ronda 1 que siguen parciales o abiertos. AC-06 sigue **sin evidencia**: ninguna cifra de aquí vale para esa puerta, que es humana y en el Primario)
**Build / commit:** `0f5dc4c` (árbol `umbral-wt/render`, rama `feat/R-03-camara-luz`, limpio)   **Comparado con:** ronda 1 (`ronda-1/rendimiento.md`, build `6c243ae`)

## Qué ejecuté yo (todo con salida fuera del repo)

Equipo: Apple M5, macOS, pantalla integrada de 60 Hz (Liquid Retina 2560 × 1664). **Enchufado, batería al 80 %, sin cargar**, al empezar y al acabar (`pmset -g batt`). Máquina compartida con otros agentes (carga media 3–7 en 10 núcleos). Chromium 159 de Playwright, ANGLE Metal. El rAF fue a **60,0 Hz en todas las medidas**, así que en esta ejecución las columnas de FPS sí dicen algo: que el portátil no pierde fotogramas. Nada más.

| Comando | Resultado |
|---|---|
| `npm run build` | correcto, 95 ms; tres entradas (`index`, `particulas`, `medicion`) |
| `npm run capture -- --ronda 2 --perfil gpu --modos rendimiento --out /private/tmp/claude-501/critica-rendimiento` | 10 medidas (5 pisos × 2 calidades), 10 s + 60 s cada una, 1280 × 720 a DPR 1; `no disponible: 0`. Salida: `/private/tmp/claude-501/critica-rendimiento/ronda-2/rendimiento.json` |
| `node scripts/capture/medicion-check.ts --pisos 1,5 --s 3 --out …/medicion-ci` | `medicion.html` en Chromium headless (SwiftShader) a 844 × 390 DPR 3 con tacto: correcta, canvas físico 2532 × 1170 |
| `node scripts/capture/medicion-check.ts --perfil gpu --viewport 844x390@3 --pisos 1,4,5 --calidades alta,baja --s 15 --n 600 --out …/medicion-gpu-movil` | la misma página con GPU (Metal) y el canvas de un móvil DPR 3: es la única medida de GPU con el canvas físico de un móvil |
| Scripts míos en `/private/tmp/claude-501/critica-rendimiento/scripts/` | `descomp.mjs` (alta con/sin cono y halo frente a baja), `uncapped.mjs` (bucle real del juego con `--disable-gpu-vsync --disable-frame-rate-limit`), `particulas.mjs` (cuadros de partícula dibujados por piso durante 70 s del escenario), `baja-fotos.mjs` (capturas internas alta/baja), `carga.mjs` (primer fotograma con red limitada y caché fría), `vite.nohook.config.mjs` (build del juego sin el gancho de captura, sólo para medir su peso) |

Métodos de medida acordados para la ronda: no aplican a esta área (son de contraste y color). Uso las métricas M12–M16 de la rúbrica con las salvedades de cada fila.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| P1 | Tiempo de fotograma | 6 | +2 (4 → 6) |
| P2 | Fotogramas largos | 5 | = |
| P3 | Draw calls | 8 | +1 (7 → 8) |
| P4 | Memoria de texturas | 8 | +1 (7 → 8) |
| P5 | Tamaño del bundle | 8 | = |
| P6 | Primer fotograma / primer movimiento | 6 | = |
| P7 | Coste de la capa de luz (alternativa barata) | 5 | +2 (3 → 5) |

Por qué P1 no pasa de 6: la consulta de tiempo de GPU por fotograma es creíble, pero el desglose por pasada no (RD-101), las cuatro formas de medir del mismo equipo no coinciden ni en el orden alta/baja (RD-102, RD-109) y ninguna cifra es de un móvil. P2 se queda en 5 porque el % de fotogramas largos cuenta el temblor del vsync como fotogramas largos (RD-103). P7 sube porque `baja` existe de verdad, pero el ahorro medido es pequeño y el coste dominante en un canvas de móvil queda fuera de lo que `baja` toca (RD-107).

## Métricas M12–M16

| Métrica | Valor medido (M5, Metal) | Objetivo | Validez |
|---|---|---|---|
| M12 GPU por fotograma (consulta de tiempo, 1 de cada 2 fotogramas, n = 1800 por medida) | 1280 × 720: alta p50 0,79–1,03 / p95 0,83–1,34 ms; baja p50 0,74–0,78 / p95 0,79–1,08 ms. Canvas 2532 × 1170: alta p50 1,65–1,72 / p95 1,99–2,15; baja p50 1,39–1,41 / p95 1,89–1,94 ms | p50 ≤ 12, p95 ≤ 16,7 (propuesto) | **Válida en el portátil, a 60 Hz** (la GPU no está a reloj máximo; ver RD-102). 14 400 consultas emitidas y resueltas por medida, 0 descartadas por disjoint. No vale para AC-06 |
| M12 CPU por fotograma (`performance.now()` alrededor de pasos + `app.render`) | p50 0,1–0,8 / p95 0,3–1,6 ms (reloj de 0,1 ms) | sin objetivo propio | Válida como orden de magnitud; baila 0,1–0,8 ms entre medidas del mismo trabajo (ruido del equipo compartido) |
| M12 sin vsync | por fotograma (con `finish` + lectura de 1 px): p50 0,5–1,2 ms; en lote (una sincronización al final): alta 0,74–1,14 ms, baja 0,12–0,14 ms | — | **Parcial.** En `baja` el por-fotograma (0,9 ms) es ~7 × el lote (0,13 ms): domina el coste de sincronizar (RD-102). El bucle real sin límite de fotogramas da el orden contrario (RD-109) |
| M13 % de intervalos de rAF > 18,2 ms | 0–6,7 % con FPS medio 60,0, peor segundo 60 e intervalo máximo 17,8–19,1 ms en las diez medidas | ≤ 2 % (propuesto) | **No válida tal como está definida:** con cero fotogramas perdidos marca hasta un 6,7 % (RD-103). El peor segundo (60 en las diez) sí es válido |
| M14 draw calls (`DrawCallCounter.countDuring(app.render)`) | alta 12 (piso 5: 13), baja 8–9; mediana = máximo en las diez medidas y en las seis de canvas de móvil | ≤ 60 (propuesto) | **Válida.** Una sola definición; guarda `MAX_TEXTURE_IMAGE_UNITS` (16 en Metal) |
| M15 memoria | texturas y RT 6,98 MB (estimación del juego) / 6,71 MB (lectura de Pixi); canvas 1280 × 720: 3,52 MB por búfer, total 10,5–17,5 MB; **canvas 2532 × 1170 (medido con la página a DPR 3): 11,30 MB por búfer, total 18,3 MB con uno y 40,9 MB con tres** | ≤ 64 MB (propuesto) | Válida como estimación RGBA8; no es lectura de la GPU ni cuenta los búferes del compositor |
| M16 bundle | Lo que se transfiere al cargar el juego: 17 peticiones, **193 KiB** (brotli de `vite preview`, atlas incluidos). En gzip: JS estático 132,5 KB + trozos de Pixi que se piden después ≈ 58 KB + atlas 36 KB ≈ 222 KB. El gancho de captura y la sonda pesan ~12 KB sin comprimir / ~6 KB gzip dentro del bundle del juego (comparado con un build sin ellos) | ≤ 1500 KB | Válida |
| M16 primer fotograma (`firstFrameMs`, caché fría, 844 × 390 DPR 3, Metal) | local 78–82 ms (203 la primera vez); 9 Mbps / 70 ms RTT: 756–758 ms; **1,6 Mbps / 150 ms RTT: 2207–2214 ms** (3 repeticiones cada uno) | ≤ 2000 ms | Válida para la red; la CPU del M5 no es la del móvil (el móvil sólo puede salir peor) |

## 1. ¿Son creíbles ahora las cifras?

Por fotograma, sí; por pasada, no; y las distintas formas de medir no se ponen de acuerdo.

**Lo que mide bien.** La sonda (`src/Client/debug/perfProbe.ts`) envuelve `app.render` con una consulta `TIME_ELAPSED` de `EXT_disjoint_timer_query_webgl2` en los fotogramas pares, descarta los disjoint, y el escenario es el que pedía RD-2: todas las luces, cono, halo, Daniel por `demoPath`, parpadeo sin reducir, los cinco pisos y las dos calidades. El `gpuMs` por fotograma es estable (p95/p50 ≤ 1,3 en casi todas las medidas), responde a lo que debe (la niebla de los pisos 3–5 suma ~0,2 ms a 1280 × 720; el canvas de móvil casi dobla el coste) y no lo limita el vsync. Las llamadas de dibujo tienen una sola definición (RD-8) y la memoria incluye el canvas físico (RD-10).

**Lo que no.**
- **Desglose por pasada (RD-101).** Cada consulta añade un suelo fijo: la pasada de luz cuesta lo mismo en `alta` (4 mallas a 642 × 434) que en `baja` (un sprite a 321 × 217): 0,22 frente a 0,22 ms a 1280 × 720 y 0,61–0,66 ms a DPR 3. Albedo, bases y luz salen todas a ~0,2 ms (escritorio) o ~0,6 ms (canvas de móvil) en cualquier piso y calidad. La suma de pasadas es 2,5–3,9 × el fotograma (2,0–3,96 ms frente a 0,75–1,03 ms). `medicion.md` §2 dice «vale el reparto, no la suma»: el reparto tampoco vale para las pasadas pequeñas.
- **Sin vsync (RD-102).** El bucle por fotograma con `gl.finish()` + lectura de 1 px mide sobre todo la sincronización: en `baja` da 0,9 ms por fotograma y 0,13 ms en lote. Además, `gpuMs` (a 60 Hz, con la GPU a reloj bajo) sale **mayor** que `sinVsyncMs` (a reloj alto): 0,80 frente a 0,50 ms en el piso 1 alta. No es un error, es el gobernador de frecuencia; pero el informe no lo explica y en un móvil el efecto es mayor.
- **Bucle real sin límite de fotogramas (RD-109).** Con `--disable-gpu-vsync --disable-frame-rate-limit` el juego presenta ~800 fps en `baja` y 900–1950 fps en `alta`: `baja` sale **más lenta**, con `app.render` en CPU p50 0,1 ms pero p95 2,3–2,4 ms. Las sondas dicen lo contrario (lote: `baja` 7 × más barata).

Conclusión: en el M5 todo cabe con margen de sobra (≤ 2 ms de GPU con canvas de móvil), pero no hay una cifra de escritorio que diga cuánto ahorra `baja` ni dónde está el cuello. Eso sólo lo dirá el Primario, y la herramienta que lo va a medir arrastra RD-101/102/103.

## 2. RD-7: el nivel `baja` real

Qué hace ahora (`src/Render/Pipeline.ts:11-15`, `LightPass.ts:205-238`, `CompositePass.ts:117-178`, `PresentPass.ts`):
- Luz: un sprite aditivo por luz con su gradiente horneado al cargar (mismo `light.frag`), a 321 × 217; sin polígonos de visibilidad ni oclusión. Fragmentos de luz estimados: 159 k frente a 559 k en `alta` (−72 %).
- Composición: una sola lectura de luz por objeto alto; tramado y grano a 0 **por uniforme**, no por rama: `bayer4` (con su `float m[16]` indexado) y `hash12` se siguen calculando y se multiplican por 0 (`composite.frag:135,157,180`).
- Sin niebla; partículas con su presupuesto bajo (60 frente a 180 en el piso 1).
- Presentación a escala entera y vecino más cercano: misma lectura por píxel, mismo rectángulo (1920 × 1080 en 2532 × 1170) y el mismo canvas que se limpia entero.

Cuánto ahorra (GPU por fotograma, M5): **5–8 %** a 1280 × 720 en pisos sin niebla (0,74–0,75 frente a 0,79–0,80 ms), **~25 %** en pisos con niebla (0,76–0,78 frente a 0,98–1,03 ms) y **17–20 %** con el canvas de un móvil DPR 3 (1,39–1,41 frente a 1,65–1,72 ms). En CPU, el bucle en lote baja de ~1 ms a ~0,13 ms, pero desaparece igual apagando cono y halo en `alta` (RD-108), y el bucle real sin límite dice lo contrario (RD-109).

Dónde está el coste dominante: al pasar de un canvas de 0,92 M px a uno de 2,96 M px el fotograma sube +0,9 ms en `alta` (0,80 → 1,72) y +0,65 ms en `baja` (0,75 → 1,39): la presentación y la limpieza del canvas físico son **~45–55 % del coste de GPU en un canvas de móvil**, y ningún nivel las reduce (RD-107). En CPU, lo que más pesa en un bucle encadenado es actualizar las mallas dinámicas de cono y halo (RD-108).

¿Es una alternativa creíble si el móvil no llega a 55 fps? **Sólo si se queda corto por poco (≤ ~20 %).** Si el Primario va a 30–40 fps, `baja` tal como está no lo arregla. Además no hay evidencia de que `baja` cumpla AC-01, AC-03, AC-04 y AC-05, como pide AC-06 para el nivel por defecto: `artifacts/ronda-2/fotos/` no trae ninguna captura en `baja`. En mis capturas (`/private/tmp/claude-501/critica-rendimiento/baja/`), sin oclusión el cono atraviesa el muro este y lo ilumina (`lamp-cone-E.baja.interno.png`, región 510,70,50,220), y las bandas salen duras sin tramado. Juzgar eso le toca a Diseño y lectura; aquí sólo dejo que no está evidenciado.

Estado de RD-7: **parcial**.

## 3. Partículas y niebla

- **Niebla** (pisos 3–5, sólo en `alta`): quad de 642 × 362 con ruido de valor de 2 octavas (8 `hash3` por octava) y `bayer4`. Medido en el M5 a 1280 × 720: +0,18–0,23 ms por fotograma (0,79–0,80 → 0,98–1,03 ms; en `descomp.mjs`, piso 4 alta 1,03–1,25 frente a piso 1 alta 0,80–0,83). Con el canvas de móvil la diferencia entre pisos queda dentro del ruido (1,65–1,72). Es el efecto con más ALU por píxel del pipeline; en una GPU de gama media es lo segundo que miraría, después de la presentación.
- **Partículas:** una malla y una llamada por capa no vacía. Coste de GPU no separable en el M5 (por debajo del ruido). Dos problemas:
  1. **En el escenario de peor caso los pisos 3 y 4 no dibujan ni una partícula** en 70 s, en ninguna calidad (`particleQuads` = 0 en 140 lecturas por piso; piso 1: 173–180; piso 2: 94–100 de un presupuesto de 250; piso 5: 136–154). El vapor, el goteo, las pavesas y el humo (las formas `mancha`, las más caras del fragmento) no están en ninguna cifra. No busqué la causa (RD-104).
  2. CPU: `ParticlePass.render` crea 14 arrays por partícula y fotograma (`ParticlePass.ts:206-212`): ~2500 arrays por fotograma con 180 partículas. La simulación (`particles.ts`) usa arrays tipados y sólo crea uno por paso (`em.map`, `:324`) (RD-111).
- El JSON y la página siguen diciendo «La escena no tiene todavía partículas ni HUD» (`content/capture/medicion.json › avisos.sinParticulas`, añadido siempre en `perfReport.ts:468`), y era falso en mi ejecución (RD-105).

## 4. Draw calls, memoria, bundle y primer fotograma

- **M14:** 12 en alta (13 en el piso 5) y 8–9 en baja, mediana = máximo en todas las medidas: sin picos dentro de una medida. Por pasada: albedo 1, bases 2 (las siluetas siguen siendo una textura por celda y Metal tiene 16 unidades: RD-9 abierto), luz 4/1, composición 3–5 (composición + niebla + partículas + viñeta + capa emisiva se cuentan juntas porque comparten destino), presentación 1. Que cambie entre pisos y calidades es correcto.
- **M15:** con el canvas físico de un móvil DPR 3, medido: 18,3 MB con un búfer, 40,9 MB con tres. Por debajo del límite propuesto de 64 MB.
- **M16:** el gancho de captura y la sonda siguen en el bundle del juego (`main.ts:6`, import estático), pero pesan ~6 KB gzip: no importa para el presupuesto. `medicion.html` sale en todos los builds.
- **Primer fotograma:** 2,21 s con 1,6 Mbps y 150 ms de RTT, caché fría. Los trozos de Pixi (`browserAll`, `init`, `WebGLRenderer`, `RenderTargetSystem`… ~50 KB brotli) se piden con `import()` cuando ya se ha ejecutado `main`: es una ronda de red más en serie, y después vienen los atlas, también en serie (RD-6 abierto). Con 9 Mbps / 70 ms: 0,76 s (RD-106).

## 5. `medicion.html` en un móvil (Chromium headless, 844 × 390, DPR 3, tacto)

Funciona: carga, «Iniciar» responde al toque, la línea de progreso es legible (`2-midiendo.png`: piso, calidad, medida y segundos a 1,5 em en la esquina superior izquierda, sin tapar a Daniel), exporta el JSON. Canvas físico correcto: 2532 × 1170. Con GPU real a ese viewport, consultas de GPU disponibles en las seis medidas.

Problemas para una persona con el móvil en la mano (`/private/tmp/claude-501/critica-rendimiento/medicion-ci/3-resultado.png`):
- Al acabar, la tabla queda **debajo del pliegue**: se ve sólo su cabecera, detrás del formulario repetido y los tres botones. Hay que desplazarse dentro del panel.
- Las instrucciones piden «pantalla completa», pero la página no tiene botón ni llama a `requestFullscreen()`. En Chrome Android la barra de dirección cambia el canvas físico de lo que se mide.
- 12 minutos de medida sólo viven en memoria: si la pestaña se recarga o el sistema la mata, se pierde todo (no se guarda nada por medida).
- La columna «Sin vsync ms p50» es la cifra que más domina la sincronización (RD-102); el lote, que es la útil, no sale en la tabla.
- Durante la medida, el panel semitransparente queda encima del canvas: el compositor tiene una capa más que en el juego. Hace la medida algo más pesimista, no más optimista; aceptable si se dice en el informe.
(RD-110)

## Hallazgos

| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **RD-101** · P1 / P7 — el desglose de GPU por pasada no vale ni para el reparto | menor | Mi `rendimiento.json` (`medidas[].pasadas[].gpuMs`): luz alta 0,221 ms = luz baja 0,217 ms (piso 1, 1280 × 720); con canvas de móvil albedo/bases/luz 0,59–0,75 ms en todas las medidas; suma de pasadas 2,0–3,96 ms frente a 0,75–1,03 ms del fotograma. `medicion.md` §2 y `medicion.json › definiciones.pasadas` dicen que el reparto vale | Medir en cada medida el coste de una consulta vacía (begin/end sin dibujo) y restarlo; publicar `gpuMs` por pasada sólo si supera 3 × ese suelo, y cambiar el texto de `definiciones.pasadas` a «orientativo; no vale para pasadas pequeñas» |
| **RD-102** · P1 — `sinVsyncMs` por fotograma mide sobre todo la sincronización, y el gobernador de frecuencia no está explicado | menor | Mi `rendimiento.json`: baja `sinVsyncMs.porFotograma.p50` 0,5–0,9 ms frente a `loteMsPorFotograma` 0,12–0,14 ms; piso 1 alta `gpuMs.p50` 0,80 > `sinVsyncMs.p50` 0,50. `medicion.ts:171` enseña el por-fotograma en la tabla | Mostrar en la tabla de `medicion.html` y en `metricas.json › rendimiento.frame` el `loteMsPorFotograma` en lugar del por-fotograma, y añadir a `definiciones.sinVsyncMs` que la GPU va a reloj máximo en el bucle y a reloj bajo a 60 Hz (por eso `gpuMs` puede salir mayor) |
| **RD-103** · P2 / M13 — el % de fotogramas largos cuenta el temblor del vsync | **mayor** | Mi `rendimiento.json`, `intervaloRaf`: `pctLargos` 4,14 / 2,67 / 2,28 / 4,2 / 6,7 / 5,95 / 2,86 / 1,03 / 0 / 0 % con `fpsMedio` 60,0, `peorSegundo` 60 y `max` 17,8–19,1 ms en las diez medidas: ningún fotograma perdido. Con el umbral propuesto (≤ 2 %), seis de diez medidas «fallan» M13 en un equipo que no pierde ni uno | En `perfReport.ts › aggregateLevel`, contar como largo un intervalo ≥ 1,5 × la mediana de los intervalos (un vsync perdido) y dar también «fotogramas perdidos» = Σ (round(intervalo / mediana) − 1); dejar el umbral fijo de 18,2 ms sólo para pantallas que no sean de 60 Hz |
| **RD-104** · P1 / AC-06 — el peor caso no tiene partículas en los pisos 3 y 4 | **mayor** | `particulas.mjs` (70 s de `perf-peor-caso` por piso, `info().frame.particleQuads` cada 30 pasos): pisos 3 y 4 = 0 en las 140 lecturas, en alta y en baja; piso 2 = 94–100 de 250. Es justo donde están las formas `mancha` (vapor, humo) y la capa emisiva (pavesas). `pisoMasCaro` se calcula sin ellas | Añadir a `tests/unit/perfReport.test.ts` (o a una prueba de integración del escenario) que cada piso de `perf-peor-caso` dibuje > 0 partículas tras su precalentamiento, y corregir lo que la haga fallar (zona de los emisores `mundo` de los preajustes 3 y 4 frente a la sala `muestra-lobby`, o el emisor) |
| **RD-105** · P1 — aviso falso «sin partículas» en todo informe | menor | Mi `rendimiento.json › avisos[2]` y la página: «La escena no tiene todavía partículas ni HUD: su coste no está en ninguna cifra»; en la misma medida el piso 1 alta dibuja 173–180 partículas y los pisos 3–5 niebla (`info().frame.fog = true`). Lo añade `perfReport.ts:468` siempre. `medicion.md` §4 y §5 dicen lo mismo | Cambiar el aviso a «sin HUD» y guardar en cada `Medida` los cuadros de partícula (mediana y máximo) y si hubo niebla, leídos de `app.pipeline.lastFrame` |
| **RD-106** · P6 / M16 — primer fotograma > 2 s en red lenta | menor | `carga.mjs`, caché fría, 844 × 390 DPR 3, Metal: 2207 / 2214 / 2209 ms con 1,6 Mbps y 150 ms de RTT; 756–758 ms con 9 Mbps y 70 ms. Orden de peticiones: HTML → `main` y sus modulepreload → trozos de Pixi por `import()` → atlas | Añadir `<link rel="modulepreload">` para los trozos del renderer WebGL de Pixi (o importarlos estáticamente con `pixi.js/webgl`) y cargar los atlas con `Promise.all` (RD-6); repetir la medida con 1,6 Mbps / 150 ms y caché fría; objetivo ≤ 2000 ms |
| **RD-107** · P7 — en un canvas de móvil la mitad del coste de GPU es la presentación, y ningún nivel la reduce | **mayor** | `medicion-gpu-movil/medicion.json` frente a mi `rendimiento.json`: de 1280 × 720 a 2532 × 1170 el fotograma pasa de 0,80 a 1,72 ms (alta) y de 0,75 a 1,39 ms (baja): +0,65–0,9 ms ≈ 45–55 % del total. `baja` mantiene el mismo rectángulo (1920 × 1080), la misma lectura por píxel y la limpieza del canvas completo (`Pipeline.ts:179-186`, `PresentPass.ts:36-44`); el ahorro de `baja` medido es del 5–20 % | En `baja`, dimensionar el búfer de dibujo del canvas al rectángulo entero de presentación (1920 × 1080 en un 2532 × 1170, centrado por CSS) en lugar del tamaño físico completo, y una variante del shader de composición con `#define SIMPLE` sin `bayer4`, `hash12` ni sondas; medirlo con `medicion.html` en el Primario antes de decidir el nivel por defecto |
| **RD-108** · P1 — las mallas dinámicas de cono y halo frenan el bucle encadenado | menor | `descomp.mjs`, piso 1 alta: lote 0,96 ms; sin cono 0,93 ms; sin cono ni halo **0,14 ms**; baja 0,14 ms. La CPU medida a 60 Hz sólo cambia 0,1 ms entre esos casos, así que lo probable es una espera por reescribir cada fotograma el mismo búfer de vértices que la GPU aún está leyendo (`LightMeshes.ts:76-77`), además del recálculo de RD-4. En una GPU de móvil por teselas es un riesgo de parón. Causa no confirmada | Alternar 2–3 búferes de vértices por malla dinámica (uno por fotograma en vuelo) y recalcular el polígono sólo si cambian origen redondeado u orientación (RD-4); volver a medir el lote con cono y halo |
| **RD-109** · P1 / P7 — el bucle real sin límite contradice a la sonda: `baja` sale más lenta | menor | `uncapped.mjs` / `uncapped2.mjs` (juego real, `--disable-gpu-vsync --disable-frame-rate-limit`, 1280 × 720): baja 781–812 fps en los cinco pisos (intervalo p50 1,7–2,1 ms; CPU de `app.render` p50 0,1 / **p95 2,3–2,4 ms**); alta 897–1949 fps (CPU p50 0,6–1,0 / p95 0,8–1,2). La sonda en lote dice que `baja` es ~7 × más barata | Grabar 5 s de `baja` en el panel Performance de Chrome con `?debug` para localizar la llamada que bloquea ~2 ms uno de cada ~20 fotogramas; hasta tenerlo, no citar ningún ahorro de `baja` medido en escritorio |
| **RD-110** · P1 / RD-3 — `medicion.html` es mejorable para quien mide en el móvil | menor | `medicion-ci/3-resultado.png` (844 × 390 DPR 3): la tabla queda bajo el pliegue y sólo se ve su cabecera; no hay pantalla completa aunque las instrucciones la piden; el resultado de 12 min sólo vive en memoria (`medicion.ts:201-263`) | Al terminar, pintar la tabla antes del formulario y guardar cada medida en `localStorage` según acaba (con opción de exportar lo guardado); llamar a `document.documentElement.requestFullscreen()` al pulsar «Iniciar» |
| **RD-111** · P1 (CPU) — basura por partícula y fotograma | menor | `ParticlePass.ts:206-212`: `pos.set([...])`, `local.set([...])` y 4 × (`tint.set`, `param.set`, `lightP.set`) con arrays literales: 14 arrays por partícula y fotograma (~2500 con 180 partículas) | Escribir los valores por índice en los `Float32Array` (sin arrays intermedios) y subir sólo el tramo usado, como ya hace `commit()` |

Ninguno es `bloqueante`: ninguno rompe un invariante ni un AC con evidencia; AC-06 queda **sin evidencia**, no fallado. Los `mayor` son de medida (RD-103, RD-104) y de margen (RD-107), y la regla de §5 impide que una cifra de portátil bloquee.

## Estado de los hallazgos de la ronda 1 (área Rendimiento)

| ID | Estado | Cifra / motivo |
|---|---|---|
| RD-1 (cifras = vsync) | **parcial** | Hay GPU por fotograma (consultas de tiempo, 0 disjoint) y bucle sin vsync: el p50 ya no es el periodo del vsync (GPU 0,74–1,72 ms). Pero el desglose por pasada no vale (RD-101), el sin-vsync por fotograma mide la sincronización (RD-102) y las formas de medir no coinciden (RD-109) |
| RD-2 (escena no es el peor caso) | **parcial** | `perf-peor-caso` tiene todas las luces, cono, halo, recorrido y parpadeo, en 5 pisos × 2 calidades × 60 s. Le faltan las partículas de los pisos 3 y 4 (RD-104) |
| RD-3 (nada vale para el móvil) | **sigue abierto** | Ya hay herramienta (`medicion.html`, funciona a DPR 3 con GPU real); Primario sin registrar (P-04); ninguna medida en un móvil |
| RD-4 (visibilidad cada fotograma) | sigue abierto | `LightPass.ts:256-271` sin cambios; ver RD-108 |
| RD-5 (`bayer4` con índice dinámico) | sigue abierto | `composite.frag:52-57,151-158`; el mismo patrón se ha copiado en `fog.frag:31-36` y `particle.frag` |
| RD-6 (carga serial de atlas) | sigue abierto | `KitSource.ts:153-163` sin cambios; ver RD-106 |
| RD-7 (`baja` sólo ahorra 12–14 %) | **parcial** | Gradientes horneados, sin polígonos, sin niebla, presentación entera. Ahorro de GPU medido 5–8 % (1280 × 720), ~25 % con niebla, 17–20 % con canvas de móvil; tramado y grano siguen calculándose; sin capturas de `baja` en la evidencia; sin medir en el Primario (RD-107, RD-109) |
| RD-8 (cuatro cifras de draw calls) | **corregido** | Una definición; mediana = máximo en las 16 medidas que hice; guarda las unidades de textura |
| RD-9 (una textura por silueta) | sigue abierto | Bases = 2 llamadas en Metal (16 unidades), 1 en SwiftShader (32) |
| RD-10 (M15 sin canvas) | **corregido** | Canvas físico medido: 2532 × 1170 = 11,30 MB por búfer; total 18,3–40,9 MB |
| RD-11 (asignaciones por fotograma) | sigue abierto | Sin cambios; las partículas añaden más (RD-111) |

## Regresiones
- **M14 draw calls:** 10 → 12 (alta; 13 en el piso 5): +20–30 %, por encima del margen de +10 %. Explicación: partículas (1–2 llamadas), niebla (1) y la viñeta como pasada propia; sigue muy por debajo de 60. En `baja`: 8–9.
- **M15 memoria de texturas:** 6 648 516 B → 7 316 264 B (+10,0 %, justo en el margen). Explicación: gradientes horneados de `baja` (siempre reservados) y los RT nuevos.
- **M16 bundle:** ≈ 216 → ≈ 222 KB gzip (+3 %), dentro del margen.
- Notas: ninguna baja.

## Lo que no pude verificar
- **Cualquier móvil.** No hay Primario registrado (P-04) ni tengo un dispositivo. No sé si Chrome Android expone `EXT_disjoint_timer_query_webgl2`, cuánto cuesta allí la sincronización del bucle sin vsync ni el estrangulamiento térmico tras 12 min.
- **La causa de RD-104** (pisos 3 y 4 sin partículas en el escenario) **y de RD-109** (bloqueos de ~2 ms en `baja` en el bucle sin límite). Las dejo como observaciones con reproducción.
- **La causa de RD-108.** La espera por reescribir el búfer es mi hipótesis; no la confirmé con una traza.
- **El coste de la niebla con canvas de móvil**: en el M5 queda dentro del ruido; a 1280 × 720 es +0,2 ms.
- **Si `baja` cumple AC-01, AC-03, AC-04 y AC-05.** Sólo hice cinco capturas internas en `baja` para ver qué pierde (fuga del cono a través del muro, bandas duras); la lectura la juzga otro crítico.
- **El primer movimiento** (GDD §9): mido el primer fotograma, no el primer movimiento por entrada del jugador (no hay control del jugador en este puente).
- **Repeticiones:** una ejecución completa por perfil; el ruido entre repeticiones sólo lo estimo por la dispersión entre pisos con el mismo trabajo (CPU 0,1–0,8 ms; GPU ±3 % en `baja`).
- **Pérdida de contexto con `baja`**: existe `scripts/capture/contexto-check.ts`, no lo ejecuté.
