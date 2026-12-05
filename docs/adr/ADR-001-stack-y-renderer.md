# ADR-001 — Stack de lenguaje y renderer

**Estado:** propuesta (bloquea R-01)
**Fecha:** 2026-12-05
**Decisores:** Desarrollo + responsable del proyecto

## Contexto

El harness y el GDD indican «Fable 5.2» como tecnología acordada. El harness v0.2 lo interpreta como **Fable, el compilador de F# a JavaScript** («núcleo Fable puro», «Fable compila a JavaScript»). El README describe Umbral como «videojuego WebGL». No hay renderer elegido.

Hechos a tener en cuenta:
- Fable (F#) requiere .NET SDK para compilar, en las máquinas locales y en CI/Netlify. Hoy no está instalado en al menos una máquina del equipo.
- El juego es 2D de píxel, objetivo móvil horizontal, con capa de luz (máscara/gradiente o shader).
- Se publica en Netlify con previews por PR.

## Pregunta a confirmar

¿«Fable 5.2» se refiere al compilador F#→JS? Si sí, se mantiene. Si se refería a otra cosa (p. ej. la herramienta/modelo con el que se desarrolla), el lenguaje queda abierto y la opción por defecto sería TypeScript.

## Opciones de renderer (para spike de ≤ 1 día)

| Opción | A favor | En contra |
|---|---|---|
| Canvas 2D propio | Sin dependencias, fácil de testear | Luz y muchos sprites cuestan más en móvil |
| PixiJS (WebGL) | Rendimiento, filtros/máscaras para luz, maduro | Bindings desde F# requieren `Fable.Import` o interop manual |
| Phaser | Escenas, input, cámara, tilemaps incluidos | Framework pesado; tiende a meter reglas de juego en el motor |

Criterios del spike: FPS de la sala de R-03 en el móvil objetivo, coste de la máscara de luz, tamaño del bundle, facilidad para mantener el núcleo puro separado del renderer.

## Decisión

_Pendiente._

## Consecuencias

_Se completan al decidir: toolchain fijada, comandos de README, configuración de CI y Netlify._
