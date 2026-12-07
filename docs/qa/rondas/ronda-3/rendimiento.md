# Informe — Rendimiento — Ronda 3
**Veredicto:** aprobado con hallazgos (ningún `bloqueante`; 1 `mayor` abierto de la ronda 2, RD-107, que empeora; 4 `menor` nuevos. **AC-06 sigue sin evidencia**: ninguna cifra de este informe vale para esa puerta, que la decide una persona en el Primario)
**Build / commit:** `8681388` (árbol `umbral-wt/render`, rama `feat/R-03-camara-luz`, limpio)   **Comparado con:** ronda 2 (`ronda-2/rendimiento.md`, build `0f5dc4c`)

Qué ejecuté (salida fuera del repo, en `/private/tmp/claude-501/critica-r3-rendimiento/`). Equipo: Apple M5, macOS, pantalla integrada Liquid Retina de 60 Hz. **Enchufado, batería al 80 %, sin cargar**, al empezar y al acabar (`pmset -g batt`). Máquina compartida con otros agentes: carga media 6–9,6 durante la sonda completa y 2,5–4 durante el resto. Chromium de Playwright, ANGLE Metal. El rAF fue a **60,0 Hz en todas las medidas** (16 con la sonda y 6 con `medicion.html`).

| Comando | Resultado |
|---|---|
| `npm run build` | correcto, 89 ms |
| `npm run capture -- --ronda 3 --perfil gpu --modos rendimiento --out /private/tmp/claude-501/critica-r3-rendimiento` | 10 medidas (5 pisos × 2 calidades, 10 s + 60 s), 1280 × 720 a DPR 1, `no disponible: 0`, 14:39–14:51. Salida: `…/ronda-3/rendimiento.json` y `metricas.json` |
| `node scripts/capture/medicion-check.ts --url … --perfil gpu --viewport 844x390@3 --pisos 1,4,5 --calidades alta,baja --s 15 --n 600 --out …/medicion-gpu-movil` | correcta: 6 medidas con GPU (Metal) y canvas físico 2532 × 1170; recarga tras terminar 6/6; recarga a mitad 1/6, incompleta; sin `localStorage` mide igual. Pantalla completa no concedida (Chromium con ventana) |
| `scripts/descomp3.mjs` (mío) a 1280 × 720 y a 844 × 390 DPR 3, pisos 1 y 4 | `alta`, `alta` sin cono, `alta` sin cono ni halo y `baja`, 8 s cada una, con `gpuMs` y lote de 1200 fotogramas. `…/descomp-1280.txt`, `…/descomp-movil.txt` |
| `scripts/rd110.mjs` (mío), Chromium headless 844 × 390 DPR 3 con tacto | recarga a mitad de la 4.ª de 6 medidas, y luego pulsar el botón principal. `…/rd110/` |
| `carga.mjs` (el de la ronda 2), caché fría, 844 × 390 DPR 3, Metal | primer fotograma con red local, 9 Mbps / 70 ms y 1,6 Mbps / 150 ms, 3 repeticiones. `…/carga.txt` |

`artifacts/ronda-3/metricas.json` salió con SwiftShader: de ahí sólo uso llamadas de dibujo, memoria, partículas y la coherencia entre fotogramas perdidos y FPS, no los tiempos.

Métodos de medida acordados para la ronda: no aplican a esta área (son de contraste y color). Uso M12–M16 con las salvedades de cada fila.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| P1 | Tiempo de fotograma | 7 | +1 (6 → 7) |
| P2 | Fotogramas largos | 8 | +3 (5 → 8) |
| P3 | Draw calls | 8 | = |
| P4 | Memoria de texturas | 8 | = |
| P5 | Tamaño del bundle | 8 | = |
| P6 | Primer fotograma / primer movimiento | 6 | = |
| P7 | Coste de la capa de luz (alternativa barata) | 4 | −1 (5 → 4) |

