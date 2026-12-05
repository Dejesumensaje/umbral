# R-03 — Lectura visual y luz

**Estado:** en curso (William; G0 de la enmienda pendiente de Mario)
**Responsable:** William — Visual (rama `visual/R-03-estilo-kit`) y render en borrador (rama `feat/R-03-camara-luz`, que Mario revisa y adopta; ver [PLAN §5.1](../PLAN.md))
**Revisor:** Mario (G0 y G3)
**Casos de uso GDD:** — (base de CU-05)

**Objetivo:** la sala de prueba se ve oscura y tensa en un móvil real, pero Daniel, las paredes cercanas y un interactuable marcado se distinguen siempre, con y sin `Reducir parpadeo`.

**Historia:** Como jugador, quiero una escena oscura que pueda leer para sentir tensión sin perder el control.

## Alcance
- `docs/design/visual-style.md` (Visual): tamaño de tile, escala de sprites, paleta base y paleta por piso (borrador), contraste mínimo, áreas seguras de UI.
- Kit temporal: tiles de suelo/pared, Daniel con silueta reconocible, un interactuable marcador. Registrados en `assets/manifest.json` con `placeholder: true`.
- Cámara que sigue a Daniel con suavizado y se detiene en los límites de la sala.
- Capa de luz en PixiJS (máscara/gradiente primero; filtro sólo si el rendimiento lo permite): ambiente mínimo + halo alrededor de Daniel + cono de lámpara (sólo visual; la mecánica de lámpara es R-04).
- Parpadeo de una luz de emergencia: episodios ≤ 2 s, nunca durante una transición.
- Ajuste `Reducir parpadeo` en pausa: sustituye cambios bruscos por transiciones lentas.
- Ajuste de contraste reforzado para interactuables.
- Medición de FPS visible en modo debug.

## Fuera de alcance
- Arte definitivo, animaciones completas, audio.
- Transiciones entre salas/pisos (R-06).

## Contrato de datos/API
- `LightSource`: posición, radio, intensidad, tipo (`ambient | halo | cone | emergency`), patrón de parpadeo.
- `Settings`: `reduceFlicker: boolean`, `highContrastInteractables: boolean` (persisten en `localStorage`).
- `content/balance/light.json`: intensidades, radios, duración máxima de parpadeo (≤ 2 s), destellos por segundo (≤ 3), suavizado de cámara.
- Esquema de `assets/manifest.json`: `id`, `path`, `size`, `author`, `license`, `source`, `placeholder`.

## Criterios de aceptación
1. **AC-01** — Given la sala más oscura, When QA la juega en el móvil objetivo con brillo al 50 %, Then distingue a Daniel, las paredes a ≤ 3 tiles y el interactuable en todo momento.
2. **AC-02** — Given Daniel cerca de un borde de sala, When se mueve, Then la cámara no muestra el exterior de la sala.
3. **AC-03** — Given parpadeo activo, When se mide, Then ningún episodio supera 2 s ni produce más de 3 destellos por segundo.
4. **AC-04** — Given `Reducir parpadeo` activado, When ocurre el evento de parpadeo, Then la luz varía de forma suave sin cambios bruscos.
5. **AC-05** — Given contraste reforzado, When se activa, Then el interactuable es identificable sin depender sólo del color (forma/contorno/movimiento).
6. **AC-06** — Given la escena con todas las luces, When corre en el móvil objetivo, Then mantiene el objetivo de FPS que QA fije (propuesto: ≥ 50 FPS sostenidos).
7. **AC-07** — Given cada asset del kit, When se revisa el manifiesto, Then tiene autor, licencia y `placeholder: true`.

## Casos límite
- Pantallas de alta densidad (DPR 3): píxel nítido, sin difuminado.
- Modo de bajo consumo del móvil.
- Ajustes que persisten tras recargar.

## Evidencia esperada
- Capturas con/sin `Reducir parpadeo` y con/sin contraste reforzado; lectura de FPS en móvil real; `visual-style.md` revisado por QA.

## Dependencias y riesgos
- R-01 cerrada; R-02 recomendable (para moverse por la sala).
- Riesgo: el shader/máscara de luz cuesta demasiado en móviles medios → probar primero un gradiente precalculado.
- Revisar cumplimiento WCAG 2.3.1 (tres destellos) para el parpadeo.
