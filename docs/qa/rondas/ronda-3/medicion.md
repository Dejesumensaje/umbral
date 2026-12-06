# Medición de rendimiento — Ronda 3

> **Nada de este documento vale para AC-06.** La puerta de AC-06 es una medición hecha por una persona en el dispositivo **Primario** de [`dispositivos.md`](../../dispositivos.md), que sigue sin registrar (P-04). Las cifras de aquí salen de un portátil y de un render por software: sirven para comprobar que la herramienta mide y para comparar antes y después en el mismo equipo. AC-06 sigue **sin evidencia**.

Responde a RD-101, RD-102, RD-103, RD-105, RD-109 y RD-110 de `ronda-2/rendimiento.md`, el informe del crítico de Rendimiento (en la rama del kit de QA). Lo que no cambia (piezas, cómo se ejecuta) está en [`ronda-2/medicion.md`](../ronda-2/medicion.md) §1, §3 y §4; aquí sólo va lo nuevo.

## 1. Qué cambia

| Hallazgo | Qué hace ahora la herramienta | Dónde |
|---|---|---|
| RD-103 (M13) | Un intervalo de rAF es **largo** si es ≥ `factorIntervaloLargo` × la mediana de los intervalos (1,5: ha saltado al menos un vsync). **Fotogramas perdidos** = Σ max(0, round(intervalo / mediana) − 1). El % sobre el umbral fijo de 18,2 ms se sigue guardando aparte (`intervaloRaf.pctLargos`, `largos[].pctSobreUmbralFijo`), sólo para pantallas que no son de 60 Hz | `perfReport.ts › largosRelativos`; `medicion.json › factorIntervaloLargo` |
| RD-101 | En cada fotograma con consultas por pasada, justo después de la primera pasada, dos suelos: una **consulta vacía** y una consulta alrededor de una **pasada vacía** de Pixi (destino de 1 × 1, limpieza, sin dibujos). El suelo es el mayor p50 de los dos. La GPU de una pasada sólo se publica si su p50 supera `factorSueloConsulta` (3) × consultas de esa pasada × suelo; si no, `gpuEstado: "bajoElRuido"` y sin cifra. Los suelos no entran en `cpuMs` | `perfProbe.ts`; `perfReport.ts › sueloGpu`, `gpuPasada` |
| RD-102 | La tabla de `medicion.html` y `metricas.json › rendimiento.frame` dan el **lote** (`loteMsPorFotograma`) con su tamaño (`tamanoLote`), no el por-fotograma. `definiciones.sinVsyncMs` y un aviso en el JSON y en la página explican que por fotograma domina la sincronización y que en el bucle la GPU va a su reloj máximo y a 60 Hz a uno más bajo (por eso `gpuMs` puede salir mayor que el lote) | `medicion.json`; `medicion.ts` |
| RD-105 | El aviso pasa a «sin HUD». Cada medida guarda `escena`: cuadros de partícula por fotograma (mediana y máximo) y fotogramas con niebla, leídos de `Pipeline.lastFrame` tras cada fotograma medido. Sale en la tabla («Partículas med. / niebla») y en `metricas.json › rendimiento.escena` | `perfProbe.ts › sceneOf`; `perfReport.ts` |
| RD-110 | Al terminar, la tabla va **arriba** del panel, seguida de los botones de exportar; las celdas no se parten. Cada medida se guarda en `localStorage` (`medicion.json › claveGuardado`) al acabar, con `try/catch`; al recargar, la página recupera lo guardado (terminado o a medias, con aviso «Recuperada» e «Incompleta: k de n»), lo enseña y lo deja exportar; «Borrar lo guardado» lo quita. Si el navegador no deja guardar, la página mide igual y lo dice. «Iniciar» pide pantalla completa antes de cualquier `await`; si falla, sigue y el JSON lo avisa (`pantalla.pantallaCompleta`). Todos los textos nuevos, en `medicion.json` | `medicion.ts`; `medicion.html` |
| RD-109 | Investigado; la causa no está en la sonda ni es un coste de `baja`. Ver §4 | — |

## 2. Cómo se comprobó

Equipo: Apple M5, macOS, pantalla integrada de 60 Hz, **enchufado, batería al 80 % sin cargar** al empezar y al acabar (`pmset -g batt`). Máquina compartida con otros agentes. Chromium de Playwright con ANGLE Metal. El rAF fue a 60,0 Hz en todas las medidas. Build: `0f5dc4c` más los cambios sin commit de esta sesión.

