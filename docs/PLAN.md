# Plan de trabajo — Mario y William

Cómo avanzamos los dos en paralelo sin pisarnos. Complementa al [harness](harness.md) (proceso) y a [STATUS.md](STATUS.md) (estado real). Si este plan y STATUS no coinciden, manda STATUS.

## 1. Asignación

| Persona | Rol principal | Además | Revisa (QA) | Subagentes que usa |
|---|---|---|---|---|
| **Mario** | Visual | Contenido: layouts de pisos, datos de niveles, textos del juego | Las receipts de William | `visual` para producir, `qa` para revisar |
| **William** | Desarrollo | Build, CI, Netlify, esquemas de datos | Las receipts de Mario | `desarrollo` para producir, `qa` para revisar |

Regla de oro: **cada uno escribe sólo en sus carpetas y revisa las del otro.** Nos comunicamos por contratos (esquemas, layouts, specs), no editando archivos ajenos.

## 2. Propiedad de archivos

| Ruta | Dueño | El otro… |
|---|---|---|
| `src/`, `tests/unit/`, `tests/integration/`, `scripts/` | William | Lee y revisa; no edita |
| `package.json`, lockfile, `vite.config.*`, `tsconfig.*`, `.nvmrc` | William | No edita (dependencias sólo vía ADR) |
| `.github/workflows/`, `netlify.toml`, `docs/adr/` | William | Revisa |
| `content/**/*.schema.json` (esquemas) | William | Pide cambios en la PR o en la reunión diaria |
| `content/levels/`, `content/text/`, `content/words/` (datos) | Mario | William no edita valores; CI los valida con el esquema |
| `content/balance/player.json`, `input.json`, `enemies.json`, `items.json` | William | Mario propone valores en la PR |
| `content/balance/light.json`, `ui.json` | Mario | William propone valores en la PR |
| `docs/design/visual-style.md`, `docs/design/floors/`, `docs/design/ui.md` | Mario | Revisa la viabilidad técnica |
| `docs/design/references/` (infografías por piso; guía de lectura, no assets) | Mario | Las consulta; no las edita |
| `assets/` y `assets/manifest.json` | Mario | No edita |
| `docs/specs/R-XX-*.md` | Responsable de la receipt (tabla §4) | Revisa G0 |
| `docs/receipts/R-XX/` | El responsable crea el borrador | El revisor completa «Estado QA» y los gates |
| `docs/qa/`, `tests/manual/` | Quien escribe el archivo (archivos nuevos, nunca editar el del otro) | — |
| `AGENTS.md`, `CLAUDE.md`, `docs/harness.md`, `docs/design/gdd.md`, `docs/design/narrative.md`, este plan | Compartidos | Sólo por PR `docs/…` aprobada por ambos |
| `docs/STATUS.md` | Compartido | Cada uno actualiza **sólo sus filas**, dentro de su PR |

## 3. Reglas para no pisarnos

1. **Ramas:** Mario usa `visual/R-XX-slug`; William, `feat/R-XX-slug`. Duran menos de 2 días. Cada mañana, `git pull --rebase origin main`.
2. **Una spec, dos ramas.** Cuando una receipt tiene trabajo de ambos (R-03, R-06, R-07, R-08), cada uno abre su rama sobre la misma spec. La receipt se cierra cuando las dos PR están en `main` y los AC pasan.
3. **Orden de merge:** lo que el otro consume entra primero. Esquema antes que datos; `visual-style.md` antes que el render que lo usa.
4. **Contratos primero, en PR pequeñas:** William publica el esquema (aunque sea mínimo) antes de que Mario escriba datos. Mario publica el layout ASCII con medidas antes de que William programe la mecánica de esa sala.
5. **Nadie espera:** William avanza con rectángulos de color si faltan sprites; Mario diseña en ASCII o Markdown si falta el esquema. Los placeholders se marcan como tales.
6. **Sesiones de agente separadas:** una sesión por persona y por receipt. La sesión de Mario no toca `src/`; la de William no toca `assets/` ni datos de `content/levels/`.
7. **QA cruzada:** el revisor de cada receipt es siempre la otra persona, en su propia sesión, con el subagente `qa`.
8. **Si necesitas un cambio en un archivo del otro**, lo pides en su PR o en la reunión diaria. No lo editas tú.

## 4. Receipts: responsable, ramas y revisor

