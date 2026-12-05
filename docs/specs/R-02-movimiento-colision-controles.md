# R-02 — Movimiento, colisión y controles

**Estado:** propuesta
**Responsable:** Desarrollo (agente Fable)   **Revisor:** QA (persona u otra sesión)
**Casos de uso GDD:** CU-02

**Objetivo:** Daniel (rectángulo temporal) se mueve en una sala de prueba con teclado y stick táctil, se desliza por las paredes y nunca las atraviesa.

**Historia:** Como jugador, quiero mover a Daniel con precisión en móvil y escritorio para explorar sin pelear contra los controles.

## Alcance
- Comandos de dominio como unión discriminada TS: `Move { x, y }`, `Interact`, `ToggleLamp`, `Push`, `OpenLog`, `Pause` (sólo `Move` y `Pause` tienen efecto en esta receipt).
- Mapeo teclado: WASD y flechas → `Move`; Esc → `Pause`. `preventDefault` en teclas de juego sólo con el canvas enfocado.
- Stick virtual en la mitad inferior izquierda, con zona muerta leída de `content/balance/` (valor inicial propuesto por QA).
- Movimiento en 8 direcciones a velocidad constante; diagonal normalizada; actualización con paso de tiempo fijo. Velocidad, tamaño de Daniel y paso máximo en `content/balance/player.json`.
- Colisión AABB por ejes separados contra una rejilla de tiles sólidos (deslizamiento por esquinas).
- Sala de prueba definida como datos (rejilla ASCII o JSON en `content/levels/`).
- Bloqueo de scroll, pull-to-refresh y zoom gestual sólo sobre el canvas.
- Pausa real: el update del núcleo se detiene.

## Fuera de alcance
- Cámara con seguimiento, luz y sprites (R-03).
- Interacción, inventario (R-04).
- Remapeo de teclas (post-MVP salvo que sea trivial).

## Contrato de datos/API
- `type Command = …` (unión discriminada) consumida por `update(state: GameState, commands: Command[], dt: number): GameState`, pura, en `src/Game/`.
- `content/balance/player.json`: `speed`, `hitbox`, `maxStep`; `content/balance/input.json`: `stickDeadZone`, `stickRadius`.
- Formato de sala de prueba: ancho, alto, tamaño de tile, lista de tiles sólidos, punto de inicio.

## Criterios de aceptación
1. **AC-01** — Given Daniel parado, When se mantiene D, Then avanza a velocidad constante hacia la derecha.
2. **AC-02** — Given W+D a la vez, When se mantienen, Then la velocidad diagonal tiene la misma magnitud que la ortogonal (test unitario).
3. **AC-03** — Given Daniel contra una pared a la derecha, When se mantiene D+S, Then sólo se bloquea el eje X y sigue bajando (test unitario, CU-02).
4. **AC-04** — Given cualquier combinación de entrada durante 60 s, When se mueve contra esquinas y pasillos de 1 tile, Then nunca atraviesa geometría (test con entradas aleatorias semilladas).
5. **AC-05** — Given un móvil horizontal, When se arrastra el stick, Then Daniel se mueve en la dirección del arrastre; dentro de la zona muerta no se mueve.
6. **AC-06** — Given un móvil, When se arrastra o pellizca sobre el canvas, Then la página no hace scroll ni zoom.
7. **AC-07** — Given teclas pulsadas, When la ventana pierde el foco, Then Daniel se detiene (no quedan teclas «pegadas»).
8. **AC-08** — Given juego en marcha, When se pulsa Esc, Then el núcleo deja de actualizarse hasta reanudar.

## Casos límite
- Dos dedos sobre el canvas (stick + futuro botón).
- `dt` grande tras volver de otra pestaña (limitar paso máximo).
- Teclado no QWERTY: usar `event.code`, no `event.key`.

## Evidencia esperada
- Tests unitarios de AC-02, AC-03, AC-04; vídeo corto en móvil real (AC-05, AC-06); checklist manual escritorio.

## Dependencias y riesgos
- R-01 cerrada.
- **Tamaño lógico de tile** fijado por Visual en `docs/design/visual-style.md` (harness §4, pendiente antes de R-02). Si falta, el agente se detiene y lo pregunta; no lo inventa.
- Riesgo: túnel a velocidades altas → limitar desplazamiento por paso < tamaño de tile.