- **P1 = 7.** El escenario ya es el peor caso completo (partículas en los cinco pisos: RD-104 corregido), la tabla da el lote (RD-102 corregido) y los avisos son ciertos (RD-105 corregido). No llega a 8 porque el reparto por pasada sigue sin valer y ahora publica cifras imposibles (RD-201), y porque el coste encadenado más grande, las mallas de cono y halo, sigue igual (RD-108).
- **P2 = 8.** El criterio relativo a la mediana deja de contar el temblor del vsync: 0 largos y 0 perdidos en las 16 medidas con GPU, mientras el umbral fijo de 18,2 ms marca hasta un 5,0 % (piso 5 `baja`, canvas de móvil). Con SwiftShader, que sí pierde fotogramas, los perdidos cuadran exactamente con el FPS (piso 1 `alta`: 374 perdidos frente a 60 × (60 − 53,77) = 374; lo mismo en las diez medidas). Queda RD-202 (pantallas de 90/120 Hz) y que la rúbrica §7 siga definiendo M13 con el umbral fijo.
- **P7 = 4.** `baja` ahorra menos que en la ronda 2: con el canvas de un móvil, **nada en el piso 1** (1,53–1,61 frente a 1,51–1,57 ms en `alta`) y un 11–14 % en los pisos 4 y 5. La presentación, que es casi la mitad del coste en ese canvas, sigue igual en las dos calidades (RD-107), y `baja` ha subido de coste (RD-203).

**Métricas M12–M16 (M5, Metal; no valen para AC-06)**

| Métrica | Valor medido | Objetivo | Validez |
|---|---|---|---|
| M12 GPU por fotograma (`gpuMs`, 1 de cada 2 fotogramas, n = 1800) | 1280 × 720: `alta` p50 0,87–1,21 / p95 1,18–2,32 ms; `baja` p50 0,82–0,91 / p95 1,14–1,54. Canvas 2532 × 1170: `alta` p50 1,51–1,82 / p95 1,78–2,15; `baja` p50 1,53–1,61 / p95 1,84–1,95 | p50 ≤ 12, p95 ≤ 16,7 (propuesto) | Válida en el portátil a 60 Hz; 18 000–19 800 consultas resueltas por medida, 0 descartadas por disjoint |
| M12 lote sin vsync | 1280 × 720: `alta` 0,50–1,30 ms; `baja` 0,16–0,20. Canvas de móvil: `alta` 1,37–1,81; `baja` 0,20–0,31 | — | Válida como coste encadenado de CPU + GPU a reloj máximo. Varía entre ejecuciones del mismo piso (piso 4 `alta`: 0,50 en la sonda, 1,21–1,30 en `descomp3`) |
| M13 largos (≥ 1,5 × mediana) y perdidos | 0 % y 0 en las 16 medidas con GPU (mediana 16,7 ms, umbral 25,0). Umbral fijo de 18,2 ms: 0–1,36 % (1280 × 720) y 0–5,0 % (canvas de móvil) | ≤ 2 % (propuesto) | **Válida** en una pantalla de 60 Hz (RD-103 corregido); ver RD-202 para otras frecuencias |
| M14 llamadas de dibujo | `alta` 12 (pisos 1–2), 13 (3 y 5), 14 (4); `baja` 9 (1, 2, 3, 5), 10 (4). Mediana = máximo en las 16 medidas | ≤ 60 (propuesto) | Válida |
| M15 memoria | texturas y RT 6,98 MB (estimación) / 6,71 MB (Pixi); canvas 2532 × 1170: 11,30 MB por búfer, total 18,28 MB con uno y 40,88 MB con tres | ≤ 64 MB (propuesto) | Estimación RGBA8, no lectura de la GPU |
| M16 transferencia y primer fotograma | 17 peticiones, **198 KiB** (brotli, atlas incluidos). Primer fotograma: local 78–80 ms (152 la primera vez); 9 Mbps / 70 ms: 815–817 ms; **1,6 Mbps / 150 ms: 2266–2277 ms** | ≤ 1500 KB; ≤ 2000 ms | Válida para la red; la CPU del M5 no es la del móvil |

**Lo que pedía la ronda, punto por punto**