| Comando | Resultado |
|---|---|
| `npm run typecheck` | sin errores |
| `npm test` | 261 tests, todos pasan (`perfReport.test.ts`: 29 → 51) |
| `npm run build` | correcto |
| `npm run capture -- --ronda 3 --perfil gpu --modos rendimiento --out artifacts/ronda-3/medicion` | 10 medidas (5 pisos × 2 calidades, 10 s + 60 s cada una), 1280 × 720 a DPR 1, `no disponible: 0`, 09:36–09:48. Se ejecutó con `--url` contra un `vite preview` ya abierto, porque el que arranca el script no respondió a tiempo una vez con la máquina cargada |
| `node scripts/capture/medicion-check.ts --pisos 1,2,3,4,5 --s 2 --viewport 844x390@3` (SwiftShader) | correcta: 10 medidas; tabla de 11 filas arriba y visible sin desplazar; recarga tras terminar → 10 de 10 recuperadas; recarga a mitad → 1 de 10, incompleta; «Borrar» borra; sin `localStorage` mide igual. Capturas en `artifacts/ronda-3/medicion-check-ci/` |
| `node scripts/capture/medicion-check.ts --perfil gpu --pisos 1,4 --s 5 --n 300 --viewport 844x390@3` | correcta con GPU (Metal) y canvas de 2532 × 1170; la misma recuperación. Pantalla completa: **no concedida** en Chromium con ventana bajo Playwright; la página siguió y lo avisa |

Los tests puros de RD-103 usan series sintéticas: el temblor del vsync sin pérdidas da 0 largos y 0 perdidos (y > 2 % con el umbral fijo); 1, 2 y 4 vsync perdidos dan 3 largos y 7 perdidos; el límite 1,5 × mediana; un equipo que va siempre a 30 fps; intervalos más cortos que la mediana.

## 3. Cifras (M5, Metal, mismas medidas)

**RD-103, antes → después sobre los mismos intervalos:**

| Piso | Calidad | % > 18,2 ms (antes) | % largos ≥ 1,5 × mediana (después) | Fotogramas perdidos | FPS medio | Peor segundo | Intervalo máx. |
|---|---|---|---|---|---|---|---|
| 1 | alta | 11,89 | 0 | 0 | 60,0 | 60 | 18,8 ms |
| 1 | baja | 12,20 | 0 | 0 | 60,0 | 60 | 18,7 |
| 2 | alta | 12,92 | 0 | 0 | 60,0 | 60 | 18,7 |
| 2 | baja | 12,11 | 0 | 0 | 60,0 | 60 | 18,7 |
| 3 | alta | 5,72 | 0 | 0 | 60,0 | 60 | 18,8 |
| 3 | baja | 4,36 | 0 | 0 | 60,0 | 60 | 18,7 |
| 4 | alta | 4,33 | 0 | 0 | 60,0 | 60 | 18,7 |
| 4 | baja | 3,36 | 0 | 0 | 60,0 | 60 | 18,7 |
| 5 | alta | 3,28 | 0 | 0 | 60,0 | 60 | 18,7 |
| 5 | baja | 3,61 | 0 | 0 | 60,0 | 60 | 18,7 |

Mediana de los intervalos: 16,7 ms en las diez (umbral de largo 25,0 ms). Con el criterio antiguo las diez «fallaban» M13 (≤ 2 %) sin perder un fotograma. Con SwiftShader, que sí pierde fotogramas, el criterio nuevo los cuenta (p. ej. piso 5 baja: 55,5 fps, 8,2 % largos, 9 perdidos).

**RD-101, suelo de la consulta:**
- Consulta vacía: **0 ms** en todas las medidas. ANGLE Metal no cobra la consulta, sino partir el fotograma.
- Pasada vacía **a mitad de fotograma**: p50 0,16–0,17 ms, p95 0,28–0,35 ms. Antes de `app.render`, con la GPU parada, la misma pasada vacía medía 0,017 ms: por eso el suelo se toma después de la primera pasada.
- Con el suelo de 0,17 ms y el factor 3, a 1280 × 720 **todas las pasadas salen «bajo el ruido» salvo la presentación en los pisos 3–5 en `alta`** (0,51–0,57 ms; neto 0,35–0,40). Con el canvas de un móvil (2532 × 1170) se publican también albedo y, en el piso 4 alta, composición. Es lo que se puede afirmar: el resto del reparto no se distingue del coste de medirlo.
- Prueba aparte con una sola pasada medida por fotograma, rotando: la suma de pasadas sale **mayor** (2,3 ms frente a 1,6 ms con todas a la vez y 0,8 ms el fotograma entero). Las llamadas pequeñas de composición (partículas, capa) dan 0,34–0,46 ms cada una medidas solas. El coste está en partir el fotograma, no en la consulta, y no es aditivo: **el desglose por pasada sigue sin valer como reparto fino** aunque se reste el suelo. La definición del JSON lo dice.

**RD-102:** `baja`, lote 0,13–0,26 ms frente a 0,5–1,3 ms por fotograma; `alta`, lote 1,08–1,26 ms (n = 600). `gpuMs` p50: alta 0,82–1,05, baja 0,78–0,84 ms.

