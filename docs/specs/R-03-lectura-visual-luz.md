# R-03 — Lectura visual y luz

**Estado:** en curso (William; G0 de la enmienda pendiente de Mario)
**Responsable:** William — Visual (rama `visual/R-03-estilo-kit`) y render en borrador (rama `feat/R-03-camara-luz`, que Mario revisa y adopta; ver [PLAN §5.1](../PLAN.md))
**Revisor:** Mario (G0 y G3)
**Casos de uso GDD:** — (base de CU-05)

**Objetivo:** la sala de prueba se ve oscura y tensa en un móvil real, pero Daniel, las paredes cercanas y un interactuable marcado se distinguen siempre, con y sin `Reducir parpadeo`.

**Historia:** Como jugador, quiero una escena oscura que pueda leer para sentir tensión sin perder el control.

> **Enmienda 2026-12-05 (William, pendiente de G0 de Mario).** El alcance crece para fijar el lenguaje visual y el motor de render antes de producir pisos ([PLAN §5.1](../PLAN.md)). Lo añadido va marcado con «(enm.)». Motivo: sin dirección de arte fijada y sin verla dentro del motor, cada piso posterior se haría a ciegas.

> **Propuesta DL-107 (2026-12-06, Mario; pendiente de confirmar con William, no se fusiona sin su visto bueno).** Tras la [ronda 3](../qa/rondas/ronda-3/diagnostico.md), las salas de muestra de los pisos 2–5 salen de R-03 y AC-10 se reescribe para una sola sala, el lobby del piso 1. Lo cambiado va marcado con «(DL-107)».

## Alcance
- `docs/design/visual-style.md` (Visual): tamaño de tile, escala de sprites, paleta base y paleta por piso (borrador), contraste mínimo, áreas seguras de UI.
- (enm.) Dirección de arte documentada en `docs/design/art/` (Daniel y animaciones, amenazas, arquitectura, luz y efectos, interactuables) y atmósfera por piso en `docs/design/floors/`; investigación de referentes en `docs/design/research/`.
- (enm.) Referencias generadas con varias alternativas por frente; la elegida se fija en `assets/source/refs/LOCK.md` antes de producir los assets de ese frente.
- Kit temporal: tiles de suelo/pared, Daniel con silueta reconocible, un interactuable marcador. Registrados en `assets/manifest.json` con `placeholder: true`.
- (enm.) El kit se amplía: Daniel (reposo, caminar, interactuar, con lámpara), hoja y bucle de movimiento de Vigía y Sombra, silueta de Ana, kit del piso 1 (suelos, muros, puerta, ventana, props) y mini-kit de los pisos 2–5 (suelo, muro, tres props). Todo sigue con `placeholder: true` hasta que el equipo decida licencias de imágenes generadas.
- Cámara que sigue a Daniel con suavizado y se detiene en los límites de la sala.
- Capa de luz en PixiJS (máscara/gradiente primero; filtro sólo si el rendimiento lo permite): ambiente mínimo + halo alrededor de Daniel + cono de lámpara (sólo visual; la mecánica de lámpara es R-04).
- (enm.) Todo el render del juego en WebGL (PixiJS forzado a WebGL, sólo GLSL). La luz se resuelve con un *lightmap* y oclusión de muros; hay dos niveles de calidad y el nivel bajo equivale al gradiente simple previsto arriba, como salida si el móvil objetivo no llega al umbral de FPS.
- (enm.) Referencias de movimiento en vídeo: a partir de cada diseño fijado se genera un clip corto (caminar, reposo e interactuar de Daniel; desplazamiento de Vigía y Sombra; fuego, vapor, lluvia, parpadeo). Los clips son referencia, no assets: se extraen sus frames, se miden (periodo del ciclo, zancada, balanceo, fase de brazos y piernas) y esos datos alimentan la animación del motor.
- (enm.) Animación procedural: los personajes se montan con piezas de píxel (cabeza, torso, brazos, piernas, mochila, lámpara) animadas por datos de poses, no por hojas de frames pintados. Fuego, vapor, lluvia y agua se resuelven con shaders y partículas ajustados contra el clip de referencia. Si en la ronda 1 la marioneta de píxel no alcanza la lectura de las láminas, se vuelve a frames y se anota.
- (enm.) Herramientas para lo anterior: extracción de frames y hoja de contacto de un clip, medición de ciclo, y comparación lado a lado entre el clip y la animación del motor.
- (enm.) Partículas y niebla (polvo, vapor, brasas, lluvia) y un preajuste de atmósfera por piso, definidos como datos. (DL-107) La única sala de muestra de R-03 es el lobby del piso 1, dibujada por código con tiles de la rejilla.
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
- (DL-107) Una sala de muestra por piso para los pisos 2–5. Pasa a R-06/R-07. Se dibuja por código con tiles de la rejilla, sin generación de imágenes; las imágenes generadas sólo sirven como referencia y viven en `docs/design/references/`.