- **RD-103 (temblor del vsync):** corregido. Ver P2. Además, la tabla de `medicion.html` da `% largos (≥ 1,5 × mediana)` y `Fotogr. perdidos` (`medicion-gpu-movil/3-resultado.png`).
- **RD-101 (reparto por pasada):** parcial. Ahora hay un suelo medido y una regla de publicación, y el JSON dice «orientativo». Pero en mi ejecución la regla publica cifras **mayores que el fotograma entero**, y lo que se publica cambia de una ejecución a otra (RD-201).
- **RD-108 (cono y halo):** sigue abierto, sin cambios en `LightMeshes.ts`. Con GPU, lote de `alta` 1,04–1,06 ms frente a 0,16 sin cono ni halo (piso 1, 1280 × 720); 1,37–1,48 frente a 0,21 con el canvas de móvil. **Sin cono pero con halo, el lote sigue en 1,04 / 1,26 / 1,39 / 1,68 ms**: casi todo el coste lo pone la malla del halo. A 60 Hz no se ve en `gpuMs` (0,83–0,95 ms en las tres variantes): es trabajo del proceso GPU por fotograma (`medicion.md` §4 lo cifra en ~53 KB de `bufferSubData` por fotograma), no tiempo de GPU. Es el 80–85 % del lote de `alta`.
- **RD-104 (partículas en todos los pisos):** corregido. `perf-peor-caso` usa `particulas: "completo"`; mediana de cuadros por fotograma en `alta` / `baja`: piso 1 179 / 60, piso 2 224 / 80, piso 3 24 / 10, piso 4 68 / 27, piso 5 147 / 59. Los pisos 3 y 4 están en su régimen estable (vapor a 6/s × 3–5 s de vida ≈ 24; pavesas + humo ≈ 68). No hay test que lo vigile (el fix de la ronda 2 lo pedía): queda como observación, no hallazgo.
- **RD-107 (`baja` con canvas de móvil):** sigue abierto y empeora. Ver P7 y la tabla de hallazgos.
- **RD-110 (`medicion.html` a 844 × 390 DPR 3):** corregido en lo que pedía: tabla arriba sin desplazar (filas a y = 93–159 px de 390), «Iniciar» pide pantalla completa y avisa si no la consigue, cada medida se guarda y se recupera tras recargar a mitad (`rd110`: 3 de 6, «Incompleta: 3 de 6 medidas»; `medicion-gpu-movil/5-incompleto.png`), y «Borrar lo guardado» borra. Lo nuevo que falla va en RD-204.

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **RD-201** · P1 — el reparto por pasada publica cifras mayores que el fotograma entero, y lo que se publica cambia entre ejecuciones | menor | Mi `ronda-3/rendimiento.json` (1280 × 720): `composicion` `gpuEstado: "medida"` en las diez medidas, p50 1,55–3,09 ms y **neto 1,04–2,40 ms**, frente a un fotograma entero (`gpuMs.p50`) de 0,82–1,21 ms; `presentacion` medida en las diez (neto 0,49–0,88). Suma de pasadas 2,91–4,96 ms = 3,3–4,4 × el fotograma (ronda 2: 2,5–3,9 ×). El suelo (`gpuPasadaVaciaMs`) es 0,17 ms a 1280 × 720 y **0,59–0,63 ms con canvas de 2532 × 1170** (`medicion-gpu-movil/medicion.json`), donde todas las pasadas salen `bajoElRuido`. `ronda-3/medicion.md` §3 dice que a 1280 × 720 sólo se publicaba la presentación de los pisos 3–5 en `alta`, y que con canvas de móvil se publicaban albedo y composición: lo contrario de lo que sale aquí. Un suelo que depende del canvas no es el coste fijo de una consulta | Quitar la cifra de GPU por pasada del informe y de la tabla, y sustituirla por un reparto **por ablación**: `gpuMs` del fotograma entero con cada elemento apagado en medidas cortas seguidas (cono, halo, niebla, partículas, línea de contacto clara), dando la diferencia con su p50 y p95. Hasta entonces, marcar como `incoherente` y no publicar toda pasada cuyo neto supere el `gpuMs.p50` del fotograma |
| **RD-202** · P2 / M13 — con una pantalla de 90 o 120 Hz, «largos» cuenta como perdidos fotogramas que cumplen AC-06 | menor | `perfReport.ts › largosRelativos`: el umbral es 1,5 × la mediana. A 120 Hz (mediana 8,3 ms) un fotograma de 16,7 ms (60 fps, que cumple ≥ 55) cuenta como largo y perdido. La tabla de `medicion.html` sólo enseña `% largos (≥ 1,5 × mediana)` y `Fotogr. perdidos`, sin la mediana ni el % sobre 18,2 ms (`medicion-gpu-movil/3-resultado.png`). La rúbrica §7 sigue definiendo M13 con el umbral fijo | En la tabla, poner la mediana en la cabecera de la columna (`% largos (≥ 1,5 × 16,7 ms)`) y, si la mediana es < 15 ms, añadir la columna `% > 18,2 ms`; en `ronda-3/medicion.md`, decir que la cifra que decide AC-06 es `peorSegundo` y `fpsMedio`, no `largos`. Que QA actualice la definición de M13 en la rúbrica |
| **RD-203** · P7 — `baja` cuesta más que en la ronda 2 y en el piso 1 ya no ahorra nada | menor | `gpuMs.p50` de `baja` con el mismo equipo y el mismo escenario: 1280 × 720, **0,74–0,78 → 0,82–0,91 ms**; canvas de móvil, **1,39–1,41 → 1,53–1,61 ms** (dos ejecuciones: `descomp-movil.txt` y `medicion-gpu-movil/medicion.json`). Lote de `baja` a 1280 × 720: 0,12–0,14 → 0,16–0,20 ms. Piso 1 con canvas de móvil: `baja` 1,53 / 1,57 / 1,61 ms frente a `alta` 1,51 / 1,53 / 1,57. Entre las dos rondas, el trabajo nuevo por píxel en las dos calidades es la línea de contacto clara: `composite.frag:165-169` lee `uWalls` (`wallAt`) y llama a `bayer4` en **cada píxel de suelo**, antes de saber si está dentro del radio de Daniel. Causa no confirmada (el gobernador de frecuencia también puede subir el tiempo de una carga más ligera) | En `composite.frag`, calcular `dg` y salir antes de `wallAt` y `bayer4` si `dg > uLineGate.z + uLineGate.w`. Después, repetir `descomp3` con canvas de móvil: `baja` debe volver a ≤ 1,41 ms o a menos que `alta` en el piso 1 |
| **RD-204** · P1 / RD-3 — `medicion.html` no sigue una medida cortada y borra lo recuperado sin avisar | menor | `rd110` (844 × 390 DPR 3): tras recargar a mitad (3 de 6 recuperadas), el único botón de medir dice «Repetir» y está en y = 698 px, fuera de los 390 del viewport; al pulsarlo, `localStorage` queda vacío al instante (`guardado: null`, `guardadas: 0`) sin pedir confirmación, y la medida empieza otra vez desde el piso 1 (`medicion.ts:335-347`, `store.clear()`). En el móvil, si el sistema mata la pestaña en el minuto 10 de 12, hay que repetir los 12 minutos, y quien pulsa «Repetir» antes de exportar pierde lo recuperado | Si hay una medida incompleta recuperada, enseñar un botón «Seguir (k + 1 de n)» que añada al mismo `Guardado` sólo las medidas que faltan, y pedir confirmación antes de que «Repetir» borre lo guardado |
| **RD-107** (ronda 2, sigue abierto) · P7 — con canvas de móvil la presentación es casi la mitad del coste, y `baja` no la toca | **mayor** | De 1280 × 720 a 2532 × 1170, el fotograma de `baja` sube de 0,82 a 1,53–1,57 ms (+0,71–0,75; piso 1, `descomp`) y el de `alta` de 0,86–0,95 a 1,51–1,53 (+0,6). `PresentPass.ts` y la limpieza del canvas completo no han cambiado; desde ES-103 `alta` también presenta por vecino más cercano, así que la presentación cuesta igual en las dos calidades. Ahorro de `baja` con canvas de móvil: **−4 % a 0 %** en el piso 1 (pares de la misma ejecución), 11–14 % en los pisos 4 y 5 (ronda 2: 17–20 %) | El mismo de la ronda 2: en `baja`, búfer de dibujo del canvas del tamaño del rectángulo entero de presentación (1920 × 1080 en un 2532 × 1170, centrado por CSS) en lugar del tamaño físico completo, y una variante de `composite.frag` con `#define SIMPLE` sin `bayer4`, `hash12`, sondas ni línea clara; medirlo con `medicion.html` en el Primario antes de decidir el nivel por defecto |

