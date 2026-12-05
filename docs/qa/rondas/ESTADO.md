# Estado de las rondas — lenguaje visual + motor (R-03)

> Léelo al empezar cada sesión y tras cada compactación. Se reescribe al cerrar cada ronda.
> Protocolo: [PLAN §9](../../PLAN.md). Historial: [BITACORA.md](BITACORA.md). Hallazgos: [HALLAZGOS.md](HALLAZGOS.md).

**Actualizado:** 2026-12-05 (tarde) · **Ronda actual:** 1 — Primera imagen (en curso) · Ronda 0 cerrada

## Ramas y PR

| Rama | Contenido | PR | Estado |
|---|---|---|---|
| `docs/plan-v2` | Plan v2, roles y reparto | #1 | **Fusionada** en `main` |
| `visual/R-03-estilo-kit` | Estilo v0.3, enmienda de la spec, referencias fijadas, registro de rondas | #2 | **Fusionada** en `main` (11:27). No recibe más commits |
| `docs/g0-r01-r02-decisiones` | G0 de R-01 y R-02, validación de la escala de 32 px, layout del piso 1 (Mario) | #4 | **Fusionada** en `main` |
| `docs/r03-enmienda` | Revisión G0 de la enmienda de R-03 (sesión QA de Mario) | #3 borrador | Propone **rechazar** la G0 y partir R-03 en cuatro. Espera respuesta de William |
| `visual/R-03-kit-piso-1` | Dirección de arte, atmósfera de los cinco pisos, estilo v0.4, kit v1 del piso 1 y Daniel, paleta v0.4 | borrador (ver bitácora) | En curso. Sustituye a la rama visual anterior |
| `feat/R-03-camara-luz` | Scaffold puente + herramientas + render WebGL v1 (árbol `../umbral-render`; fusiona la rama visual) | — (se abre al cerrar la ronda 1) | En curso, sin publicar |
| `feat/R-01-base`, `feat/R-02-movimiento` | De Mario | — | No están en `origin` |

## Decisiones vigentes

- Reparto híbrido (PLAN §5.1): William hace lenguaje visual + render de R-03 en borrador; Mario R-01, R-02, esquemas, G0/G3 y merges.
- **Tile de 32 px, 640×360 lógicos** (VS-16, resuelta por William; validada por cálculo por Mario en `docs/qa/validacion-escala-32px.md`; falta la medición de 55 fps). Daniel 32×48 (ancla [16,46], hitbox propuesta 20×12), Vigía 32×64, Sombra 48×32, Ana 32×48.
- **Muro norte de 64 px** (VS-19, confirmada por William): remate de 16 + cara de 48. Laterales y sur, sólo remate. Baldosa de 16 px (2×2 por tile).
- **Referencias fijadas** en [`assets/source/refs/LOCK.md`](../../../assets/source/refs/LOCK.md). Cada una vale sólo para lo que indica su fila.
- Proyección: cenital ¾ ortogonal con muros frontales. **Nunca isométrica**; los prompts lo dicen de forma explícita y llevan una referencia fijada como entrada.
- **Paleta v0.4** (`assets/palette.json`, 56 colores). El albedo se pinta con luz plana y se cuantiza contra la paleta sin los colores reservados (`W4` interactuable, `R2` peligro, `G2` salida, `S1`/`S2` Sombra, `A1` Ana).
- Movimiento: clip → frames → medidas → animación. La fase del ciclo depende de la **distancia recorrida** (un ciclo de dos pasos ≈ 47 px), no del tiempo. El oeste es el este en espejo. Medidas en `docs/design/art/daniel.md` y `amenazas.md`.
- Umbral de FPS: ≥ 55 en el dispositivo Primario (`docs/qa/dispositivos.md`).
- Assets generados: `placeholder: true` hasta decidir licencias.
- Las herramientas se arreglan cuando no rinden; cada cambio es una fila de bitácora. Si los constructores se atascan por referencias malas, se vuelve a investigar.
- Tope de gasto en generación: 75 USD. Gastado: 0,94 USD (ver [FAL.md](FAL.md)).
- Sólo el orquestador ejecuta git. **Antes de cada commit se comprueba la rama** (`git status -sb`): el desvío de hoy vino de no hacerlo tras un cambio de rama externo.

## Ronda 1 — tareas

| Tarea | Quién | Estado |
|---|---|---|
| Scaffold puente | Constructor Sonnet | Hecho (`f22d2c5`) |
| Herramientas: assets, captura, vídeo | Constructor Sonnet + arreglo del orquestador | Hecho (`3146672`, `78e46ff`) |
| Render WebGL v1 | Constructor Opus | Hecho (`fa2c2b2`), con defectos declarados |
| Clips de movimiento → frames → medidas | Orquestador | Hecho (Daniel lado, frente y espalda; Vigía). Falta la embestida de la Sombra |
| Dirección de arte y atmósfera por piso | Agentes visuales Sonnet | Hecho (`71d0a00`) |
| Kit v1: Daniel + piso 1 → pipeline → atlas + manifiesto | Orquestador | Hecho (`01c2bd9`, `70313d1`); `assets:check` OK, 65 assets |
| Llevar el kit a la rama de render | Orquestador | **Siguiente** |
| Integrar el kit en la sala de muestra y corregir los defectos del render v1 | Constructor Opus | Pendiente |
| Capturas + métricas + panel de 5 críticos + `ronda-1/diagnostico.md` | Críticos nuevos | Pendiente |
| PR en borrador de `feat/R-03-camara-luz` | Orquestador | Pendiente (al cerrar la ronda) |

## Hallazgos abiertos

Ninguno del panel todavía. Defectos conocidos del render v1 (los declara el constructor): escena demasiado oscura frente a las láminas; la cara del muro norte se ilumina desde el plano del suelo; la sombra sale de la celda base y no de la columna dibujada; fuga de luz de ~8 px tras una columna de 1 tile; tramado y grano fuertes; el aplique cálido se funde con el cono; falta el contorno de oclusión de Daniel.

## Pendiente de las personas

- **William: responder a la G0 de la PR #3.** Lo que pide: partir R-03 en cuatro (B-1), declarar dependencias sin ADR (B-3: sólo WebGL, herramientas, vídeo, servicio de generación), rehacer AC-06 (B-4), añadir la salida al objetivo y a AC-01 (B-7), y acotar el estado «en curso» a lo no enmendado (B-8). B-2 y B-5 ya están resueltas por las fusiones de hoy (PLAN v2 en `main`, VS-16 resuelta).
- **William y Mario: muros del layout del piso 1** (P1-18). El mapa usa muros de 1 tile y VS-19 pide 2 en el lado norte.
- Mario: ADR-002 (`sharp`, `playwright`, `@types/node`; ffmpeg como binario del sistema para los clips) y enmienda de ADR-001 (sólo WebGL); claves y dueño de `display.json` y de los preajustes de atmósfera.
- William y Mario: forma de la lámpara (linterna o farol), ascensor (el layout de Mario lo pone como decorado fuera de servicio, P1-11), rojo en el piso 5.
- Acentos de `visual-style.md` §5.2 que aún no están en la paleta; reserva de `R2` frente a extintor y baliza.

## Siguiente acción

1. Publicar `visual/R-03-kit-piso-1` y abrir su PR en borrador.
2. Fusionarla en `feat/R-03-camara-luz` y comprobar `npm run assets:check` allí.
3. Reanudar al constructor de render: kit real en la sala de muestra (bloques de 64×64, props ordenados en Y, Daniel con fase por distancia) y defectos de la lista.
4. `npm run build` + `npm run capture -- --ronda 1`, métricas y panel de cinco críticos.
