# Plan de trabajo — William y Mario (v3)

> **v3.1 (2026-12-08).** Propaga el GDD v1.1 (decisiones V11-D1…V11-D11, harness v0.6): las tareas de las fases 2–5 pasan del «recoger palabra» a la cosecha y la deducción con un único componente (R-04), la lámpara al piso 1 y la Sombra con sombras falsas y regla de legibilidad.
> **v3 (2026-12-07).** Alinea el plan con [harness v0.5](harness.md) (modo ligero «Jugable primero, pulido después»): suspende las rondas de 5 críticos (§9) durante R-02…R-08, acorta ramas a ≤ 1 día con merge rápido a `main` y prioriza el vertical slice jugable del Piso 1 antes de nuevo pulido visual. En modo ligero la PR es el receipt (harness §10); R-01 se cierra en modo completo y R-03 en ligero.
> **v2 (2026-12-05).** Corrige la asignación —William lleva Visual y Mario Desarrollo; la v1 los tenía invertidos—, reparte el alcance ampliado «lenguaje visual + motor WebGL» (§5.1) y añade el protocolo de rondas (§9). Los identificadores de tarea pasan a ir por rol: **V** = Visual, **D** = Desarrollo (antes M/W).

Cómo avanzamos los dos en paralelo sin pisarnos. Complementa al [harness](harness.md) (proceso) y a [STATUS.md](STATUS.md) (estado real). Si este plan y STATUS no coinciden, manda STATUS.

## 1. Asignación

| Persona | Rol principal | Además | Revisa (QA) | Subagentes que usa |
|---|---|---|---|---|
| **William** | Visual | Contenido: layouts de pisos, datos de niveles, textos del juego | Las receipts de Mario | `visual` para producir, `qa` para revisar |
| **Mario** | Desarrollo | Build, CI, Netlify, esquemas de datos | Las receipts de William | `desarrollo` para producir, `qa` para revisar |

Regla de oro: **cada uno escribe sólo en sus carpetas y revisa las del otro.** Nos comunicamos por contratos (esquemas, layouts, specs), no editando archivos ajenos.

**Coordinación:** los dos consultan al subagente `project-manager` para saber el estado, qué tarea tomar y qué depende de qué: «¿Con qué sigo? Usa el subagente project-manager.» (también «estado», «desbloquear <tarea>», «visualizar dependencias»). No es una tercera persona ni aprueba nada.

**Excepción acordada para R-03 (trabajo en conjunto):** la sesión de William construye también el render WebGL (cámara, luz, partículas) y las herramientas de assets y captura, porque los críticos visuales necesitan ver el lenguaje visual dentro del motor. Ese código vive en carpetas de Mario, así que entra **sólo como PR en borrador**: Mario lo revisa, lo adopta o lo reemplaza, y pasa a ser suyo al llegar a `main`. Nadie hace merge de una PR propia.

