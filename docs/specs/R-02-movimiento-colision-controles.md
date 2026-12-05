# R-02 — Movimiento, colisión y controles

**Estado:** en curso (G0 aprobado por William el 2026-12-05 en la revisión del [PR #4](https://github.com/Dejesumensaje/umbral/pull/4); la implementación empieza al cerrar R-01)
**Responsable:** Mario — Desarrollo (agente Fable)   **Revisor:** William — QA
**Casos de uso GDD:** CU-02

**Objetivo:** Daniel (rectángulo temporal del tamaño de su hitbox) se mueve en una sala de prueba con teclado y stick táctil, se desliza por las paredes y nunca las atraviesa.

**Historia:** Como jugador, quiero mover a Daniel con precisión en móvil y escritorio para explorar sin pelear contra los controles.

## Alcance
- Comandos de dominio como unión discriminada TS: `Move { x, y }`, `Interact`, `ToggleLamp`, `Push`, `OpenLog`, `Pause` (sólo `Move` y `Pause` tienen efecto en esta receipt).
- Teclado por `event.code`: WASD y flechas → `Move`; Esc → `Pause`. `preventDefault` en teclas de juego sólo con el canvas enfocado. El canvas toma el foco al cargar y al tocarlo o clicarlo.
- Stick según [visual-style §8.2](../design/visual-style.md): zona de activación, base flotante donde se apoya el pulgar y dirección medida desde ese punto. Sigue al puntero que lo inició e ignora los demás. Fuera de la zona muerta, el vector se cuantiza a la más cercana de 8 direcciones (sectores iguales de 45°) y emite `Move` de magnitud constante; dentro, `Move {0,0}`. Radio (`stickRadiusCssPx`) y zona muerta (`stickDeadZoneRatio`) se leen de `content/balance/input.json`. El stick se mide en px CSS porque la UI se dibuja a resolución nativa, no a la lógica.
- Base y mando del stick como placeholder en la capa de UI, con radio `stickRadiusCssPx`, sólo mientras hay un dedo apoyado. Se dibujan a partir del primer evento táctil (`pointerType: "touch"`); en escritorio sin tacto no aparecen.
- Icono de pausa placeholder arriba a la derecha (visual-style §8.2) que emite `Pause`. `Pause` conmuta: pausa y reanuda.
- Movimiento en 8 direcciones a velocidad constante; diagonal normalizada; paso de tiempo fijo.
- Colisión AABB por ejes separados contra una rejilla de tiles sólidos. Sólo separación por ejes, sin corrección de esquina.
- Sala de prueba de colisión en `content/levels/sala-prueba.json`, validada con `room.schema.json` (tarea D1.1 del [PLAN](../PLAN.md)). Es fixture del rol Desarrollo, no diseño de nivel; vive en `content/` porque la preview la carga (AC-05, AC-06, overlay D1.3) y los niveles son datos (AGENTS.md). Cabe entera en el área segura de juego de [visual-style §2](../design/visual-style.md), porque no hay cámara, y contiene una esquina interior, una exterior y un pasillo de 1 tile.
- Bloqueo de scroll, zoom (pellizco y doble toque), pull-to-refresh y pulsación larga sobre el área de juego, incluidas las barras `N0`.
- Pausa real: el update del núcleo no avanza. Contador de ticks del núcleo en el overlay `?debug` de R-01.

## Fuera de alcance
- Cámara con seguimiento, luz y sprites (R-03). Menú de pausa y sus textos (R-03).
- Interacción, inventario (R-04). Indicador del stick en reposo y botones de acción.
- Corrección de esquina. Remapeo de teclas (post-MVP salvo que sea trivial).

## Contrato de datos/API
- `type Command = …` (unión discriminada) consumida por `update(state: GameState, commands: Command[], dt: number): GameState`, pura, en `src/Game/`.
- Unidades del núcleo: px lógicos de la escala de R-01 (D-03). El tamaño de tile y la hitbox se leen de datos (sala y `player.json`, con valores de visual-style §1 y §3); la spec no fija cifras propias. La posición de Daniel es su ancla en los pies (visual-style §3), que también ordena el dibujo.
- `content/balance/player.json`: `speedTilesPerSecond` (tiles/s); `hitbox` `{ width, height, offsetX, offsetY }` en px lógicos, relativa al ancla.
- `content/balance/simulation.json`: `fixedStepSeconds` (paso fijo de simulación) y `maxFrameDtSeconds` (`dt` máximo que se acumula en un frame, p. ej. al volver de otra pestaña). Invariante comprobado en test: el desplazamiento por paso es menor que 1 tile.
- `content/balance/input.json`: `stickRadiusCssPx` (px CSS) y `stickDeadZoneRatio` (sin unidad, fracción del radio). Sustituyen a `stickRadius` y `stickDeadZone`. Valores iniciales: 56 (decisión de Mario, 2026-12-05: gana `visual-style.md` §8.2 y se retira el 60 de D-01) y 0,15 (≈ 8 px CSS). El valor vive sólo en este archivo; `visual-style.md` lo cita.
- Formato de sala de prueba: ancho y alto en tiles, tamaño de tile en px lógicos, lista de tiles sólidos, punto de inicio.

## Criterios de aceptación
1. **AC-01** — Given Daniel parado, When se mantiene D, Then avanza hacia la derecha a velocidad constante: tras N pasos fijos, el desplazamiento es velocidad × N × paso (test unitario).
2. **AC-02** — Given W+D a la vez, When se mantienen, Then la velocidad diagonal tiene la misma magnitud que la ortogonal; con A+D a la vez, la componente X es 0 (test unitario).
3. **AC-03** — Given Daniel contra una pared a la derecha, When se mantiene D+S, Then sólo se bloquea el eje X y sigue bajando (test unitario, CU-02).
4. **AC-04** — Given la sala de prueba y secuencias de entrada aleatorias con semillas fijas registradas en el test, When se simulan 60 s de pasos fijos con cada una, Then en ningún paso la hitbox se solapa con un tile sólido.
5. **AC-05** — Given Primario y Compatibilidad iOS ([dispositivos.md](../qa/dispositivos.md); iOS en pestaña de Safari y desde la pantalla de inicio, R-01 AC-08 y AC-09) en horizontal, When se apoya el pulgar en la zona de activación y se arrastra, Then Daniel se mueve en la más cercana de las 8 direcciones al arrastre; con el arrastre a menos de `stickDeadZoneRatio` × `stickRadiusCssPx` del punto de apoyo no se mueve; la base dibujada mide `stickRadiusCssPx`; fuera de la zona de activación no aparece el stick.
6. **AC-06** — Given Primario y Compatibilidad iOS (los dos modos), When se arrastra, pellizca, hace doble toque, desliza hacia abajo desde arriba o mantiene pulsado sobre el área de juego (incluidas las barras `N0`), Then la página no hace scroll, zoom ni recarga, y no aparece menú contextual ni selección de texto.
7. **AC-07** — Given teclas pulsadas o el stick en uso, When la ventana pierde el foco o llega un `pointercancel`, Then Daniel se detiene; al volver, sólo se mueve con una pulsación o un toque nuevos.
8. **AC-08** — Given juego en marcha, When se emite `Pause` (Esc o icono), Then con una tecla de movimiento pulsada Daniel no se mueve y el contador de ticks del overlay no avanza; un segundo `Pause` reanuda.

## Casos límite
- Dos dedos sobre el canvas: el stick sigue al primero.
- `dt` grande tras volver de otra pestaña: se recorta a `maxFrameDtSeconds`.
- Teclado no QWERTY (AZERTY): `event.code`, no `event.key`.
- Portátil híbrido: el stick aparece sólo tras un toque.

## Evidencia esperada
- `npm test`: AC-01…AC-04, la parte de núcleo de AC-08 y un test de que `Interact`, `ToggleLamp`, `Push` y `OpenLog` no cambian el estado.
- Vídeo corto en Primario y Compatibilidad iOS: AC-05, AC-06 y la parte táctil de AC-07. No pasan G2/G3 mientras el modelo esté «pendiente» (P-04).
- Lista de verificación en escritorio, Chrome y Firefox: WASD y flechas en las 4 direcciones (AC-01), AC-07, AC-08; el teclado responde sin clic previo; flechas y Espacio no desplazan la página.
- Revisión en la PR: sin literales numéricos de juego en `src/Game/`.

## Dependencias y riesgos
- R-01 cerrada (overlay `?debug`).
- [visual-style](../design/visual-style.md): tamaño de tile (§1; VS-16 resuelta el 2026-12-05: 32 px), hitbox y ancla de Daniel (§3), stick e icono de pausa (§8.2).
- `content/levels/room.schema.json` en `main` (D1.1).
- Riesgo: túnel a velocidades altas → invariante de desplazamiento por paso < 1 tile.

### Decisiones abiertas que bloquean
| ID | Decisión | Quién | Bloquea |
|---|---|---|---|
| VS-12 | Hitbox de Daniel en `player.json`. **Condicional a VS-01 (pendiente):** con la propuesta A (tile 16 px, 320×180) sería 10×6 px en los pies; con la B (tile 32 px, 640×360, Daniel 32×48) queda por recalcular (visual-style propone 20×12). No se fija valor hasta cerrar VS-01. visual-style la asigna a William; PLAN §2 da `player.json` a Mario | William (valor) + Mario (archivo) | AC-03, AC-04 |
| D-01 (radio) | **Cerrada (2026-12-05, Mario).** Radio 56 px CSS; D-01 (60) se retira. Valor sólo en `content/balance/input.json`; visual-style §8.2 lo cita. (No confundir con VS-13 de visual-style, que trata de la zona del stick, no del radio) | Mario | Cerrada |
| Sala | **Cerrada (2026-12-05, Mario).** La sala de prueba es del rol Desarrollo: fixture de colisión, no diseño de nivel, en `content/levels/sala-prueba.json` como excepción de PLAN §2. Contradicción PLAN D1.1 / §2 corregida | Mario | Cerrada |
| Dueño (como R-01 C-7) | **Cerrada (2026-12-05, Mario).** `content/balance/simulation.json` es del rol Desarrollo; el rol Visual aprueba los valores visuales. Añadido a [PLAN §2](../PLAN.md) | Mario | Cerrada |
| P-04 | **Cerrada (2026-12-05).** Modelos en [dispositivos.md](../qa/dispositivos.md); faltan sólo las versiones, que salen de `?debug` | Mario | Cerrada. G2/G3 de AC-05, AC-06, AC-07 (táctil) esperan las capturas |