**RD-105:** partículas (mediana por fotograma), alta / baja: piso 1 179 / 60, piso 2 99 / 30, **pisos 3 y 4: 0 / 0**, piso 5 145 / 58. Niebla en 3600 de 3600 fotogramas en los pisos 3–5 en `alta`, ninguno en `baja`. Los pisos 3 y 4 siguen sin partículas en el escenario (RD-104, del render: sin tocar).

## 4. RD-109: por qué `baja` sale más lenta en el bucle sin límite

Reproducido con el juego real (`?debug&capture=1`, `startPerf`/`stopPerf`), Chromium con `--disable-gpu-vsync --disable-frame-rate-limit`, 1280 × 720, y traza de Chromium por CDP (scripts fuera del repo, en el scratchpad de la sesión: `rd109/bisect.mjs`, `trace.mjs`, `why.mjs`, `uploads.mjs`). Piso 1, 2 s por variante:

| Variante | fps | Hilo principal esperando al búfer de órdenes (`WaitForGetOffset`) | Hilo principal del proceso GPU (`CrGpuMain`) ocupado |
|---|---|---|---|
| alta | 1876 / 887 (dos pasadas) | 1232 / 1474 ms | 1995 / 1993 ms (100 %) |
| baja | 658 / 801 | 1791 / 1753 ms | 152 / 183 ms |
| alta sin cono ni halo | 663 | 1757 ms | 157 ms |
| baja sin cono ni halo | 735 | 1627 ms | 255 ms |
| alta, albedo plano | 1150 | 1603 ms | 1993 ms |
| baja, albedo plano | 809 | 1788 ms | 147 ms |

Conclusión:

1. **Los fps del bucle sin límite no ordenan el coste.** `alta` sin cono ni halo hace menos trabajo y sale a 663 fps, por debajo de `alta` completa; la misma `alta` da 1876 y 887 fps en dos pasadas seguidas.
2. Hay dos regímenes. Con cono y halo, el proceso GPU está ocupado el 100 % del tiempo. Sin ellos (`baja`, `alta` sin cono ni halo, albedo plano), el proceso GPU está parado ~90 % del tiempo y el hilo principal está bloqueado dentro de `app.render` en `CommandBufferHelper::WaitForAvailableEntries` → `WaitForGetOffset`: espera a que el proceso GPU acepte más órdenes, y éste no está trabajando. Es el ritmo con que Chromium deja avanzar el contexto cuando no hay límite de fotogramas, no el coste de la escena. Ése es el p95 de 2,3–2,4 ms de `app.render` en `baja` que vio el crítico. Qué espera exactamente el proceso GPU no se ve en la traza: no lo confirmé.
3. **No es la sonda ni es un coste de `baja`.** No hay recolección de basura ni tareas largas de JS en esas esperas.
4. **Lo que sí es del render (para quien lo lleve, sin tocar aquí):** el proceso GPU gasta **~1,1 ms de CPU por fotograma con cono y halo** frente a **~0,12 ms sin ellos** (`CrGpuMain` / fotogramas). Contando las llamadas a WebGL a 60 Hz: cono y halo añaden **~53 KB de `bufferSubData` por fotograma** (103 KB frente a 49 KB en `alta` sin ellos y en `baja`). El lote de la sonda lo refleja (alta 1,1–1,3 ms frente a baja 0,13 ms). Refuerza RD-108 (mallas dinámicas reescritas cada fotograma; recalcular sólo si cambian y alternar búferes). Qué hace ANGLE con esas subidas para costar 1 ms no lo confirmé.

Recomendación: no usar el bucle con `--disable-frame-rate-limit` para comparar calidades. Para el coste encadenado, el lote; para la GPU, `gpuMs`.

## 5. Lo que no funciona o no se ha verificado

- **Ninguna medida en un móvil real.** La recuperación tras recarga, la pantalla completa y el `wakeLock` sólo se han probado en Chromium de escritorio con viewport de móvil. La pantalla completa la concedió Chromium sin ventana y la denegó el de ventana: en un Android real no lo sé.
- **El reparto por pasada no queda arreglado**, sólo acotado: se publica menos y se dice por qué (§3).
- Una ejecución completa con GPU. Las pruebas cortas del mismo día dieron cifras por pasada que cambian hasta 3 × entre ejecuciones (luz alta 0,21 → 0,08 ms), compatible con cambios de reloj de la GPU.
- La regla M13 de la [rúbrica](../RUBRICA.md) sigue diciendo «% de fotogramas > 18,2 ms». Cambiarla por el criterio relativo es decisión de QA. La herramienta da las dos cifras.
- Durante la medida la línea de progreso sigue encima del canvas (una capa más de composición); ahora lo dice un aviso.
- `medicion-check.ts` sigue sin script en `package.json` ni test propio.