**Transición v3:** las PR de R-03 (#5 kit y #9 render) son anteriores a la regla de ramas cortas. Se fusionan en ese orden para cerrar R-03 en modo ligero, y ninguno de los dos abre otra rama `feat/` o `visual/` hasta que estén en `main` o cerradas.

## 2. Propiedad de archivos

| Ruta | Dueño | El otro… |
|---|---|---|
| `src/`, `tests/unit/`, `tests/integration/`, `scripts/` | Mario | Lee y revisa; no edita |
| `src/Render/`, `src/Client/` (sólo lo de R-03), `scripts/assets/`, `scripts/capture/` | Mario (los revisa y adopta) | William los propone como PR en borrador en `feat/R-03-camara-luz` (excepción de §1) |
| `package.json`, lockfile, `vite.config.*`, `tsconfig.*`, `.nvmrc` | Mario | No edita (dependencias sólo vía ADR) |
| `.github/workflows/`, `netlify.toml`, `docs/adr/` | Mario | Revisa |
| `content/**/*.schema.json` (esquemas) | Mario | Pide cambios en la PR o en la reunión diaria |
| `content/levels/`, `content/text/`, `content/words/` (datos; excepto `content/levels/sala-prueba.json`, fixture de colisión del rol Desarrollo) | William | Mario no edita valores; CI los valida con el esquema |
| `content/balance/player.json`, `input.json`, `enemies.json`, `items.json` | Mario | William propone valores en la PR |
| `content/balance/light.json`, `ui.json` | William | Mario propone valores en la PR |
| `docs/design/visual-style.md`, `docs/design/floors/`, `docs/design/ui.md`, `docs/design/art/`, `docs/design/research/` | William | Revisa la viabilidad técnica |
| `docs/design/references/` (infografías por piso; guía de lectura, no assets) | William | Las consulta; no las edita |
| `assets/` y `assets/manifest.json` (incluye `assets/source/refs/`: referencias generadas y fijadas) | William | No edita |
| `content/balance/display.json`, `simulation.json` | Rol Desarrollo (decisión de Mario, 2026-12-05) | El rol Visual aprueba los valores visuales (escala, tamaños); el resto, el rol Desarrollo |
| `docs/specs/R-XX-*.md` (modo completo; en modo ligero el alcance va en la PR) | Responsable de la receipt (tabla §4) | Revisa G0 |
| `docs/receipts/R-XX/` (sólo modo completo: R-01, R-09) | El responsable crea el borrador | El revisor completa «Estado QA» y los gates |
| `docs/qa/`, `tests/manual/` | Quien escribe el archivo (archivos nuevos, nunca editar el del otro) | — |
| `docs/qa/dispositivos.md` | Mario (ya escrito, V0.2) | William propone cambios en la PR |
| `docs/qa/rondas/` (estado, bitácora y hallazgos de las rondas, §9) | William | Mario lo lee al empezar su sesión; añade hallazgos en archivos nuevos |
| `docs/pm/` (informes de estado fechados del agente `project-manager`) | Quien pide el informe (archivos nuevos, nunca editar el del otro) | Lo lee |
| `.claude/agents/project-manager.md` | Compartido | Sólo por PR `docs/…` aprobada por ambos |
| `AGENTS.md`, `CLAUDE.md`, `docs/harness.md`, `docs/design/gdd.md`, `docs/design/narrative.md`, este plan | Compartidos | Sólo por PR `docs/…` aprobada por ambos |
| `docs/STATUS.md` | Compartido | Cada uno actualiza **sólo sus filas**, dentro de su PR |

## 3. Reglas para no pisarnos

1. **Ramas cortas y merge rápido:** William usa `visual/R-XX-slug`; Mario, `feat/R-XX-slug`. Máximo **1 rama `feat/` o `visual/` activa por persona** (las ramas `docs/` no cuentan), vida **≤ 1 día**. Cada mañana, `git pull --rebase origin main`. Prohibido acumular PRs en borrador de decenas de commits: lo que compila, pasa tests y no rompe `main` entra hoy tras 2–5 min de prueba del otro.
2. **Un alcance, dos ramas.** Cuando una receipt tiene trabajo de ambos (R-03, R-06, R-07, R-08), cada uno abre su rama sobre el mismo alcance (checklist o spec). La receipt se cierra cuando las dos PR están en `main` y su resultado verificable (harness §11) se cumple.
3. **Orden de merge:** lo que el otro consume entra primero. Esquema antes que datos; `visual-style.md` antes que el render que lo usa.
4. **Contratos primero, en PR pequeñas:** Mario publica el esquema (aunque sea mínimo) antes de que William escriba datos. William publica el layout ASCII con medidas antes de que Mario programe la mecánica de esa sala.
5. **Nadie espera:** Mario avanza con rectángulos de color si faltan sprites; William diseña en ASCII o Markdown si falta el esquema. Los placeholders se marcan como tales.
6. **Sesiones de agente ligeras y separadas:** una tarea acotada por sesión. Pasar al agente sólo el objetivo breve (5–10 líneas) y los 2–3 archivos que va a tocar —no obligar a releer toda la documentación en cada turno—. La sesión de William no toca `src/`; la de Mario no toca `assets/` ni datos de `content/levels/`, salvo `sala-prueba.json` y las excepciones escritas en §1 y §2.
7. **QA cruzada:** el revisor es siempre la otra persona. En modo ligero, prueba la preview 2–5 min y lo anota en la PR (el subagente `qa` es opcional); en modo completo, verifica el receipt en su propia sesión con el subagente `qa`.
8. **Si necesitas un cambio en un archivo del otro**, lo pides en su PR o en la reunión diaria. No lo editas tú.

## 4. Receipts: responsable, ramas y revisor

| Receipt | Responsable (alcance y cierre) | Rama de William | Rama de Mario | Revisor (prueba humana o G3) |
|---|---|---|---|---|
| R-01 Base publicable | Mario | — | `feat/R-01-base` | William |
| R-02 Movimiento y colisión | Mario | — | `feat/R-02-movimiento` | William |
| R-03 Lectura visual y luz | William | `visual/R-03-kit-piso-1` (PR #5) y `feat/R-03-camara-luz` (PR #9, borrador para Mario) | — (revisa y adopta `feat/R-03-camara-luz`) | Mario |
| R-04 Interacción, progreso y deducción | Mario | `visual/R-04-ui-objetos` | `feat/R-04-interaccion` | William |
| R-05 Amenaza y pareidolia | Mario | `visual/R-05-vigia-textos` | `feat/R-05-vigia` | William |
| R-06 Pisos 1–2 conectados | Mario | `visual/R-06-pisos-1-2` | `feat/R-06-pisos-guardado` | William |
| R-07 Pisos 3–4 | William | `visual/R-07-pisos-3-4` | `feat/R-07-tabla-fuego` | Mario |
| R-08 Piso 5 y finales | William | `visual/R-08-azotea-tablero` | `feat/R-08-tablero-finales` | Mario |
| R-09 Pase de lanzamiento | Mario | `qa/R-09-accesibilidad` | `qa/R-09-rendimiento` | Ambos, cruzado |

**Pipeline de alcance:** mientras se implementa la receipt N, su responsable reparte la siguiente que le toca en tareas de ≤ 1 día, cada una con su checklist, y el otro lo revisa. Así nunca se empieza sin alcance escrito. En modo completo (R-09) es una spec con G0.

## 5. Plan por fases

Cada fase tiene dos carriles paralelos y termina en un **punto de encuentro** (H), donde los dos verifican juntos antes de seguir.

### Fase 0 — Arranque

| William | Mario |
|---|---|
| **V0.1** `visual-style.md` v0: **tamaño de tile** (desbloquea R-02), escala de Daniel, paleta base, áreas seguras de UI (zona del stick y de los botones), contraste mínimo | **D0.1** Conectar el repo a Netlify (o pedírselo a quien administre la cuenta) |
| **V0.2** `docs/qa/dispositivos.md`: móvil objetivo, navegadores y umbral de FPS — **hecho por Mario** (commit `ca17c4c`); faltan los modelos exactos y resolver P-01…P-04 | **D0.2** R-01: scaffold, versiones en ADR-001, CI, `netlify.toml`, canvas 1280×720 |
| **V0.3** Revisar G0 de R-01 y R-02 y pasarlas a «en curso» | **D0.3** Revisar `visual-style.md`: el tile cuadra con 1280×720 y con el escalado pixel-perfect |

**H0:** R-01 en `main` con preview funcionando y tamaño de tile fijado → empieza R-02.

### 5.1 Alcance ampliado — lenguaje visual y motor WebGL (cerrando R-03)

> **Regla v3 (Jugable primero, pulido después):** el motor WebGL y el kit del piso 1 ya están construidos. Se **cierra R-03 sin ronda 4** y no se abre nuevo pulido visual fino hasta tener el **Piso 1 jugable de principio a fin** (R-02 → R-04 → R-05). Los pisos 2–5 se implementan primero con placeholders hasta que los 5 pisos sean jugables de inicio a fin.

El encargo completo pide investigar referentes, fijar una dirección de arte en siete frentes (identidad, Daniel, amenazas, arquitectura, cinco pisos, luz y efectos, interactuables) y construir el motor de render, todo en WebGL, con rondas de construir → criticar → corregir. Reparto:

| William (Visual) | Mario (Desarrollo) |
|---|---|
| **V-A** Investigación de referentes y síntesis de principios en `docs/design/research/referentes.md` | **D-A** R-01 completa: scaffold, versiones en ADR-001, CI, `netlify.toml`, Netlify conectado |
| **V-B** `visual-style.md` v0 el primer día: tile, resolución interna, celdas de sprite (desbloquea R-02) | **D-B** R-02 completa: comandos, movimiento, colisión, teclado, stick, bloqueo de scroll |
| **V-C** Dirección de arte en `docs/design/art/` (Daniel, amenazas, arquitectura, luz y efectos, interactuables) y atmósfera por piso en `docs/design/floors/` | **D-C** Esquemas: `content/levels/room.schema.json` y esquema de `assets/manifest.json` |
| **V-D** Referencias generadas, varias alternativas por frente; se elige y se **fija** antes de producir assets (`assets/source/refs/LOCK.md`) | **D-D** ~~G0 de la spec R-03 enmendada~~ (sustituido por el cierre en modo ligero, harness §10); ADR-002/ADR-003 para las dependencias de desarrollo que proponga William (captura y proceso de imágenes) |
| **V-E** Kit del piso 1 (Daniel, tiles, props, señales) y mini-kit + atmósfera de los pisos 2–5; todo en el manifiesto con `placeholder: true` hasta decidir licencias | **D-E** Revisar y adoptar `feat/R-03-camara-luz`; rebasarlo sobre R-01/R-02 reales si arrancó con scaffold puente |
| **V-F** Render WebGL de R-03 en borrador: cámara, *lightmap* con oclusión, gradación por piso, parpadeo y ajustes de accesibilidad. Partículas y niebla (`wip/R-03-particulas`) quedan fuera hasta después de H2 | **D-F** Prueba humana de las PR de William (modo ligero); merges a `main` |
| **V-G** ~~Paneles de críticos por ronda~~ (suspendidos hasta R-09, §9); el registro de `docs/qa/rondas/` queda como histórico | **D-G** Modelos exactos en `dispositivos.md` y prueba en móvil real, junto con William |

**Decisiones propuestas por Visual que Mario valida en la PR:** tile 32×32, render interno 640×360 escalado ×2 a 1280×720 (múltiplos enteros cuando el viewport lo permita), Daniel en celda 32×48 con caja de colisión menor.

**Scaffold puente:** si `feat/R-01-base` no está en `origin` cuando el render lo necesite, `feat/R-03-camara-luz` empieza con un scaffold mínimo que sigue la spec R-01 y va marcado como sustituible. Mario lo adopta como base de R-01 o lo reemplaza.

**Las láminas de `docs/design/references/` son guía de lectura.** Llevan el título antiguo y contradicen al GDD en varios puntos (ascensor, diálogo en recepción, Vigía en el piso 4, falta el piso 2 y la Sombra). Manda el GDD; la lista completa va en la PR de `visual/R-03-estilo-kit` para decidirla juntos.

**H0.1:** primera imagen del piso 1 dentro del motor, revisada por los dos contra las láminas.

### Fase 1 — Núcleo jugable (R-02, R-03)

| William | Mario |
|---|---|
| **V1.1** Kit temporal: Daniel, suelo, pared e interactuable, registrados en `assets/manifest.json` | **D1.1** Primero, una PR pequeña con `content/levels/room.schema.json` y la sala de prueba de colisión `content/levels/sala-prueba.json` (fixture de Desarrollo, no diseño de nivel) |
| **V1.2** `floors/piso-1-lobby.md`: ASCII, rutas, punto seguro, patrulla del Vigía, posición de llave, `NO` y escalera | **D1.2** R-02: comandos, movimiento, colisión, teclado, stick y bloqueo de scroll |
| **V1.3** QA de R-02 en el móvil real (AC-05, AC-06) | **D1.3** Overlay de depuración con colisiones visibles, para que William valide sus layouts |
| **V1.4** R-03: `visual-style.md` final, valores de `light.json` y render en borrador (§5.1, V-F) | **D1.4** R-03: revisar y adoptar el render (cámara por sala, capa de luz PixiJS, parpadeo y ajustes con persistencia) |
| **V1.5** Alcance de R-07 en tareas con checklist (adelantado, porque es de contenido) | **D1.5** Alcance de R-04 en tareas con checklist |

**H1:** R-02 y R-03 cerradas (modo ligero). La prueba de 5 minutos en el móvil real pasa a H2, con el piso 1 jugable completo (harness §14); hasta entonces, cada PR se prueba 2–5 min en la preview.

### Fase 2 — Interacción y amenaza (R-04, R-05) → vertical slice del piso 1

| William | Mario |
|---|---|
| **V2.1** `docs/design/ui.md`: prompt contextual (icono + verbo), inventario de 4 espacios, bitácora con banco de palabras, **componente de deducción** (fichas, huecos, «Cerca»; tocar ficha → tocar hueco) y pausa. Va **antes** de la parte de UI de R-04 | **D2.1** R-04: interactuables con inspección que cosecha palabras, prioridad de interacción, inventario, llave, lámpara (piso 1), un bloqueo y el **componente único de deducción** con la deducción completa del piso 1 (CU-03, CU-04) |
| **V2.2** Sprites de llave, lámpara y su mesa baja (`t`), puerta abierta/cerrada, Vigía y sombras falsas del piso 1 | **D2.2** Esquemas de `content/words/` y `content/text/`, y **contrato de la deducción** (frase, palabra correcta por hueco, palabra-pista; palabras que cosecha cada interactuable) |
| **V2.3** `content/levels/piso-1.json` a partir del ASCII | **D2.3** R-05: Vigía (patrulla y visión), empuje con 2 usos, reinicio en punto seguro y sombras falsas sin derrota (CU-06, AC de legibilidad en harness §11) |
| **V2.4** Textos del piso 1: nota «Tú cerraste la puerta», radio y pistas que cosechan palabras, frase de la deducción y «Cerca» (P1-20, P1-21), revisados con `anti-slop-game` | **D2.4** Alcance de R-06 en tareas con checklist |
| **V2.5** Decisiones de R-04 junto con Mario: ¿la bitácora pausa el mundo? ¿la defensa ocupa inventario? Detalles pendientes del componente de deducción (GDD §4.6) y lámpara como requisito de la escalera (P1-19) | |
| **V2.6** Fuente y licencias de audio (antes de R-05) | |

**H2:** **vertical slice del piso 1** de principio a fin en la preview. **Jugamos 5 minutos juntos en el móvil real** y además lo prueba alguien que no sea ninguno de los dos. Si el tacto o la legibilidad fallan, se corrigen antes de seguir.

### Fase 3 — Pisos 1–2 conectados (R-06)

| William | Mario |
|---|---|
| **V3.1** `floors/piso-2-apartamentos.md` y `content/levels/piso-2.json` | **D3.1** Escaleras, fundido, punto de entrada y conservación del estado (CU-07) |
| **V3.2** Marcas que sólo revela la lámpara, sprite de la Sombra (legible frente a las falsas a 3 tiles o menos; nunca quieta del todo y con ojos, GDD §4.5), sombras falsas y paleta del piso 2; objeto del piso 2 si se diseña | **D3.2** Sombra: oscuridad, reacción a luz y ruido, forma creciente con la lámpara, pareidolia (CU-05, GDD §4.5) |
| **V3.3** Textos de Irene y deducción del piso 2 (`VUELVAS`), cuando la del piso 1 funcione en la preview; Ana como voz breve | **D3.3** Guardado local y `Continuar` (CU-01) |
| **V3.4** Alcance de R-08 en tareas con checklist | **D3.4** Validación de contenido en CI: IDs, conexiones entre pisos, sin soft-lock por datos |

**H3:** jugamos los 2 pisos juntos. Se deciden ajustes antes de producir los pisos 3–5; es lo más barato de cambiar.

### Fase 4 — Pisos 3–4 (R-07, responsable William)

| William | Mario |
|---|---|
| **V4.1** Layouts y JSON de los pisos 3 y 4 | **D4.1** Hueco + tabla, fuego + extintor y bloqueos de vapor o agua |
| **V4.2** Sprites: máquinas, vapor, agua, fuego, tabla, extintor | **D4.2** Vigía en corredor estrecho, atraído por la lámpara encendida (V11-D7); Sombra + fuego (decidir si el fuego la atrae) |
| **V4.3** Textos de Tomás y Lía; recuerdo de Sergio y Ana; deducciones de los pisos 3 y 4 (`A`, `CERRAR`) | **D4.3** Test de integración de la ruta crítica 1→4 sin soft-lock |

### Fase 5 — Piso 5 y finales (R-08, responsable William)

| William | Mario |
|---|---|
| **V5.1** Layout de la azotea; presencia de Ana (nunca como enemiga); pistas y deducción del piso 5, que entrega `LA PUERTA` (V11-D8) | **D5.1** Tablero final con el componente de deducción de R-04: sólo datos nuevos (CU-08). Umbral de «Cerca» 2: dos palabras intercambiadas (V11-D9) |
| **V5.2** Tablero final con la UI del componente de deducción (tocar ficha → tocar hueco; arrastrar opcional) y botones `Transmitir` / `Destruir registro` con confirmación clara | **D5.2** Elección final, epílogos, créditos y reinicio (CU-09) |
| **V5.3** Textos de los epílogos Revelar y Callar, y créditos | **D5.3** Test de integración de la ruta completa con ambos finales |

### Fase 6 — Lanzamiento (R-09)

| William | Mario |
|---|---|
| **V6.1** Recorrido completo en el móvil: contraste, parpadeo, tamaño de texto, controles | **D6.1** Rendimiento: carga < 2 s, FPS en el móvil objetivo, cambio de piso |
| **V6.2** Licencias en el manifiesto; nada con `placeholder: true` en producción | **D6.2** Smoke test de Netlify: URL directa, refresh, versión visible |
| **V6.3** Auditoría de todos los textos con `anti-slop-game` (modo Diagnose) | **D6.3** Duración 25–35 min con un tester externo (GDD §9) |

## 6. Dependencias entre los dos

| Entrega | De → a | Antes de |
|---|---|---|
| Tamaño de tile | William → Mario | R-02 |
| Esquema de nivel + overlay de colisiones | Mario → William | `piso-1.json` (V2.3) |
| `ui.md` (prompt, inventario, bitácora) | William → Mario | UI de R-04 |
| Esquemas de palabras y textos y contrato de la deducción | Mario → William | Textos y deducción del piso 1 (V2.4) |
| Frase, palabras y pistas de la deducción del piso 1 (P1-20, P1-21) | William → Mario | Cierre de R-04 |
| Layout ASCII del piso N | William → Mario | Mecánicas específicas de ese piso |
| URL de preview por PR | Mario → William | Toda QA en el móvil |
| Sprites definitivos | William → Mario | Nunca bloquea: hay placeholders |

## 7. Ritmo

- **Diario (10 min):** qué entró en `main`, qué bloquea, qué entrega le toca a cada uno hoy (tabla §6).
- **Diario (15 min):** cada uno prueba la última preview del otro.
- **Semanal:** partida desde cero, los tres defectos que más rompen la tensión o la claridad, nota en `docs/qa/`.
- **Límite:** una rama `feat/` o `visual/` activa por persona, vida ≤ 1 día (§3).

## 8. Cómo arrancar cada sesión de Claude

```text
William:   «Tarea de R-XX, rama visual/R-XX-slug. Usa el subagente visual.
          Objetivo: <checklist de 5–10 líneas>. Archivos: <2–3 rutas>.
          No toques src/ ni package.json.»

Mario: «Tarea de R-XX, rama feat/R-XX-slug. Usa el subagente desarrollo.
          Objetivo: <checklist de 5–10 líneas>. Archivos: <2–3 rutas>. GDD: <§ o CU>.
          No toques assets/ ni content/levels/.»

Revisión (ligero): «Prueba la preview de la PR #N 2–5 min contra su checklist y deja
          la línea de prueba humana en la PR.»
Revisión (completo, R-01/R-09): «Revisa la PR #N de R-XX con el subagente qa.
          Tú no escribiste este código.»

AGENTS.md se carga siempre; no hace falta pedir que se lea.
```

## 9. Rondas construir → criticar → corregir *(suspendidas durante R-02…R-08)*

> **Cambio v3 (2026-12-07):** El panel de 5 críticos con informes en `docs/qa/rondas/` queda **suspendido durante el desarrollo del MVP (R-02…R-08)** porque consumía la mayor parte del tiempo y tokens en pulido fino antes de tener juego jugable. Se reemplaza por: **CI verde (`typecheck` + `test` + `build`) + 5 minutos de prueba humana en navegador/móvil**.
> El protocolo completo de métricas y críticos se reactiva únicamente en **R-09 (pase de lanzamiento)** o si ambos acuerdan usarlo en un problema puntual.

Cuando se active (R-09):

1. **Construir.** Cada tarea de un agente constructor es un commit identificable en su rama.
2. **Capturar.** Un script genera fotos por escenario de luz, hojas de contacto de animación y métricas objetivas: conformidad de paleta, rejilla de píxel, contraste de la silueta de Daniel, destellos por segundo y tiempos de frame.
3. **Criticar.** Agentes nuevos, que no escribieron ese código, puntúan contra las láminas y el GDD en cinco frentes: estilo, diseño y lectura, movimiento, rendimiento, accesibilidad y código.
4. **Diagnosticar.** Se priorizan los hallazgos y se decide qué se corrige en la ronda siguiente.
5. **Revertir lo que empeora.** Si una métrica cae respecto a la ronda anterior sin ganancia que lo compense, o un crítico marca regresión, se hace `git revert` de ese commit (no `reset`) y se anota.

**Registro** en `docs/qa/rondas/` (llegó con `visual/R-03-kit-piso-1`; queda como histórico de R-03):

| Archivo | Contenido |
|---|---|
| `ESTADO.md` | Estado global: ronda actual, cabezas de rama, PR, hallazgos abiertos, siguiente acción. Se lee al empezar cada sesión y se reescribe al cerrar cada ronda |
| `BITACORA.md` | Sólo añadir: fecha, ronda, agente, rama, archivos, commit, resultado (mantenido / revertido) |
| `HALLAZGOS.md` | ID, ronda, crítico, métrica, severidad, evidencia, estado, commit que lo arregla |
| `RUBRICA.md` | Criterios y umbrales de cada crítico |
| `ronda-N/` | Informes de críticos, diagnóstico, `metricas.json` y una hoja de contacto reducida |

Cuando se reactiven, las rondas no sustituyen a los gates: R-09 se cierra con G0–G4 y revisión de la otra persona.
