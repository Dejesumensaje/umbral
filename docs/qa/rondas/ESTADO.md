# Estado de las rondas — lenguaje visual + motor (R-03)

> Léelo al empezar cada sesión y tras cada compactación. Se reescribe al cerrar cada ronda. **William: empieza por el [traspaso](#traspaso--instrucción-para-la-sesión-de-william-2026-12-07).**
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
| `feat/R-03-camara-luz` | Render WebGL, **rebasado sobre `main`** (2026-12-06): render, kit, partículas y medición en historia lineal, integración con R-01, ADR-003, velocidad y cadencia, canto de contacto, hallazgos menores de la ronda 3 | #9 borrador | Cabeza `d24716c`; 319 tests, build y `assets:check` OK |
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

- **Mario:** medición en el Samsung S23 con `medicion.html` (cierra AC-06 y decide `baja`, RD-203 / P7). Con el reparto por ablación, cada medida tarda unos 21 s más, unos 3,5 min en total.
- **William y Mario:** confirmar DL-107 (PR #10), VS-01 (320×180 frente a 640×360), Ana de frente (ES-3), qué cuenta como «destello» (MV-8).
- **William:** el resto está en el traspaso de abajo.
- Lámpara (linterna o farol), ascensor y rojo en el piso 5 (`LOCK.md`, «Por decidir»).

## Traspaso — instrucción para la sesión de William (2026-12-07)

**Dónde quedó.** La ronda 3 está cerrada. No pasa sólo por DL-107, que ya tiene propuesta. La ronda 4 está aparcada por decisión de Mario. Tras la ronda 3, la sesión de Mario aplicó directamente, sin ronda de críticos, sus decisiones (tabla del principio) y nueve hallazgos menores. **Nada de eso tiene G3 todavía.**

| PR | Rama | Cabeza | Estado |
|---|---|---|---|
| #9 | `feat/R-03-camara-luz` | `d24716c` | Render **rebasado sobre `main`** (historia lineal; integración con R-01 en `a713609`). 319 tests, build y `assets:check` OK. Contiene también el kit, por cherry-pick |
| #5 | `visual/R-03-kit-piso-1` | `2060493` | Kit y registro de rondas. **Va 27 commits por detrás de `main`** y comparte archivos con #9 |
| #10 | `docs/R-03-dl-107-sala-por-piso` | `0decd7d` | Propuesta DL-107 sobre la spec. **No se fusiona sin tu visto bueno** |

Pega esto como encargo a tu sesión, con el repo `umbral` clonado:

> Continúa R-03 de Umbral desde el traspaso de la sesión de Mario. Lee, en este orden: `AGENTS.md`, `docs/qa/rondas/ESTADO.md` (este archivo, sobre todo «Decisiones de Mario tras la ronda 3»), `docs/qa/rondas/ronda-3/diagnostico.md`, `docs/qa/rondas/HALLAZGOS.md` (ronda 3), `docs/design/visual-style.md` §6.1 y la spec `docs/specs/R-03-lectura-visual-luz.md` (secciones de seguimiento del final). Trabaja con un `git worktree` por rama. Sólo el orquestador ejecuta git. Commits `R-03: …`. Los commits nuevos del kit entran en el render **por cherry-pick, no por merge** (la rama del render es lineal).
>
> 1. **Decisiones que te esperan** (respóndelas en la PR que se indica; no las resuelvas en código):
>    - **PR #10 (DL-107).**
>      - ¿Vale AC-10 para una sola sala, el lobby?
>      - ¿La sala del piso 5 va a R-08?
>      - ¿Hay que ajustar PLAN §5?
>    - **PR #9, ADR-003.** Decide si se absorbe en el ADR-002 de `main` o se mantiene. El comentario de la PR lista cinco choques con ADR-002: `npm test` carga `sharp`, `sharp` en `assets/source/tools`, `ffmpeg` en `scripts/video`, canal `msedge` y versiones sin anotar en ADR-001. El ADR es de Mario (Desarrollo); tú lo revisas.
>    - **Cadencia de Daniel.** `content/balance/animacion-daniel.json › cadenceStepsPerS` vale 2 de forma provisional (tope del clip). Ajústala por sensación con el clip: el avance por ciclo se deriva solo. La velocidad, 4 tiles/s en `player.json`, está fijada, y el patinaje se acepta (M10 informativa).
>    - **ES-204.** Las referencias de sombra de los pisos 1 y 5 son casi iguales. Si se respetan, los pisos dejan de distinguirse (ΔE76 < 11). Elige otra referencia o acepta el punto intermedio que hay ahora.
>    - **ES-202 / DL-6.** El hombro del cono hace que su suelo más cercano sea más claro que el anillo `W4` (1.200–2.000 px por cuadro). Decide con Diseño si se queda o se desactiva (`light.json › highlightShoulder.width` = 0).
>    - **Canto de contacto (ES-201).** Va dentro del objeto, pero sigue cerrando un rectángulo alrededor de la columna y del sillón. Al 50 %, 22 de 23 escenas quedan bajo 3:1; la prueba de AC-01 en el móvil lo decide. Falta saber si la capa emisiva cuenta en la medida, porque tres escenas bajan a 2,86–2,91 por un píxel del anillo de la llave.
>    - **Rúbrica, M13 (RD-202):** el umbral de «largos» a 90/120 Hz.
>    - Abiertos de antes: ES-4 (colores del Vigía), ES-105, AC-107, AC-108, DL-3, DL-7, AC-2, P1-18. De la integración con R-01, el título «Umbral» encima del mundo y si se expone el patrón de prueba.
> 2. **Trabajo de kit:**
>    - Ensanchar a 2 px la lente de `daniel_lampara_s` y de las celdas de caminar con lámpara al S (ES-203; el render ya la hace emisiva).
>    - En `daniel_caminar_lampara_n_2` y `_n_5` no hay `W3` junto al origen del cono (ver `tests/unit/render/lampLens.test.ts`).
>    - AC-204: la `fuente` de cinco recortes de Daniel apunta fuera del repo.
>    - Pasa el kit por `npm run assets:check` y haz cherry-pick a `feat/R-03-camara-luz`.
> 3. **G3 de lo que hizo la sesión de Mario.** Que lo haga una sesión QA que no lo escribió (subagente `qa`):
>    - integración con R-01 `a713609` (121 de 121 capturas idénticas a las de antes del rebase);
>    - velocidad y cadencia `63caf6f`;
>    - canto de contacto `2d2496e`;
>    - hallazgos menores `1908b68`…`9a30cbe`.
>    Las medidas de los constructores y sus scripts están en la spec, en la PR #9 y en `BITACORA.md`. Las invariantes son las de visual-style §6.1: peor obstáculo ≥ 3:1 a ≤ 3 tiles, M4 de 90 ± 5 %, señal de salida ≥ 3:1, y parpadeo ≤ 2 s y ≤ 3 destellos/s.
> 4. **Orden de merge** (PLAN §3.3: lo que el otro consume, primero):
>    - Primero la PR #5 (estilo y kit), después la #9 (render).
>    - La #5 hay que rebasarla sobre `main`; es tu rama y tú decides cuándo.
>    - El choque en `visual-style.md` §3 con `cf45ecd` ya está resuelto en la #9: copia esa resolución.
>    - Tras fusionar la #5, la #9 sólo debería traer el render.
> 5. **Para cerrar R-03:**
>    - la medición de Mario en el S23;
>    - DL-107 confirmado;
>    - los hallazgos de la ronda 3 corregidos o con seguimiento aceptado por escrito (rúbrica §9);
>    - `docs/receipts/R-03/receipt.md` (plantilla en `docs/receipts/_plantilla.md`) con evidencia y gates G1–G4;
>    - `docs/STATUS.md` al día.
>    Lo que implementes tú no lo apruebas tú.
>
> Si lanzas la ronda 4 de pulido (propuesta en `ronda-3/diagnostico.md`), las rondas sólo ajustan parámetros: el planteamiento y el método de §6.1 están fijados. Actualiza `ESTADO.md` y `BITACORA.md` al cerrar cada tarea.

**Herramientas.**
- Node 24 (`.nvmrc`).
- Comandos:
  - `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run assets:check`;
  - `npm run capture -- --ronda N --perfil gpu`;
  - `node scripts/capture/contexto-check.ts --perfil gpu`;
  - `node scripts/capture/medicion-check.ts --perfil gpu`.
- Las fuentes de generación están en la rama huérfana `fuentes/R-03-generacion` (ver su `LEEME.md`), que no se fusiona nunca.
