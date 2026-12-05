# Bitácora de cambios — sólo añadir

Una fila por tarea de agente o decisión del orquestador. Resultado: `mantenido`, `revertido` (con el commit del revert) o `pendiente de crítica`.

| Fecha | Ronda | Agente (modelo) | Rama | Archivos | Commit | Resultado |
|---|---|---|---|---|---|---|
| 2026-12-05 | 0 | Orquestador | `docs/plan-v2` | `docs/PLAN.md`, `docs/STATUS.md`, cabeceras de specs R-01…R-03 | `bb99674` | PR #1 en borrador |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | `docs/qa/rondas/` (estado, bitácora, hallazgos, registro de generación) | — | mantenido |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | `docs/specs/R-03-lectura-visual-luz.md` (enmienda), `docs/qa/rondas/RUBRICA.md` (borrador de agente Sonnet) | `0098bab` | mantenido |
| 2026-12-05 | 0 | Analista de láminas (Sonnet) | `visual/R-03-estilo-kit` | `docs/design/research/laminas-analisis.md`; 45 recortes en `artifacts/refs/` (local) | ver siguiente commit | mantenido |
| 2026-12-05 | 0 | Planificador técnico (sólo lectura) | — | Informe volcado en `docs/design/research/render-notas-tecnicas.md` | ver siguiente commit | mantenido |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | `docs/design/visual-style.md` v0 (tile 32, interno 640×360, celdas, paleta v0, luz, áreas seguras) | ver siguiente commit | pendiente de validación de Mario |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | Fusión con `3606c2e` de Mario: `docs/design/visual-style.md` v0.3 (base v0.2 de Mario + escala 32 px / 640×360 + datos medidos). Mi v0 queda descartada | commit de fusión | pendiente de confirmar VS-16 |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | Spec R-03 (enm.): referencias de movimiento en vídeo y animación procedural; `ESTADO.md`, `FAL.md` (partidas de gasto) | ver siguiente commit | mantenido |
| 2026-12-05 | 0 | Investigador de referentes (Sonnet) | `visual/R-03-estilo-kit` | `docs/design/research/referentes.md` (7 juegos, principios, lo que no se copia, lista para críticos) | ver siguiente commit | mantenido |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | Tanda 1 de referencias (8 imágenes): 5 elegidas, 3 descartadas por proyección isométrica | — | 3 descartadas; se corrige el prompt de proyección |
| 2026-12-05 | 0 | Orquestador | `visual/R-03-estilo-kit` | Tanda 2 (8 imágenes, usando las fijadas como entrada): Daniel, pasillo piso 2, Vigía y Sombra en escena, pisos 3–5, interactuables. `assets/source/refs/` + `LOCK.md` | ver siguiente commit | mantenido (referencias fijadas) |
| 2026-12-05 | 0 | William (decisión) | `visual/R-03-estilo-kit` | VS-16 resuelta: tile de 32 px, 640×360. `docs/design/visual-style.md` | ver siguiente commit | mantenido; falta validación técnica de Mario |
| 2026-12-05 | 0 | Orquestador | — | Tanda V1 de vídeo: 4 clips de movimiento (Daniel lado y frente, Vigía, Sombra) desde los diseños fijados | — | pendiente de revisar |
| 2026-12-05 | 1 | Constructor de scaffold (Sonnet) | `feat/R-03-camara-luz` | Scaffold puente según spec R-01 (sin CI ni Netlify), `display.json`, test de frontera del núcleo, propuesta de ADR-002. Verificado por el orquestador: typecheck, 7 tests y build en verde | `f22d2c5` | mantenido; sustituible por `feat/R-01-base` |
| 2026-12-05 | 1 | Constructor de render (Opus) | `feat/R-03-camara-luz` | Render WebGL v1: núcleo puro (parpadeo, visibilidad, cámara), pipeline de pasadas, sala de muestra, gancho de captura | en curso | en curso |
| 2026-12-05 | 1 | Constructor de herramientas (Sonnet) | `feat/R-03-camara-luz` | `scripts/assets`, `scripts/capture`, `scripts/video`, `assets/palette.json` | en curso | en curso |
| 2026-12-05 | 1 | Agente visual A (Sonnet) | `visual/R-03-estilo-kit` | `docs/design/art/{daniel,amenazas,arquitectura,luz-y-efectos,interactuables}.md` (v0, con lista de comprobación para críticos) | ver siguiente commit | pendiente de crítica |
| 2026-12-05 | 1 | Agente visual B (Sonnet) | `visual/R-03-estilo-kit` | `docs/design/floors/piso-1…5-*.md` (atmósfera, sala de muestra en ASCII, parámetros que pide el motor) | ver siguiente commit | pendiente de crítica |
| 2026-12-05 | 1 | Orquestador | `visual/R-03-estilo-kit` | `visual-style.md`: cara del muro norte de 32 a 48 px + tapa de 16 px (VS-19, propuesta); baldosa del piso 1 en 16 px. Aviso enviado al constructor de render | ver siguiente commit | pendiente de confirmar por William |
| 2026-12-05 | 1 | Orquestador | — | Hojas fuente de luz plana del kit del piso 1 (tiles y props, 2K, fondo magenta); clips V1 revisados: Daniel y Vigía sirven, la Sombra sólo ondula (falta clip de embestida) | — | pendiente de pasar por el pipeline |
| 2026-12-05 | 1 | William (decisión) | `visual/R-03-estilo-kit` | VS-19 resuelta: cara del muro norte de 48 px + tapa de 16 px | ver siguiente commit | mantenido |
| 2026-12-05 | 1 | Constructor de herramientas (Sonnet) | `feat/R-03-camara-luz` | `scripts/assets`, `scripts/video`, `scripts/capture`, `assets/palette.json`, 50 tests | `3146672` | mantenido. Hallazgo de herramienta: el estimador de tamaño de píxel devuelve k=1 con arte generado real (sólo informativo) |
| 2026-12-05 | 1 | Orquestador (arreglo de herramienta) | `feat/R-03-camara-luz` | `scripts/assets/lib/alpha.ts` + `pixelize.ts`: clave de croma magenta (`fondo: "magenta"`), porque el relleno desde las esquinas dejaba huecos cerrados; test nuevo | pendiente de commit | mantenido |
| 2026-12-05 | 1 | Orquestador | `visual/R-03-estilo-kit` | Kit v1 por el pipeline: 18 tiles de 64×64 (2×2 tiles), 15 props, Daniel (6 poses + 16 fotogramas de caminar extraídos de los clips), 2 atlas, `assets/manifest.json`. `assets:check` OK (57 assets, 100 % en paleta) | ver siguiente commit | pendiente de crítica |
| 2026-12-05 | 1 | Orquestador | `visual/R-03-estilo-kit` | Paleta v0.4: 17 colores de albedo medidos sobre las hojas de luz plana (tapicería, vegetal, hormigón claro, madera clara, ladrillo, frío, piel). Motivo: con la base, el sofá caía en ámbar y las juntas en naranja. Primera pasada del kit descartada y rehecha | ver siguiente commit | mantenido (la pasada con paleta corta se descartó) |
| 2026-12-05 | 1 | Orquestador | — | Clips medidos (`medir-ciclo`): Daniel 0,77 s por paso y zancada 0,51; Vigía 1,07 s por paso. Clip V2 (Daniel de espaldas) enviado | — | mantenido |