Ninguno es `bloqueante`: ninguno rompe un invariante ni un AC con evidencia; AC-06 queda **sin evidencia**, no fallado. El único `mayor` (RD-107) es de margen: si el Primario no llega a 55 fps, hoy no hay una alternativa barata creíble.

**Estado de los hallazgos de las rondas 1 y 2 (área Rendimiento)**

| ID | Estado | Cifra / motivo |
|---|---|---|
| RD-1 (cifras = vsync) | **corregido** | `gpuMs` por fotograma creíble y estable (0 disjoint en 16 medidas), lote en la tabla, largos relativos. El reparto por pasada pasa a RD-201 |
| RD-2 (escena no es el peor caso) | **corregido** | Todas las luces, cono, halo, recorrido, parpadeo y partículas en los cinco pisos (RD-104) |
| RD-3 (nada vale para el móvil) | **sigue abierto** | La herramienta está lista para el móvil (salvo RD-204); Primario sin registrar (P-04); ninguna medida en un móvil |
| RD-4 (visibilidad cada fotograma) | sigue abierto | `LightPass.ts` sólo cambia la intensidad (AC-101); el polígono se recalcula igual |
| RD-5 (`bayer4` con índice dinámico) | sigue abierto, más usado | `composite.frag:67-72`; ahora también se llama en la puerta de la línea clara (`:169`) para cada píxel de suelo (RD-203) |
| RD-6 (carga serial de atlas) | sigue abierto | `KitSource.ts:178-181`, `await` por atlas; ver RD-106 |
| RD-7 (`baja` ahorra poco) | **parcial, peor** | Ahorro de GPU a 1280 × 720: 6 % (piso 1), 1 % (piso 2), 32 % (3), 18 % (4), 23 % (5); con canvas de móvil −4 % a 14 %. Ronda 2: 5–8 %, ~25 % con niebla y 17–20 % con canvas de móvil. Ver RD-107 y RD-203 |
| RD-8 (cuatro cifras de draw calls) | corregido (ronda 2) | Sigue: mediana = máximo en las 16 medidas |
| RD-9 (una textura por silueta) | sigue abierto | Bases = 2 llamadas en Metal en las 16 medidas |
| RD-10 (M15 sin canvas) | corregido (ronda 2) | Sigue: 11,30 MB por búfer con canvas de 2532 × 1170 |
| RD-11 (asignaciones por fotograma) | sigue abierto | Sin cambios en `RoomView` ni en las pasadas |
| RD-101 (reparto por pasada) | **parcial** | Hay suelo y regla, y el JSON lo llama orientativo; publica netos mayores que el fotograma (RD-201) |
| RD-102 (sin vsync dominado por la sincronización) | **corregido** | Tabla y `metricas.json` dan el lote con su tamaño (600); definición y aviso explican el gobernador de frecuencia |
| RD-103 (M13 cuenta el temblor) | **corregido** | 0 largos y 0 perdidos en 16 medidas a 60 Hz; perdidos = 60 × (60 − FPS) en las diez de SwiftShader. Queda RD-202 |
| RD-104 (pisos 3 y 4 sin partículas) | **corregido** | 24 y 68 cuadros por fotograma en `alta`; 10 y 27 en `baja` |
| RD-105 (aviso falso «sin partículas») | **corregido** | El aviso dice «sin HUD»; cada medida guarda partículas y niebla (columna en la tabla) |
| RD-106 (primer fotograma > 2 s en red lenta) | sigue abierto | 2266–2277 ms con 1,6 Mbps / 150 ms (ronda 2: 2207–2214); misma cadena de peticiones |
| RD-107 (presentación en `baja`) | **sigue abierto, peor** | Ver tabla de hallazgos |
| RD-108 (mallas de cono y halo) | sigue abierto | Lote `alta` 1,04–1,81 ms frente a 0,16–0,26 sin cono ni halo; casi todo es el halo |
| RD-109 (bucle sin límite contradice a la sonda) | **corregido** (explicado) | `ronda-3/medicion.md` §4 lo traza: con poco trabajo el hilo principal espera al proceso GPU (`WaitForGetOffset`) sin que éste trabaje; los fps sin límite no ordenan el coste. La herramienta recomienda el lote y `gpuMs`. Qué espera el proceso GPU sigue sin confirmar |
| RD-110 (`medicion.html` en el móvil) | **corregido** | Tabla arriba, pantalla completa pedida y avisada, guardado por medida y recuperación. Lo que falta pasa a RD-204 |
| RD-111 (basura en `ParticlePass`) | sigue abierto | `ParticlePass.ts` sin cambios |

