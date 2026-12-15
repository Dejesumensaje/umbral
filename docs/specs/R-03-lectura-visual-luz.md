# R-03 — Lectura visual y luz

**Estado:** en curso (William; G0 de la enmienda pendiente de Mario)
**Responsable:** William — Visual (ramas `visual/R-03-estilo-kit`, ya fusionada, y `visual/R-03-kit-piso-1`) y render en borrador (rama `feat/R-03-camara-luz`, que Mario revisa y adopta; ver [PLAN §5.1](../PLAN.md))
**Revisor:** Mario (G0 y G3)
**Casos de uso GDD:** — (base de CU-05)

**Objetivo:** la sala de prueba se ve oscura y tensa en un móvil real, pero Daniel, las paredes cercanas, un interactuable marcado y la salida se distinguen siempre, con y sin `Reducir parpadeo`.

**Historia:** Como jugador, quiero una escena oscura que pueda leer para sentir tensión sin perder el control.

> **Enmienda 2026-12-05 (William, pendiente de G0 de Mario).** El alcance crece para fijar el lenguaje visual y el motor de render antes de producir pisos ([PLAN §5.1](../PLAN.md)). Lo añadido va marcado con «(enm.)». Motivo: sin dirección de arte fijada y sin verla dentro del motor, cada piso posterior se haría a ciegas.
>
> **Revisión G0 (sesión QA de Mario, PR #3, 2026-12-05): propone rechazar la enmienda y repartirla en cuatro receipts.** No es firme hasta que Mario la revise. Respuesta de William, por hallazgo: B-2 resuelto (PLAN v2 en `main`); B-5, B-6 y B-7 aplicados en este texto, marcados «(G0)»; B-4 aplicado en AC-06, con dos preguntas abiertas; **B-1 (partir la receipt), B-3 (ADR) y B-8 (qué queda «en curso») esperan decisión de William y Mario.**

## Alcance
- `docs/design/visual-style.md` (Visual): tamaño de tile, escala de sprites, paleta base y paleta por piso (borrador), contraste mínimo, áreas seguras de UI.
- (enm.) Dirección de arte documentada en `docs/design/art/` (Daniel y animaciones, amenazas, arquitectura, luz y efectos, interactuables) y atmósfera por piso en `docs/design/floors/`; investigación de referentes en `docs/design/research/`.
- (enm.) Referencias generadas con varias alternativas por frente; la elegida se fija en `assets/source/refs/LOCK.md` antes de producir los assets de ese frente.
- Kit temporal: tiles de suelo/pared, Daniel con silueta reconocible, un interactuable marcador y una señal de salida (G0, B-7). Registrados en `assets/manifest.json` con `placeholder: true`.
- (enm.) El kit se amplía: Daniel (reposo, caminar, interactuar, con lámpara), hoja y bucle de movimiento de Vigía y Sombra, silueta de Ana, kit del piso 1 (suelos, muros, puerta, ventana, props) y mini-kit de los pisos 2–5 (suelo, muro, tres props). Todo sigue con `placeholder: true` hasta que el equipo decida licencias de imágenes generadas.
- Cámara que sigue a Daniel con suavizado y se detiene en los límites de la sala.
- Capa de luz en PixiJS (máscara/gradiente primero; filtro sólo si el rendimiento lo permite): ambiente mínimo + halo alrededor de Daniel + cono de lámpara (sólo visual; la mecánica de lámpara es R-04).
- (enm.) Todo el render del mundo en WebGL (PixiJS forzado a WebGL, sólo GLSL); la interfaz en WebGL o en HTML es VS-15, sin decidir. La luz se resuelve con un *lightmap* y oclusión de muros; hay dos niveles de calidad y el nivel bajo equivale al gradiente simple previsto arriba, como salida si el móvil objetivo no llega al umbral de FPS.
- (enm.) Referencias de movimiento en vídeo: a partir de cada diseño fijado se genera un clip corto (caminar, reposo e interactuar de Daniel; desplazamiento de Vigía y Sombra; fuego, vapor, lluvia, parpadeo). Los clips son referencia, no assets: se extraen sus frames, se miden (periodo del ciclo, zancada, balanceo, fase de brazos y piernas) y esos datos alimentan la animación del motor.
- (enm.) Animación procedural: los personajes se montan con piezas de píxel (cabeza, torso, brazos, piernas, mochila, lámpara) animadas por datos de poses, no por hojas de frames pintados. Fuego, vapor, lluvia y agua se resuelven con shaders y partículas ajustados contra el clip de referencia. Si en la ronda 1 la marioneta de píxel no alcanza la lectura de las láminas, se vuelve a frames y se anota.
- (enm.) Herramientas para lo anterior: extracción de frames y hoja de contacto de un clip, medición de ciclo, y comparación lado a lado entre el clip y la animación del motor.
- (enm.) Partículas y niebla (polvo, vapor, brasas, lluvia) y un preajuste de atmósfera por piso, cada uno con una sala de muestra definida como datos.
- (enm.) Herramientas de desarrollo: proceso de imágenes a rejilla y paleta fijada, verificador de conformidad de assets y captura de evidencia. Sus dependencias son sólo de desarrollo y requieren ADR-002 (Mario).
- Parpadeo de una luz de emergencia: episodios ≤ 2 s, nunca durante una transición.
- Ajuste `Reducir parpadeo` en pausa: sustituye cambios bruscos por transiciones lentas.
- Ajuste de contraste reforzado para interactuables.
- Medición de FPS visible en modo debug.

## Fuera de alcance
- Arte definitivo, animaciones completas, audio. (enm.) El kit ampliado sigue siendo temporal: sirve para fijar el lenguaje, no como arte final.
- (enm.) IA y percepción de Vigía y Sombra (R-05/R-06): aquí sólo su aspecto y su movimiento en bucle.
- (enm.) Layouts jugables de los pisos y tilesets completos de los pisos 2–5 (R-06…R-08).
- Transiciones entre salas/pisos (R-06).

## Contrato de datos/API
- `LightSource`: posición, radio, intensidad, tipo (`ambient | halo | cone | emergency`), patrón de parpadeo.
- `Settings`: `reduceFlicker: boolean`, `highContrastInteractables: boolean` (persisten en `localStorage`).
- `content/balance/light.json`: intensidades, radios, duración máxima de parpadeo (≤ 2 s), destellos por segundo (≤ 3), suavizado de cámara.
- Esquema de `assets/manifest.json`: `id`, `path`, `size`, `author`, `license`, `source`, `placeholder`.
- (enm.) (G0, B-5) `content/balance/display.json` es contrato de R-01: sus claves (`logicalHeight`, `minLogicalWidth`, `maxLogicalWidth`, `maxIntegerScaleLoss`) las fija esa spec. Valores de `visual-style.md` §1–§2: tile 32 y 640×360 (VS-16 resuelta y validada por cálculo); el ancho 640–800 sigue abierto (VS-01). El scaffold puente usa claves provisionales (`internalWidth`, `internalHeight`, `tileSize`) que se sustituyen al rebasar sobre R-01. Dueño del archivo: pregunta abierta en R-01.
- (enm.) Preajustes de atmósfera, uno por piso (gradación, luz ambiente, partículas). El borrador los tiene en `content/atmosphere/piso-N.json`; el nombre definitivo y el dueño se deciden al adoptar el render (pregunta abierta). `Settings` añade `quality: 'alta' | 'baja'`.
- (enm.) Paleta fijada en `assets/palette.json`; los assets del kit sólo usan colores de esa paleta.

## Criterios de aceptación
1. **AC-01** — Given la sala más oscura, When QA la juega en el móvil objetivo con brillo al 50 %, Then distingue a Daniel, las paredes a ≤ 3 tiles, el interactuable y la señal de salida en todo momento (G0, B-7).
2. **AC-02** — Given Daniel cerca de un borde de sala, When se mueve, Then la cámara no muestra el exterior de la sala.
3. **AC-03** — Given parpadeo activo, When se mide, Then ningún episodio supera 2 s ni produce más de 3 destellos por segundo.
4. **AC-04** — Given `Reducir parpadeo` activado, When ocurre el evento de parpadeo, Then la luz varía de forma suave sin cambios bruscos.
5. **AC-05** — Given contraste reforzado, When se activa, Then el interactuable es identificable sin depender sólo del color (forma/contorno/movimiento).
6. **AC-06** (G0, B-4) — Given la escena de rendimiento (todas las luces de [`docs/qa/dispositivos.md`](../qa/dispositivos.md) §3 más el preajuste de atmósfera más caro; cuál es se sabrá al medir los cinco), When corre en el dispositivo Primario, Then mantiene ≥ 55 fps sostenidos, según [`docs/qa/dispositivos.md`](../qa/dispositivos.md) §3: media ≥ 55 y ninguna caída por debajo de 55 durante más de 1 s, medido 60 s, en al menos uno de los dos niveles de calidad, y ese nivel cumple AC-01, AC-03, AC-04 y AC-05 (cierra P-01 y P-03; decisión de Mario, 2026-12-05). Pregunta abierta: cuál es el nivel por defecto y cómo se elige.
7. **AC-07** — Given cada asset del kit, When se revisa el manifiesto, Then tiene autor, licencia y `placeholder: true`.
8. **AC-08** (enm.) — Given cualquier asset del kit, When corre el verificador, Then el 100 % de sus píxeles opacos pertenece a la paleta fijada y sus celdas miden lo que declara `visual-style.md`.
9. **AC-09** (enm.) — Given una captura a escala entera con la cámara en reposo, When se analiza, Then cada píxel de arte ocupa un bloque uniforme (sin desenfoque ni tamaños de píxel mezclados en la capa del mundo).
10. **AC-10** (enm.) — Given las cinco salas de muestra, When un revisor que no las construyó las ve en escala de grises, Then distingue cada piso por algo más que el color (luz, partículas, materiales o silueta de props).
11. **AC-11** (enm.) — Given el navegador sin WebGL, When carga, Then se muestra un aviso legible en lugar de un canvas vacío.

## Casos límite
- Pantallas de alta densidad (DPR 3): píxel nítido, sin difuminado.
- Modo de bajo consumo del móvil.
- Ajustes que persisten tras recargar.

## Evidencia esperada
- Capturas con/sin `Reducir parpadeo` y con/sin contraste reforzado; lectura de FPS en móvil real; `visual-style.md` revisado por QA.
- (enm.) Registro de rondas en `docs/qa/rondas/` (informes de críticos, `metricas.json` por ronda) y salida del verificador de assets.

## Dependencias y riesgos
- R-01 cerrada; R-02 recomendable (para moverse por la sala).
- Riesgo: el shader/máscara de luz cuesta demasiado en móviles medios → probar primero un gradiente precalculado.
- Revisar cumplimiento WCAG 2.3.1 (tres destellos) para el parpadeo.
- (enm.) (G0, B-6) El render se construye en borrador en `feat/R-03-camara-luz` sobre un scaffold puente sustituible. El puente sólo sirve para las rondas y no implementa alcance de R-02: Daniel se mueve con un recorrido guionizado y con comandos del gancho de captura. Los AC de render (AC-02…AC-06, AC-09, AC-11) se verifican para G2/G3 con la rama rebasada sobre R-01, y sobre R-02 para AC-02, ya en `main`. Riesgo: retrabajo al rebasar.
- (G0, B-4) Orden de construcción: la G0 pide medir primero el nivel bajo (gradiente) en el Primario y dejar el *lightmap* con oclusión como nivel alto. El borrador empezó por el *lightmap*; el nivel bajo y su medición en el móvil quedan pendientes y condicionan AC-06. Si el nivel bajo no llega a 55 fps se abre un ADR; el umbral no se baja.
- (enm.) Las láminas de `docs/design/references/` contradicen al GDD en varios puntos (ver PR). Manda el GDD; no se resuelve en código.
- (enm.) Riesgo de alcance: esta receipt deja de ser pequeña. Si G0 lo rechaza, lo marcado «(enm.)» se separa en una receipt nueva sin tocar el resto.

## Seguimiento anotado por el render (ronda 2, sin resolver en código)
- **Parpadeo de emergencia casi invisible junto a Daniel.** La luz de lectura (DL-1) rellena hasta su mínimo lo que la emergencia quita al apagarse: en `emergency-flicker` la captura no registra transiciones aunque la envolvente sí parpadea (M8 0,60 s, M9 2/s). Decidir si el parpadeo debe verse también dentro de los 3 tiles de Daniel (Diseño).
- **Señal de salida con brillo al 50 %.** A brillo pleno el marco `N0` da ≥ 4,1:1 en todas las escenas; con el 50 % simulado baja a 2,6–3,8. Subirlo pide cambiar el diseño de la señal (p. ej. un filete claro exterior, como el doble anillo del interactuable), que es de Visual.
- **Anillo `W4` en contraste reforzado frente a fondo local: 4,2–4,3** (objetivo propuesto de M6 reforzado: 4,5). El fondo lo pone la luz de lectura de Daniel; bajarla rompe DL-1.
- **Piso 2: 11,3 % de píxeles cálidos** (ES-17 pide ≤ 10 %). ES-18 lo quiere tibio; las dos cosas no caben del todo sin oscurecer la luz de la lámpara de recepción.
- `content/atmosphere/piso-N.json › fog` no se lee: la niebla vive en `efectos.json › niebla`. Se decide con el nombre y el dueño de los archivos de atmósfera.
- El motor no carga el atlas `interactuables` (ronda 1): la `llave` sale del sustituto procedural y la señal de salida es el sustituto de `ui.json` (24 × 16), no `senal_salida` del atlas (32 × 16, diseño anterior a DL-2). Decidir si se adopta el asset (y con qué medidas) o se redibuja según DL-2 (Visual). La mancha radial del suelo (DL-7) sigue en el kit.

## Seguimiento anotado por el render (ronda 3, sin resolver en código)
- **Señal de salida en la oscuridad (ES-105, Visual/Diseño).** Con la baliza de salida reducida a 16 px (DL-106), el muro de alrededor ya no se aclara: el marco `N0` frente al muro da 1,8–2,7:1 en las escenas oscuras y la señal se lee por el panel `G2` (2,8–4,2:1). En `lamp-cone-S` ni el marco ni el panel llegan a 3:1 (2,66 y 2,76): el muro queda en la franja media. Subirlo pide cambiar el dibujo de la señal (p. ej. un filete exterior, como la línea de contacto doble); no se ha tocado.
- **Oscuridad del cuadro y radio de la luz de lectura.** Con el radio ≤ 100 px (ES-101) la escena más oscura queda en 89,8–90,0 % de L < 0,05 (objetivo propuesto 78–88 %): bajar de ahí exige que el charco cubra casi entero el disco de 100 px con L ≥ 0,05, es decir, volver al disco. Falta fijar el rango de M4.
- **Brillo al 50 %.** A brillo pleno el peor obstáculo a ≤ 3 tiles queda en ≥ 3,17:1; al 50 %, en 2,4–3,7. En suelos de luminancia media (≈ 0,13–0,24: borde del cono, núcleo de Daniel) ninguna línea de 1 px llega a 3:1 al 50 % (la clara tiene tope 0,7; la oscura es `N0`). Mejorarlo pide una línea más gruesa o más clara: decisión de Visual.
- **Línea de contacto clara (DL-101) también en muros.** Bajo los muros norte se ve como un filete claro horizontal cuando Daniel está cerca. Revisar con Visual.
- **Colisión del carro y la fregona (DL-102).** La huella es una celda de 32 × 32 y el dibujo deja suelo visible dentro (≈ 40 % de la celda). Hace falta colisión por debajo de la celda (R-02); los datos no lo pueden expresar.
- **Contrato de datos de sala.** `footprint` admite ahora una lista de rectángulos (mostrador en U, DL-102). Es el esquema provisional del puente; Mario lo reconcilia con `room.schema.json`.
- **Sombra del piso 2 (ES-106).** Medida ≈ (12,22,21), algo más verdosa que la referencia (16,26,33): una sombra más azul baja de ΔE76 11 frente al piso 1 (10,5). La del piso 3 (≈ 44,42,34) es más clara que la referencia (29,28,24) por la misma razón frente a los pisos 2 y 4. Cuadro cálido: 9,7 % en `grade-piso-1` y 10,1 % en `grade-piso-3` (rozan el 10 %).
- **Origen del cono al N y al S (MV-104).** Sale de la lente de la mano derecha medida en el atlas de la ronda 2 (N (11,−27), S (8,−15)); al fusionar el kit 207281d y MV-105 hay que volver a medirlo.
- **Peor caso de coste (RD-104).** `perf-peor-caso` carga los emisores de zona `mundo` (vapor, goteo, fuego, pavesas, nieve), que las salas del juego aún no declaran: la escena mide un coste que la sala de muestra no tiene hoy.
- **Parpadeo junto a Daniel.** La luz de emergencia varía el 41 % en su región y el 9 % en el suelo a ≤ 96 px de Daniel (ronda 2: 2,8 %). Con el umbral estricto de la captura (Δ 0,02) el suelo junto a Daniel no registra episodios; si debe registrarlos es decisión de Diseño.
- Sigue abierto MV-7 (Daniel en px enteros frente a la cámara con fracción).

## Seguimiento de la integración con R-01 (rebase sobre `main`, 2026-12-06, sin resolver en código)
- **Ancho lógico variable de R-01 sin aprovechar.** La regla de escala es la de R-01 (`fitViewport`: K, umbral 0,08, entera o fraccionaria, canvas del tamaño del búfer); para 640 × 360 da la misma escala que el letterbox del puente y las capturas salen idénticas. Pero R-01 calcula un ancho lógico entre `minLogicalWidth` y `maxLogicalWidth` (640–800) y el render dibuja siempre 640 × 360 centrado (`src/Client/worldRect.ts`): en pantallas más anchas que 16:9 el sobrante queda en `N0` a los lados (p. ej. 844 × 390 a DPR 3: ancho lógico 800, 160 px lógicos sin mundo). Decidir si el render crece al ancho lógico (render targets y cámara de ancho variable) depende de VS-01.
- **Título de R-01 sobre el mundo.** La capa de UI de R-01 dibuja «Umbral» encima del juego (contenido provisional de R-01). Con `?debug&capture=1` se oculta la capa entera para que la captura sea sólo el mundo. Decidir si el título sigue en pantalla con el render (Visual).
- **Aviso de girar.** Manda el de R-01: texto `ui.json › rotateNotice` («Gira el móvil») y sólo en vertical con puntero táctil. Sale `sistema.json › girarDispositivo` («Gira el dispositivo»), que ya no se leía. `medicion.html` adopta la misma regla y conserva su texto (`medicion.json › gira`).
- **Patrón de prueba de R-01 sin enchufar.** `WorldRenderer` sale (su presentación la hace `PresentPass`); `testPattern.ts` y su test siguen, pero el juego ya no lo dibuja. Decidir si se expone tras `?debug` o se retira.
- **Dependencias frente al ADR-002 de `main`.** (a) `npm test` necesita `sharp` (`tests/unit/tools/` → `scripts/assets/lib/png.ts`) y ADR-002 dice que `npm test` no la necesita (AC-105). (b) `sharp` se importa también en `assets/source/tools/*.mjs`, fuera de `scripts/assets/`. (c) `scripts/video/` usa `ffmpeg` (`video:frames`, `video:medir`) y ADR-002 deja fuera toda herramienta de vídeo. (d) `scripts/capture/launch.ts` usa el canal `msedge`. (e) ADR-002 pide anotar las versiones de `sharp` y `playwright` en la tabla de ADR-001; falta. El ADR del render pasa a [ADR-003](../adr/ADR-003-herramientas-de-desarrollo.md) (propuesto).
- **`medicion.html` mide con el canvas del juego.** La página usa el mismo ajuste de R-01 (`src/Client/layout.ts`): el canvas mide el búfer, no el viewport entero (844 × 390 a DPR 3: 2400 × 1080 en vez de 2532 × 1170). Las cifras de coste y memoria de antes del rebase no son comparables una a una con las nuevas. `medicion-check.ts` espera ya el ancho del búfer.
- **`tsconfig.node.json`** añade los tipos del DOM y de `vite/client`: los tests y scripts del render importan módulos de `src/Client` y `src/Render`. La frontera del núcleo no cambia (`tsconfig.game.json` y el test de frontera).
- **AC-06** une la decisión de `main` (P-01, P-03: media ≥ 55, caídas ≤ 1 s, 60 s, al menos un nivel de calidad) con el texto de B-4 de la rama (escena de rendimiento y «ese nivel cumple AC-01, AC-03, AC-04 y AC-05»). Que lo revise QA.
- **Tecla de depuración `1`.** `DEBUG_KEYS.Digit1` vale `0` y `main.ts` descarta las teclas con `if (!k)`: la tecla 1 no enciende la primera luz. Viene del render; no se ha tocado.

## Seguimiento: ES-201 / DL-201 corregido (canto de contacto, ronda 3)
Corrección hecha por decisión de Mario, sin ronda de críticos. La medida es la de Desarrollo, con el método de Diseño (`obst.mjs` de la ronda 3: franja interior frente a franja de suelo de 3–8 px, por lado, peor lado real a ≤ 96 px), sobre las 23 escenas con luz.
- **Construcción.** El píxel claro ya no va sobre el suelo. A ≤ `radiusPx` de Daniel, en cada lado con suelo delante, el contorno exterior pasa a `N0` sin iluminar: es el píxel de borde del objeto o la línea `N0` bajo la base. El píxel justo por dentro es el canto. Su tono sale del albedo más claro del material: ese píxel y 3 px hacia dentro, con saturación 0,35. Tiene tope de luminancia 0,46, en luminancia y en gris. Sobre suelo claro (cono, lámparas) el canto sigue, y la separación la da el `N0` sin iluminar; ya no se pinta `N0` sobre el suelo. Desaparece la línea clara bajo el muro norte de la ronda 3: ahora el canto es la fila inferior de su cara.
- **`maxLuminance` 0,46 (no 0,45).** Con 0,45, el peor lado medido da 2,99 (`oclusion-columna`, sur). 0,46 es el tope que aún deja ≥ 1,4:1 frente a `W4` en gris. Modelo: el peor suelo (≈ 0,116) da 3,07:1.
- **Medidas, antes → después.** Peor obstáculo a brillo pleno: 3,17–4,50 → 3,03–3,83, quitando los píxeles de la capa emisiva (anillo y corchetes), que no son del obstáculo. Con esos píxeles dentro, el mostrador norte da 2,86 en `high-contrast` y 2,91 en `worst-case-dark-piso-1`: el anillo de la llave cae sobre su contorno. En gris: 3,12–4,83 → 3,04–3,91. Canto frente a `W4`: 1,02 → 1,43 (en gris, 1,05 → 1,40). Píxeles de suelo aclarados junto a muros y props: 269–496 → 0 por cuadro.
- **Queda abierto.** Brillo al 50 % (DL-104): el peor lado pasa de 2,16–3,65 a 2,05–3,05; quedan por debajo de 3 22 de 23 escenas (antes, 11). Es efecto directo de bajar el tope de 0,7 a 0,46. Con `onlyFacingDaniel: true` (canto sólo en los lados que miran a Daniel) caen por debajo de 3 22 de 23 escenas (mínimo 1,53), así que queda en `false`. El margen a brillo pleno es de centésimas (3,03): cualquier cambio de suelo cerca de 0,11–0,12 lo puede romper. El coste en GPU no está medido (la captura sin GPU da «n. d.»).

## Seguimiento: hallazgos menores de la ronda 3 corregidos sin ronda de críticos
Encargo de Mario. Medida de Desarrollo con los scripts de los críticos de la ronda 3 (`measure.mjs`, `obst.mjs`), sobre las 24 escenas con luz.
- **Corregidos:** MV-201/AC-201 (`vetoRampPerS` 0,3; el test usa los límites reales), AC-202 (test de `App.step` → veto con `reduceFlicker`), ES-202 (hombro por canal 0,8/0,2 antes del tope L2), ES-203 (lente `W3` en la capa emisiva), ES-204 (sombras de los pisos 4 y 5), DL-202 (`playerCoreBeacon.minLight` 1,6), RD-201 (reparto por ablación; las pasadas que suman más que el fotograma no se publican), RD-204 (`medicion.html`: «Seguir» y confirmación de «Repetir»), AC-203 (series con veto en la captura; código de salida 1 si falla un veredicto).
- **Sin cumplir del todo:** ES-202 retiene 0,49 (no 0,5) en `camara-fraccion`, y el suelo más cercano del cono llega al color del tope L2 (p99 de L 0,60 → 0,73, por encima de `W4` 0,68) en 1.200–2.000 px por cuadro; el anillo no cambia (2,40 → 2,36). Lo deben mirar Estilo y Diseño (DL-6). ES-204 se queda en el 45 % (piso 4) y el 20 % (piso 5) del camino a la referencia: más allá, los pares 2–4 y 1–5 bajan de ΔE76 11. El piso 1 no se mueve: su referencia empeora el par 1–2. El piso 2 baja `highlightSaturation` de 0,55 a 0,5 para que el hombro de ES-202 no deje el par 1–2 en 10,92 (queda en 11,09). DL-202 necesita 1,6, no 1,4: con 1,4 la banda se queda en 0,231–0,235.
- **Para William (kit):** la lente de `daniel_lampara_s` mide 1 px (ensancharla a 2, ES-203). En `daniel_caminar_lampara_n_2` y `_n_5` el único `W3` está en la mano izquierda, lejos del origen del cono: en esas celdas no hay lente que encender.
- **Para la ablación (RD-201):** la medida añade unos 21 s por medida (3,5 min en la medida completa de `medicion.html`). En este equipo sólo el canto de contacto (1,3–1,7 ms de 2,5) y la niebla del piso 4 en `alta` (0,10 ms) quedan por encima del ruido.