## Contrato de datos/API
- `LightSource`: posición, radio, intensidad, tipo (`ambient | halo | cone | emergency`), patrón de parpadeo.
- `Settings`: `reduceFlicker: boolean`, `highContrastInteractables: boolean` (persisten en `localStorage`).
- `content/balance/light.json`: intensidades, radios, duración máxima de parpadeo (≤ 2 s), destellos por segundo (≤ 3), suavizado de cámara.
- Esquema de `assets/manifest.json`: `id`, `path`, `size`, `author`, `license`, `source`, `placeholder`.
- (enm.) `content/balance/display.json` añade `internalWidth: 640`, `internalHeight: 360` y `tileSize: 32` (propuesta de Visual; Mario valida que cuadra con el escalado de R-01).
- (enm.) `content/balance/atmosphere.json`: un preajuste por piso (gradación, luz ambiente, partículas). `Settings` añade `quality: 'alta' | 'baja'`.
- (enm.) Paleta fijada en `assets/palette.json`; los assets del kit sólo usan colores de esa paleta.

## Criterios de aceptación
1. **AC-01** — Given la sala más oscura, When QA la juega en el móvil objetivo con brillo al 50 %, Then distingue a Daniel, las paredes a ≤ 3 tiles y el interactuable en todo momento.
2. **AC-02** — Given Daniel cerca de un borde de sala, When se mueve, Then la cámara no muestra el exterior de la sala.
3. **AC-03** — Given parpadeo activo, When se mide, Then ningún episodio supera 2 s ni produce más de 3 destellos por segundo.
4. **AC-04** — Given `Reducir parpadeo` activado, When ocurre el evento de parpadeo, Then la luz varía de forma suave sin cambios bruscos.
5. **AC-05** — Given contraste reforzado, When se activa, Then el interactuable es identificable sin depender sólo del color (forma/contorno/movimiento).
6. **AC-06** — Given la escena con todas las luces, When corre en el móvil objetivo, Then mantiene ≥ 55 fps sostenidos, según [`docs/qa/dispositivos.md`](../qa/dispositivos.md) §3: media ≥ 55 y ninguna caída por debajo de 55 durante más de 1 s, medido 60 s en el dispositivo Primario, en al menos uno de los dos niveles de calidad (cierra P-01 y P-03; decisión de Mario, 2026-12-05).
7. **AC-07** — Given cada asset del kit, When se revisa el manifiesto, Then tiene autor, licencia y `placeholder: true`.
8. **AC-08** (enm.) — Given cualquier asset del kit, When corre el verificador, Then el 100 % de sus píxeles opacos pertenece a la paleta fijada y sus celdas miden lo que declara `visual-style.md`.
9. **AC-09** (enm.) — Given una captura a escala entera con la cámara en reposo, When se analiza, Then cada píxel de arte ocupa un bloque uniforme (sin desenfoque ni tamaños de píxel mezclados en la capa del mundo).
10. **AC-10** (enm., reescrito por DL-107) — Given la sala de muestra del lobby (piso 1) con su preajuste de atmósfera, When un revisor que no la construyó la ve en escala de grises, Then distingue sus materiales (suelo, muro y props) y sus fuentes de luz por algo más que el color (valor, textura, silueta o partículas). Distinguir los cinco pisos entre sí pasa a R-06/R-07, cuando cada piso tenga su sala.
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
- (enm.) El render se construye en borrador en `feat/R-03-camara-luz`; si R-01 no está disponible, arranca con un scaffold puente sustituible. Riesgo: retrabajo al rebasar sobre R-01/R-02 reales.
- (enm.) Las láminas de `docs/design/references/` contradicen al GDD en varios puntos (ver PR). Manda el GDD; no se resuelve en código.
- (enm.) Riesgo de alcance: esta receipt deja de ser pequeña. Si G0 lo rechaza, lo marcado «(enm.)» se separa en una receipt nueva sin tocar el resto.