| Receipt | Responsable (spec y cierre) | Rama de Mario | Rama de William | Revisor G3 |
|---|---|---|---|---|
| R-01 Base publicable | William | — | `feat/R-01-base` | Mario |
| R-02 Movimiento y colisión | William | — | `feat/R-02-movimiento` | Mario |
| R-03 Lectura visual y luz | Mario | `visual/R-03-estilo-kit` | `feat/R-03-camara-luz` | William (lo visual) / Mario (lo técnico) |
| R-04 Interacción y progreso | William | `visual/R-04-ui-objetos` | `feat/R-04-interaccion` | Mario |
| R-05 Amenaza y palabra | William | `visual/R-05-vigia-textos` | `feat/R-05-vigia` | Mario |
| R-06 Pisos 1–2 conectados | William | `visual/R-06-pisos-1-2` | `feat/R-06-pisos-guardado` | Mario |
| R-07 Pisos 3–4 | Mario | `visual/R-07-pisos-3-4` | `feat/R-07-tabla-fuego` | William |
| R-08 Piso 5 y finales | Mario | `visual/R-08-azotea-tablero` | `feat/R-08-tablero-finales` | William |
| R-09 Pase de lanzamiento | William | `qa/R-09-accesibilidad` | `qa/R-09-rendimiento` | Ambos, cruzado |

**Pipeline de specs:** mientras se implementa la receipt N, su responsable escribe la spec de la siguiente que le toca y el otro la revisa (G0). Así nunca se empieza sin spec.

## 5. Plan por fases

Cada fase tiene dos carriles paralelos y termina en un **punto de encuentro** (H), donde los dos verifican juntos antes de seguir.

### Fase 0 — Arranque

| Mario | William |
|---|---|
| **M0.1** `visual-style.md` v0: **tamaño de tile** (desbloquea R-02), escala de Daniel, paleta base, áreas seguras de UI (zona del stick y de los botones), contraste mínimo | **W0.1** Conectar el repo a Netlify (o pedírselo a quien administre la cuenta) |
| **M0.2** `docs/qa/dispositivos.md`: móvil objetivo (uno que tengamos a mano), navegadores y umbral de FPS | **W0.2** R-01: scaffold, versiones en ADR-001, CI, `netlify.toml`, canvas 1280×720 |
| **M0.3** Revisar G0 de R-01 y R-02 y pasarlas a «en curso» | **W0.3** Revisar `visual-style.md`: el tile cuadra con 1280×720 y con el escalado pixel-perfect |

**H0:** R-01 en `main` con preview funcionando y tamaño de tile fijado → empieza R-02.

### Fase 1 — Núcleo jugable (R-02, R-03)

| Mario | William |
|---|---|
| **M1.1** Kit temporal: Daniel, suelo, pared e interactuable, registrados en `assets/manifest.json` | **W1.1** Primero, una PR pequeña con `content/levels/room.schema.json` y la sala de prueba |
| **M1.2** `floors/piso-1-lobby.md`: ASCII, rutas, punto seguro, patrulla del Vigía, posición de llave, `NO` y escalera | **W1.2** R-02: comandos, movimiento, colisión, teclado, stick y bloqueo de scroll |
| **M1.3** QA de R-02 en el móvil real (AC-05, AC-06) | **W1.3** Overlay de depuración con colisiones visibles, para que Mario valide sus layouts |
| **M1.4** R-03 (rama visual): `visual-style.md` final y valores de `light.json` | **W1.4** R-03 (rama feat): cámara por sala, capa de luz PixiJS, parpadeo y ajustes con persistencia |
| **M1.5** Escribir la spec de R-07 (adelantada, porque es de contenido) | **W1.5** Escribir la spec de R-04 |

**H1:** R-03 cerrada. **Jugamos 5 minutos juntos en el móvil real.** Si el tacto o la legibilidad fallan, se corrigen antes de seguir (harness §14).

### Fase 2 — Interacción y amenaza (R-04, R-05) → vertical slice del piso 1

| Mario | William |
|---|---|
| **M2.1** `docs/design/ui.md`: prompt contextual (icono + verbo), inventario de 4 espacios, bitácora, pausa. Va **antes** de la parte de UI de R-04 | **W2.1** R-04: interactuables, prioridad de interacción, inventario, llave, lámpara y un bloqueo (CU-03, CU-04) |
| **M2.2** Sprites de llave, lámpara, puerta abierta/cerrada y Vigía | **W2.2** Esquemas de `content/words/` y `content/text/` |
| **M2.3** `content/levels/piso-1.json` a partir del ASCII | **W2.3** R-05: Vigía (patrulla y visión), empuje con 2 usos, reinicio en punto seguro, palabra en la bitácora (CU-06) |
| **M2.4** Textos del piso 1 (nota «Tú cerraste la puerta», radio, `NO`), revisados con `anti-slop-game` | **W2.4** Spec de R-06 |
| **M2.5** Decisiones de R-04 junto con William: ¿la bitácora pausa el mundo? ¿la defensa ocupa inventario? | |
| **M2.6** Fuente y licencias de audio (antes de R-05) | |

