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
- `visual-style.md` v0.3 fusiona la v0.2 de Mario (tile 16, 320×180) con la propuesta de 32 px / 640×360. **Decisión abierta VS-16: confirmar 32 o 16 antes de producir el kit.** Daniel 32×48, hitbox propuesta 20×12.
- Umbral de FPS: ≥ 55 en el dispositivo Primario (`docs/qa/dispositivos.md`, P-01).
- Assets generados: `placeholder: true` hasta decidir licencias.
- **Vídeo como referencia de movimiento** (aclaración de William, 2026-12-05): diseño fijado → clip corto → frames → medidas → animación procedural en el motor (personajes como piezas de píxel; efectos como shaders y partículas). Los clips no son assets.
- **Volver a investigar** si los constructores se atascan por referencias malas o datos que faltan; se anota en la bitácora como vuelta a la ronda 0.
- Las herramientas (assets, captura, vídeo) se arreglan o se mejoran cuando no rinden; cada cambio de herramienta es una fila de bitácora.
- Tope de gasto en generación de imágenes: 75 USD. Gastado: 0 USD (ver [FAL.md](FAL.md)).

## Ronda 0 — tareas

| Tarea | Estado |
|---|---|
| PR `docs/plan-v2` | Hecha (#1) |
| Registro de rondas | Hecho |
| Enmienda de la spec R-03 | Hecha (`0098bab`); falta G0 de Mario |
| Investigación de referentes | Pendiente |
| Análisis de láminas: recortes y paleta medida | Hecho (`docs/design/research/laminas-analisis.md`, recortes en `artifacts/refs/`) |
| `visual-style.md` | v0.3 fusionada con la de Mario; VS-16 abierta |
| Rúbrica de críticos | Hecha (`RUBRICA.md`) |
| Primera tanda de referencias de identidad → elegir y fijar | Pendiente |

## Hallazgos abiertos

Ninguno todavía.

## Siguiente acción

Investigación de referentes y primera tanda de referencias de identidad (no dependen de VS-16). Antes de la ronda 1: confirmar VS-16 y que Mario apruebe la PR #1.
