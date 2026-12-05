# Estado de las rondas — lenguaje visual + motor (R-03)

> Léelo al empezar cada sesión y tras cada compactación. Se reescribe al cerrar cada ronda.
> Protocolo: [PLAN §9](../../PLAN.md). Historial: [BITACORA.md](BITACORA.md). Hallazgos: [HALLAZGOS.md](HALLAZGOS.md).

**Actualizado:** 2026-12-05 · **Ronda actual:** 0 — Cimientos (en curso)

## Ramas y PR

| Rama | Contenido | PR | Estado |
|---|---|---|---|
| `docs/plan-v2` | Plan v2, roles y reparto | [#1](https://github.com/Dejesumensaje/umbral/pull/1) borrador | Espera aprobación de Mario y William |
| `visual/R-03-estilo-kit` | Lenguaje visual, kit, registro de rondas (sobre `ca17c4c` de Mario) | — | En curso |
| `feat/R-03-camara-luz` | Render WebGL en borrador | — | Sin empezar (ronda 1) |
| `feat/R-01-base`, `feat/R-02-movimiento` | De Mario | — | No están en `origin` |

## Decisiones vigentes

- Reparto híbrido: William hace lenguaje visual + render de R-03 en borrador; Mario R-01, R-02, esquemas, G0/G3.
- Propuesta de Visual (pendiente de validación de Mario): tile 32×32, render interno 640×360 ×2, Daniel en celda 32×48.
- Umbral de FPS: ≥ 55 en el dispositivo Primario (`docs/qa/dispositivos.md`, P-01).
- Assets generados: `placeholder: true` hasta decidir licencias.
- Tope de gasto en generación de imágenes: 75 USD. Gastado: 0 USD (ver [FAL.md](FAL.md)).

## Ronda 0 — tareas

| Tarea | Estado |
|---|---|
| PR `docs/plan-v2` | Hecha (#1) |
| Registro de rondas | Hecho |
| Enmienda de la spec R-03 | Pendiente |
| Investigación de referentes | Pendiente |
| Análisis de láminas: recortes y paleta medida | Pendiente |
| `visual-style.md` v0 | Pendiente |
| Rúbrica de críticos | Pendiente |
| Primera tanda de referencias de identidad → elegir y fijar | Pendiente |

## Hallazgos abiertos

Ninguno todavía.

## Siguiente acción

Lanzar en paralelo investigación, análisis de láminas y rúbrica; después `visual-style.md` v0 y la primera tanda de referencias.
