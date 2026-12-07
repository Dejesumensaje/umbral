# Estado de las rondas — lenguaje visual + motor (R-03)

> Léelo al empezar cada sesión y tras cada compactación. Se reescribe al cerrar cada ronda.
> Protocolo: [PLAN §9](../../PLAN.md). Historial: [BITACORA.md](BITACORA.md). Hallazgos: [HALLAZGOS.md](HALLAZGOS.md). Generación: [FAL.md](FAL.md).

**Actualizado:** 2026-12-06 (sesión de Mario) · **Ronda actual:** 3 cerrada — **no pasa sólo por DL-107**, ahora con propuesta en la PR #10 pendiente de William; cuatro críticos aprueban con hallazgos ([diagnóstico](ronda-3/diagnostico.md)) · **Ronda 4 aparcada** por decisión de Mario. Decisiones tras la ronda 3 en la sección siguiente.

## Decisiones de Mario tras la ronda 3 (2026-12-06)

| Tema | Decisión | Dónde |
|---|---|---|
| Ronda 4 | No se lanza por ahora | — |
| Rebase | `feat/R-03-camara-luz` rebasada sobre `main` (R-01 real sustituye al andamio; historia lineal, 39 commits). Los commits nuevos del kit entran en el render **por cherry-pick, no por merge** | PR #9, `a713609` (integración) |
| ADR | El ADR de herramientas del render pasa a **ADR-003, propuesto**; solapa con ADR-002 de `main`. Lo revisa William | PR #9, `7c80968` |
| Velocidad (MV-3) | **4 tiles/s** en `content/balance/player.json` (R-02). La cadencia se fija por sensación y `cyclePx` se deriva: 2 × velocidad / cadencia. Cadencia provisional 2 pasos/s (tope del clip), **la ajusta William**. El patinaje se acepta; M10 pasa a informativa | PR #9, `63caf6f`; RUBRICA V2/M10 |
| Línea de contacto (ES-201, DL-201) | Canto claro dentro del objeto, con el tono de su material y tope 0,46; commit directo, sin ronda de críticos | PR #9, `2d2496e` |
| M4 | Método de la ronda 3 fijado como norma: bordes, ≥ 3:1 a ≤ 3 tiles, charco, ≈ 90 % de oscuridad. Las rondas siguientes sólo ajustan parámetros | visual-style v0.6 §6.1; RUBRICA M4 |
| DL-107 | **Propuesta, pendiente de William:** salas por piso por código con tiles de la rejilla, a R-06/R-07; AC-10 para una sola sala (lobby). No se fusiona sin su visto bueno | PR #10 |
| Nivel `baja` | No se toca hasta la medición de Mario en el S23 con `medicion.html` | — |


## Ramas y PR

| Rama | Contenido | PR | Estado |
|---|---|---|---|
| `visual/R-03-kit-piso-1` | Dirección de arte, estilo v0.5, kit v1, v2 y ronda 2 (Daniel desde clips v4, props redibujados), registro de rondas, cinco informes de la ronda 1, diagnóstico | #5 borrador | En curso |
| `feat/R-03-camara-luz` | Render WebGL, **rebasado sobre `main`** (2026-12-06): render, kit, partículas y medición en historia lineal, integración con R-01, ADR-003, velocidad y cadencia, canto de contacto | #9 borrador | Cabeza `2d2496e`; 311 tests, build y `assets:check` OK |
| `docs/R-03-dl-107-sala-por-piso` | Propuesta DL-107 sobre la spec de R-03 | #10 borrador | **No fusionar sin William** |
| `wip/R-03-particulas` | Fusionada en `feat/R-03-camara-luz` | — | Cerrada (se puede borrar) |
| `wip/R-03-medicion` | Sonda por pasada, cinco pisos y dos calidades, `medicion.html` (`4b80cb9`); fusionada | — | Cerrada (se puede borrar) |
| `wip/R-03-medicion-r3` | Medición de la ronda 3 (`d0b658f`) | — | Fusionada en `feat/R-03-camara-luz`; se puede borrar |
| `fuentes/R-03-generacion` | Rama huérfana con hojas, clips, medidas y herramientas locales | — | No se fusiona nunca. Ver su `LEEME.md` |

