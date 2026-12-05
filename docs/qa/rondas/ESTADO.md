# Estado de las rondas — lenguaje visual + motor (R-03)

> Léelo al empezar cada sesión y tras cada compactación. Se reescribe al cerrar cada ronda.
> Protocolo: [PLAN §9](../../PLAN.md). Historial: [BITACORA.md](BITACORA.md). Hallazgos: [HALLAZGOS.md](HALLAZGOS.md).

**Actualizado:** 2026-12-05 · **Ronda actual:** 1 — Primera imagen (en curso) · Ronda 0 cerrada

## Ramas y PR

| Rama | Contenido | PR | Estado |
|---|---|---|---|
| `docs/plan-v2` | Plan v2, roles y reparto | [#1](https://github.com/Dejesumensaje/umbral/pull/1) borrador | Espera aprobación de Mario y William |
| `visual/R-03-estilo-kit` | Lenguaje visual, referencias fijadas, kit, registro de rondas | [#2](https://github.com/Dejesumensaje/umbral/pull/2) borrador | En curso |
| `feat/R-03-camara-luz` | Scaffold puente + render WebGL + herramientas (árbol `../umbral-render`; fusiona la rama visual) | — (se abre al cerrar la ronda 1) | En curso |
| `feat/R-01-base`, `feat/R-02-movimiento` | De Mario | — | No están en `origin` |

## Decisiones vigentes

- Reparto híbrido: William hace lenguaje visual + render de R-03 en borrador; Mario R-01, R-02, esquemas, G0/G3.
- **Tile de 32 px, 640×360 lógicos (VS-16 resuelta por William el 2026-12-05).** Falta la validación técnica de Mario. Daniel 32×48 (hitbox propuesta 20×12), Vigía 32×64, Sombra 48×32, Ana 32×48.
- **Referencias fijadas** en [`assets/source/refs/LOCK.md`](../../../assets/source/refs/LOCK.md): identidad, Daniel, Vigía, Sombra, Ana, albedo plano, cinco pisos, interactuables. Cada una vale sólo para lo que indica su fila.
- Proyección: cenital ¾ ortogonal con muros frontales. **Nunca isométrica** (tres imágenes de la tanda 1 se descartaron por eso; los prompts deben decirlo de forma explícita y llevar una referencia fijada como entrada).
- Umbral de FPS: ≥ 55 en el dispositivo Primario (`docs/qa/dispositivos.md`, P-01).
- Assets generados: `placeholder: true` hasta decidir licencias. El albedo se pinta con luz plana.
- Vídeo como referencia de movimiento: diseño fijado → clip corto → frames → medidas → animación procedural (personajes por piezas; efectos como shaders y partículas). Los clips no son assets.
- Volver a investigar si los constructores se atascan por referencias malas o datos que faltan (fila de bitácora «vuelta a la ronda 0»).
- Las herramientas se arreglan o mejoran cuando no rinden; cada cambio es una fila de bitácora.
- Tope de gasto en generación: 75 USD. Gastado: 0,80 USD (ver [FAL.md](FAL.md)).

## Ronda 0 — cerrada

| Tarea | Estado |
|---|---|
| PR `docs/plan-v2` | Hecha (#1) |
| Registro de rondas y rúbrica | Hecho |
| Enmienda de la spec R-03 | Hecha (`0098bab`, `95eed3e`); **falta G0 de Mario** |
| Investigación de referentes | Hecha (`docs/design/research/referentes.md`) |
| Análisis de láminas | Hecho (`docs/design/research/laminas-analisis.md`) |
| `visual-style.md` | v0.3; VS-16 resuelta; VS-15, VS-17 y VS-18 abiertas |
| Referencias de identidad | Fijadas (16 imágenes generadas, 13 elegidas, 3 descartadas) |

## Ronda 1 — tareas

| Tarea | Quién | Estado |
|---|---|---|
| Scaffold puente (spec R-01, sin CI ni Netlify) | Constructor Sonnet | Hecho y verificado (`f22d2c5`) |
| Render WebGL v1 | Constructor Opus | En curso |
| Herramientas: assets, captura, vídeo, `assets/palette.json` | Constructor Sonnet | En curso |
| Clips de movimiento V1 (Daniel lado/frente, Vigía, Sombra) → frames → medidas | Orquestador | Clips enviados; falta medir |
| Documentos de dirección de arte (`docs/design/art/`, `docs/design/floors/`) | Agente visual | Pendiente |
| Kit v1: Daniel + piso 1 (luz plana) → pipeline → atlas + manifiesto | Orquestador + pipeline | Pendiente (espera a las herramientas) |
| Rig procedural de Daniel con las medidas del vídeo | Constructor | Pendiente (espera al render v1 y a las medidas) |
| Capturas + panel completo de 5 críticos + diagnóstico | Críticos nuevos | Pendiente |

## Hallazgos abiertos

Ninguno registrado todavía (el primer panel es el de esta ronda).

## Pendiente de las personas

- Mario: aprobar la PR #1; G0 de la spec R-03 enmendada; validar tile de 32 px y `display.json`; decidir ADR-002 (`sharp`, `playwright`, `@types/node`) y la redacción del *fallback* de ADR-001 (el render es sólo WebGL).
- William y Mario: forma de la lámpara (linterna o farol), ascensor de las láminas, rojo en el piso 5 (ver `LOCK.md`, «Por decidir»).
- La spec R-01 habla de 1280×720 de diseño; el scaffold puente usa 640×360 internos escalados. Mario decide cómo queda en R-01.

## Siguiente acción

Esperar a los dos constructores de la ronda 1. Mientras: revisar los clips de movimiento, extraer frames y medir; lanzar los documentos de dirección de arte; generar las bases de luz plana del kit del piso 1.