**H2:** **vertical slice del piso 1** de principio a fin en la preview. Lo prueba alguien que no sea ninguno de los dos.

### Fase 3 — Pisos 1–2 conectados (R-06)

| Mario | William |
|---|---|
| **M3.1** `floors/piso-2-apartamentos.md` y `content/levels/piso-2.json` | **W3.1** Escaleras, fundido, punto de entrada y conservación del estado (CU-07) |
| **M3.2** Marcas que sólo revela la lámpara, sprite de la Sombra y paleta del piso 2 | **W3.2** Sombra: oscuridad, reacción a luz y ruido (CU-05) |
| **M3.3** Textos de Irene y `VUELVAS`; Ana como voz breve | **W3.3** Guardado local y `Continuar` (CU-01) |
| **M3.4** Spec de R-08 | **W3.4** Validación de contenido en CI: IDs, conexiones entre pisos, sin soft-lock por datos |

**H3:** jugamos los 2 pisos juntos. Se deciden ajustes antes de producir los pisos 3–5; es lo más barato de cambiar.

### Fase 4 — Pisos 3–4 (R-07, responsable Mario)

| Mario | William |
|---|---|
| **M4.1** Layouts y JSON de los pisos 3 y 4 | **W4.1** Hueco + tabla, fuego + extintor y bloqueos de vapor o agua |
| **M4.2** Sprites: máquinas, vapor, agua, fuego, tabla, extintor | **W4.2** Vigía en corredor estrecho; Sombra + fuego (decidir si el fuego la atrae) |
| **M4.3** Textos de Tomás y Lía; recuerdo de Sergio y Ana; `A` y `CERRAR` | **W4.3** Test de integración de la ruta crítica 1→4 sin soft-lock |

### Fase 5 — Piso 5 y finales (R-08, responsable Mario)

| Mario | William |
|---|---|
| **M5.1** Layout de la azotea; presencia de Ana (nunca como enemiga) | **W5.1** Lógica del tablero: sólo acepta posiciones correctas y da una pista sutil (CU-08) |
| **M5.2** UI del tablero (arrastrar y tocar) y botones `Transmitir` / `Destruir registro` con confirmación clara | **W5.2** Elección final, epílogos, créditos y reinicio (CU-09) |
| **M5.3** Textos de los epílogos Revelar y Callar, y créditos | **W5.3** Test de integración de la ruta completa con ambos finales |

### Fase 6 — Lanzamiento (R-09)

| Mario | William |
|---|---|
| **M6.1** Recorrido completo en el móvil: contraste, parpadeo, tamaño de texto, controles | **W6.1** Rendimiento: carga < 2 s, FPS en el móvil objetivo, cambio de piso |
| **M6.2** Licencias en el manifiesto; nada con `placeholder: true` en producción | **W6.2** Smoke test de Netlify: URL directa, refresh, versión visible |
| **M6.3** Auditoría de todos los textos con `anti-slop-game` (modo Diagnose) | **W6.3** Duración 25–35 min con un tester externo (GDD §9) |

## 6. Dependencias entre los dos

| Entrega | De → a | Antes de |
|---|---|---|
| Tamaño de tile | Mario → William | R-02 |
| Esquema de nivel + overlay de colisiones | William → Mario | `piso-1.json` (M2.3) |
| `ui.md` (prompt, inventario, bitácora) | Mario → William | UI de R-04 |
| Esquemas de palabras y textos | William → Mario | Textos del piso 1 (M2.4) |
| Layout ASCII del piso N | Mario → William | Mecánicas específicas de ese piso |
| URL de preview por PR | William → Mario | Toda QA en el móvil |
| Sprites definitivos | Mario → William | Nunca bloquea: hay placeholders |

## 7. Ritmo

- **Diario (10 min):** qué entró en `main`, qué bloquea, qué entrega le toca a cada uno hoy (tabla §6).
- **Diario (15 min):** cada uno prueba la última preview del otro.
- **Semanal:** partida desde cero, los tres defectos que más rompen la tensión o la claridad, nota en `docs/qa/`.
- **Límite:** máximo dos receipts activas por persona.

## 8. Cómo arrancar cada sesión de Claude

```text
Mario:   «Trabajamos R-03 rama visual/R-03-estilo-kit. Usa el subagente visual.
          Lee AGENTS.md, docs/PLAN.md y la spec. No toques src/ ni package.json.»

William: «Trabajamos R-01 rama feat/R-01-base. Usa el subagente desarrollo.
          Lee AGENTS.md, docs/PLAN.md y la spec. No toques assets/ ni content/levels/.»

Revisión: «Revisa la PR #N de R-XX con el subagente qa. Tú no escribiste este código.»
```