Árboles de la sesión de Mario: `../umbral-wt/{render,kit,particulas,medicion}`. Las fuentes de generación están copiadas en `../umbral-wt/render/artifacts/` con las rutas de `tools/*.mjs` cambiadas a este equipo.

## Decisiones vigentes

- Reparto (PLAN §5.1): William, lenguaje visual + render de R-03 en borrador; Mario, R-01, R-02, esquemas, G0/G3 y merges. **Desde el traspaso, la sesión de Mario implementa parte de R-03: el G3 de lo que implemente lo cierra William o una sesión QA que no escribió ese código** (G0, hallazgo B-8).
- Tile 32 px, 640×360 lógicos (VS-16). Daniel 32×48 (ancla [16,46]), Vigía 32×64, Sombra 48×32, Ana 32×48.
- Muro norte de 2 tiles. **El crítico de Estilo midió las referencias y gana el kit (remate 8 + cara 56), no la guía (16 + 48)**: hay que corregir `visual-style.md` §3, no el kit.
- Referencias fijadas en [`assets/source/refs/LOCK.md`](../../../assets/source/refs/LOCK.md). Proyección cenital ¾ ortogonal, **nunca isométrica**.
- Paleta v0.4 (56 colores). Albedo con luz plana; los assets se cuantizan sin los colores reservados (`W4`, `R2`, `G2`, `S1`, `S2`, `A1`).
- Movimiento: clip → fotogramas → medidas → celdas o animación por datos. La fase del ciclo sale de la distancia recorrida. El oeste es el este en espejo.
- Trabajo en paralelo: un árbol de git por constructor, archivos disjuntos, parche de integración corto, y el orquestador fusiona. El pipeline de assets lo hace un agente barato; los críticos se lanzan en cuanto tienen material.
- Tope de generación 75 USD; gastado ≈ 1,22 USD (los clips han entrado en el cupo gratuito).

## Ronda 1 — dónde se quedó (histórico)

| Tarea | Estado |
|---|---|
| Render v2 con el kit (`46ebee1`) | Hecho y verificado: typecheck, 120 tests, build. Capturas en `artifacts/ronda-1/render-v2/` (local; se regeneran con `npm run build && npm run capture -- --ronda 1`) |
| Kit v2: Vigía (+ caminar desde clip v2), Sombra, Ana, interactuables | Hecho, `assets:check` OK (107 assets) |
| Ajustes persistentes, aviso sin WebGL, pérdida de contexto | Fusionado en `feat/R-03-camara-luz`, **sin enchufar** en `main.ts`/`app.ts` |
| Crítico Accesibilidad y código | Hecho: `ronda-1/accesibilidad-codigo.md` (sobre la v1) |
| Crítico Rendimiento | Hecho: `ronda-1/rendimiento.md` |
| Crítico Movimiento | Hecho: `ronda-1/movimiento.md` |
| Crítico Estilo | Hecho: `ronda-1/estilo.md` |
| **Crítico Diseño y lectura** | **Falta**: se cortó sin escribir informe. Relanzar |
| `ronda-1/diagnostico.md` y `HALLAZGOS.md` | **Falta** |
| Caminar de Daniel v2 y con lámpara | Clips generados y **medidos** (`video/medidas/*-v2.json`, `*-lampara-*.json` en la rama de fuentes); **falta cortar las celdas** |
| Partículas y niebla | Rama `wip/R-03-particulas`, incompleta |
| Medición real de rendimiento | Rama `wip/R-03-medicion`, incompleta |

## Ronda 3 — cerrada