## Regresiones
- **P7:** 5 → 4 (RD-107, RD-203).
- **M12 `gpuMs` p50:** `alta` 0,79–1,03 → 0,87–1,21 ms a 1280 × 720 (+0,08–0,18); `baja` 0,74–0,78 → 0,82–0,91 (+0,08–0,13); `baja` con canvas de móvil 1,39–1,41 → 1,53–1,61 (+0,14–0,20). Dentro del margen de +1 ms. Explicación parcial: partículas nuevas en los pisos 3 y 4 (RD-104) y la línea de contacto clara (RD-203, sin confirmar).
- **M14 llamadas de dibujo:** piso 4 `alta` 12 → 14 (+17 %) y piso 3 `alta` 12 → 13 (+8 %), por encima del margen de +10 % en el piso 4. Explicación: son las capas de partículas que antes no se dibujaban (RD-104); siguen muy por debajo de 60. `baja`: 8–9 → 9–10.
- **M16:** transferencia 193 → 198 KiB (+2,6 %); primer fotograma con 1,6 Mbps / 150 ms 2,21 → 2,27 s (+3 %). Dentro del margen, pero sigue por encima de 2000 ms (RD-106).
- **M15:** sin cambio (6,98 MB).

## Lo que no pude verificar
- **Cualquier móvil.** Primario sin registrar (P-04); no tengo dispositivo. No sé si Chrome Android expone `EXT_disjoint_timer_query_webgl2`, si concede la pantalla completa desde «Iniciar», cuánto pesa allí el gobernador de frecuencia ni el estrangulamiento térmico a los 12 minutos.
- **Una pantalla de 90/120 Hz** para RD-202: el razonamiento sale del código y de la definición, no de una medida.
- **La causa de RD-203.** No puedo apagar la línea clara sin tocar contenido o código; la atribución a `composite.frag:165-169` es una hipótesis con la cifra de la regresión como evidencia.
- **La causa de RD-108** dentro de ANGLE (qué hace con ~53 KB de `bufferSubData` por fotograma para costar ~1 ms en el proceso GPU). Sólo mido el efecto en el lote.
- **El coste de la niebla con canvas de móvil**, por separado: con el M5 queda dentro del ruido.
- **Si `baja` cumple AC-01, AC-03, AC-04 y AC-05**, como pide AC-06 para el nivel por defecto: le toca a Diseño y lectura y a Accesibilidad.
- **El primer movimiento** (GDD §9): mido el primer fotograma; en este puente no hay control del jugador.
- **Repeticiones:** una ejecución completa de la sonda y dos parciales (`descomp3`, `medicion-check`). El ruido entre ejecuciones del mismo trabajo: `gpuMs` ±5 %, lote hasta 2,6 × (piso 4 `alta`: 0,50 frente a 1,21–1,30 ms).
- **La pérdida de contexto con `baja`** (`scripts/capture/contexto-check.ts`): no la ejecuté.