| Tarea | Estado |
|---|---|
| Kit (`207281d`): AC-103, AC-104, MV-102, MV-105; MV-101 y ES-7 parciales | Hecho |
| Medición (`d0b658f`): RD-102, RD-103, RD-105, RD-109, RD-110; RD-101 parcial | Hecho |
| Render (`455073d`): rejilla al 100 %, lectura por bordes, luz de lectura reducida, parpadeo visible, veto con rampa, partículas en todos los pisos | Hecho |
| Fusión (`8681388`), capturas y panel de cinco críticos | Hecho. Bloqueantes corregidos: AC-103, ES-103, DL-101. Abierto: DL-107 (personas). Nuevos: 1 mayor (ES-201, línea de contacto clara) y 14 menores |
| Ronda 4 (pulido; ver diagnóstico) | Propuesta, sin lanzar |

## Ronda 2 — cerrada (histórico)

| Tarea | Estado |
|---|---|
| Panel de la ronda 1: crítico Diseño y lectura, diagnóstico, `HALLAZGOS.md` | Hecho (`1dcef3d`). Rechazada por DL-1 (obstáculos a ≤ 3 tiles, 1,00–1,44) y DL-2 (señal de salida, 1,38) |
| (d) Docs: `amenazas.md` (Vigía v2, embestida) y `visual-style.md` v0.5 (8 + 56) | Hecho (`c653f44`). §5.1, §6, §7.2 y VS-19 quedan por alinear (William) |
| (c) Kit: props, tiles y Sombra | Hecho (`70fa518`): ES-1, ES-2, ES-5, ES-7, ES-8, ES-9. **ES-4 (abrigo del Vigía) sin hacer**: la paleta no tiene gris verdoso; hacen falta `#2E3A3A`, `#4F6262`, `#667A7A`, `#7D9191` (decisión de William) |
| (c) Kit: Daniel | Hecho (`a613de5`): 55 celdas desde los clips v4 (sin `ffmpeg`: AVFoundation), caminar con lámpara, reposo lateral, subpaleta cerrada (ES-6). Al este desliza 0,58 px con `cyclePx` 21. **No cumple**: separación de pies N/S de 5–8 px (objetivo 12–16) y ~2 px de deslizamiento al sur con un ciclo común |
| (b) Medición | Hecho (`4b80cb9`, fusionado). M5: 0,7 ms de GPU por fotograma; `baja` ahorra un 5 %. La captura con GPU salió a 30 Hz (batería al 7 %): repetir enchufado. `medicion.html` sin probar en un móvil |
| (a) Render | Hecho (`0f5dc4c`, 239 tests). Constructor de reemplazo tras el corte del primero. DL-1 y DL-2 pasan a brillo pleno, no al 50 % simulado; ES-17 falla en el piso 2 (11,3 %); el parpadeo de emergencia no se ve junto a Daniel. Seguimiento en la spec |
| Cierre de la ronda 2: panel de cinco críticos sobre `0f5dc4c`; diagnóstico | Hecho. Rechazan Estilo, Diseño y lectura y Accesibilidad; aprueban con hallazgos Movimiento y Rendimiento. 4 bloqueantes nuevos; 28 hallazgos de la ronda 1 corregidos y 12 parciales. Plan de la ronda 3 y decisiones pendientes en [ronda-2/diagnostico.md](ronda-2/diagnostico.md) |

## Hallazgos de la ronda 1 (resumen; detalle en cada informe)

Ningún crítico ha marcado bloqueantes. Los mayores:

- **Estilo (render):** el núcleo del cono satura a casi blanco (ES-15; limitar a `L2 #FADF9E`); la luz cálida cubre el 27 % del cuadro frente al 3,5 % de la referencia, con cuatro focos que compiten (ES-17); la sombra ambiente es gris lavanda (30,29,41) en vez de casi negra `#0f1019` (ES-16); las gradaciones de los pisos 2 y 5 casi no se distinguen (ES-18, ΔE 5,6).
- **Estilo (kit):** `cajas` y la `fregona` están en isométrico (ES-1); la fregona lleva `W3` pintado (ES-5); `sombra_retroceso` tiene púas (ES-2); `ana_frente_cabizbaja` se lee como fantasma de J-horror (ES-3, posible bloqueante; lo decide Diseño o Narrativa); Daniel usa ~25 colores por celda, con una franja naranja en el pecho de las celdas sur (ES-6: recuantizar con una subpaleta cerrada); abrigo del Vigía demasiado oscuro y con estrías (ES-4); columna que se lee hueca (ES-7); `muro_tapa` plana, sin la cadena de bloques del remate (ES-8); moqueta plana y madera que parece pizarra (ES-9).
- **Movimiento:** deslizamiento del pie de 2,4 px al este y ~6 px al norte y al sur, cuando el objetivo es ≤ 1 (MV-1, MV-2: las celdas abren poco los pies; los clips v4 se pidieron para eso); no hay caminar con lámpara (MV-4); el modo `Reducir parpadeo` dura 3 s, por encima del tope de 2 s (MV-9: `durationS` 2,0 y `depth` 0,2); con `slotS` 1,1 el parpadeo se lee como corte de luz (MV-8, necesita decisión del GDD). La cámara cumple: jitter de 0,12 px y AC-02 sin salir de la sala.
- **Rendimiento:** el nivel `baja` sólo ahorra un 12–14 % (RD-7); la escena medida no es el peor caso (RD-2); las cifras son el periodo del vsync y no el coste (RD-1); nada de lo medido vale para AC-06 en el móvil (RD-3).
- **Accesibilidad y código:** los ajustes no persistían (ya resuelto en la rama, falta enchufarlo); `Reducir parpadeo` y el contraste reforzado sólo existen con `?debug` (AC-2); falta el veto al parpadeo en transiciones y con input crítico (AC-3); hay AC sin test (AC-5); no hay CI (AC-6); el anillo y el glifo de salida tienen las medidas escritas en el código (AC-7).
- **Métricas que recalibrar:** M4 (proporción de oscuridad) da 94 %, pero la referencia `lobby-luz.jpg` mide 93 % con la misma definición, así que el objetivo de 55–80 % está mal puesto. M3 (distancia de histograma) sigue sin calcular.

## Pendiente de las personas

- **William y Mario:**
  - Velocidad de Daniel (MV-3): a 80 px/s cada paso dura 0,29 s y los clips dan 0,5–0,77 s. Propuesta del crítico: unos 48 px/s. El GDD no la fija.
  - Ana de frente (ES-3): retirar la celda o enseñar parte de la cara.
  - Qué cuenta como «destello» para el parpadeo (MV-8).
- **William:**
  - Responder a la G0 de la PR #3: partir R-03 (B-1), los ADR (B-3) y qué queda «en curso» (B-8). B-4…B-7 ya están aplicados en la spec.
  - P1-18: con muros de 1 tile no cabe la cara de 2 filas del muro norte.
- **Mario:**
  - ADR-002 (`sharp`, `playwright`, `@types/node`; ffmpeg como binario del sistema; servicio de generación fuera de `package.json`) y la enmienda de ADR-001 (sólo WebGL).
  - Modelos del dispositivo Primario (P-04) y prueba en el móvil real con `medicion.html`.
- Lámpara (linterna o farol), ascensor y rojo en el piso 5 (`LOCK.md`, «Por decidir»).

## Traspaso — instrucción para la sesión de Mario

Pega esto como encargo a tu sesión (Claude Fable), con el repo `umbral` clonado:

> Continúa la ronda 1 de R-03 de Umbral en el punto en que la dejó la sesión de William. Lee, en este orden: `AGENTS.md`, `docs/qa/rondas/ESTADO.md` (este archivo), `docs/qa/rondas/RUBRICA.md` y los cuatro informes de `docs/qa/rondas/ronda-1/`. Trabaja en paralelo: un `git worktree` por constructor, con archivos disjuntos. El pipeline de assets va con un modelo barato, el render y los shaders con el más capaz, y cada crítico es un agente nuevo que no ve el razonamiento de quien construyó. Sólo el orquestador ejecuta git. Antes de cada commit, comprueba la rama con `git status -sb`. Commits `R-03: …` y PR en borrador.
>
> 1. **Preparar.**
>    - `git fetch` y crea árboles para `feat/R-03-camara-luz` (base del render), `visual/R-03-kit-piso-1`, `wip/R-03-particulas` y `wip/R-03-medicion`.
>    - Copia la rama huérfana `fuentes/R-03-generacion` dentro de `artifacts/` como explica su `LEEME.md`.
>    - En el árbol del render: `npm ci`, `npm run typecheck && npm test && npm run build`, y regenera las capturas con `npm run capture -- --ronda 1` (usa el Chromium que ya tengas en la caché de Playwright).
> 2. **Cerrar el panel de la ronda 1.**
>    - Lanza el crítico «Diseño y lectura» (rúbrica §3) sobre las capturas `ambient-only`, `halo`, `worst-case-dark`, `high-contrast`, `emergency-flicker(-reduced)`, `oclusion-columna`, `lamp-cone-{N,E,S,W}` y `grade-piso-1`. Que mida él mismo el contraste de Daniel, el interactuable, la salida y los muros a ≤ 3 tiles: `metricas.json` mide medias de rectángulo y da 2,0 / 1,3 / 1,5 / 1,03, y el constructor da 3,5–6,4 de silueta. Informe en `ronda-1/diseno-lectura.md`.
>    - Después escribe `ronda-1/diagnostico.md`: qué se corrige en la ronda 2, qué se revierte (con `git revert`) y qué se recalibra (M4, M3).
>    - Pasa todos los hallazgos a `HALLAZGOS.md`.
> 3. **Ronda 2, en paralelo:**
>    - **(a) Render** (`feat/R-03-camara-luz`):
>      - ES-15, ES-16, ES-17 y ES-18. Los valores van a `content/balance/light.json` y `content/atmosphere/`.
>      - MV-9 y el veto al parpadeo en transiciones (AC-3).
>      - Un nivel `baja` real (RD-7: gradiente sin polígonos de visibilidad).
>      - Enchufar los ajustes: el parche está en la descripción de la PR de `feat/R-03-camara-luz`.
>      - Fusionar y enchufar `wip/R-03-particulas` (sin parche escrito: va después de la composición con luz y antes de la viñeta y el escalado final).
>    - **(b) Medición:** termina `wip/R-03-medicion`, ejecuta la captura con el escenario de peor caso y fusiónala.
>    - **(c) Kit:**
>      - Redibujar o regenerar `cajas` y `fregona` en ¾ ortogonal (ES-1, ES-5), `muro_tapa` (ES-8), `columna` (ES-7), `suelo_moqueta` y `suelo_madera` (ES-9), y `sombra_retroceso` sin púas (ES-2).
>      - Recuantizar Daniel con una subpaleta cerrada (ES-6).
>      - Rampa propia para el abrigo del Vigía (ES-4).
>      - Cortar las celdas de caminar de Daniel desde los clips `video/v4` (ya medidos). Objetivo: deslizamiento ≤ 1 px. Añade `daniel_caminar_lampara_{e,s,n}_0…7` y `daniel_reposo_e`.
>      - Si regeneras algo, que sea con referencias fijadas como entrada y diciendo «not isometric» de forma explícita. Registra cada trabajo en `FAL.md`.
>    - **(d) Docs:** pasa las medidas del Vigía v2 y de la embestida de la Sombra (`assets/source/kit/kit-2.procedencia.json`) a `docs/design/art/amenazas.md`, y corrige `visual-style.md` §3 (remate de 8 + cara de 56).
> 4. **Cerrar la ronda 2:**
>    - Nuevas capturas, críticos de Estilo y de los criterios con métricas cambiadas, y diagnóstico.
>    - Actualiza `ESTADO.md` y `BITACORA.md` al cerrar cada tarea, no al final.
>
> No resuelvas en código lo que figura como «Pendiente de las personas»: anótalo en la PR. Lo que implementes tú no lo apruebas tú (G3: William o una sesión QA distinta).
