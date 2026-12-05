# G0 — Revisión de la spec R-03 enmendada

> **Estado:** G0 **resuelto por Mario el 2026-12-05: pasa con condiciones** (ver [Resolución](#resolución-de-mario-2026-12-05)). El cuerpo de abajo es el borrador de la sesión QA, que proponía rechazarla; se conserva como detalle de los hallazgos.
> **Fecha:** 2026-12-05
> **Revisor:** Mario — sesión QA, agente distinto del autor
> **Spec revisada:** [R-03](../specs/R-03-lectura-visual-luz.md), enmienda de William del 2026-12-05 (lo marcado «(enm.)»), en `visual/R-03-estilo-kit` @ `db6f48a`. Cambios frente a `main`: `git diff 3606c2e db6f48a -- docs/specs/R-03-lectura-visual-luz.md`.
> **Criterio:** [harness §10](../harness.md#10-artefactos-sdd), G0: alcance pequeño, criterios observables, responsable y dependencias claros.

Las citas `R-03:N` son líneas de la spec en `db6f48a`. Clases de hallazgo, como en [g0-R-01-R-02.md](g0-R-01-R-02.md): **bloqueante para G0** (William cambia el texto antes de pasar a «en curso»; Mario sólo revisa el diff), **a resolver antes del AC afectado** (se puede empezar, pero ese AC no se implementa ni se verifica hasta resolverlo) y **nota**.

## Resolución de Mario (2026-12-05)

**Veredicto: G0 pasa con condiciones.** R-03 se mantiene como una sola receipt. Es una excepción a la regla de receipts pequeñas ([harness §1](../harness.md)) y se anota como tal: William la justifica en «Dependencias y riesgos» y cada punto de alcance lleva su AC. La spec pasa a «en curso» completa cuando William aplique las condiciones de abajo y Mario revise el diff.

### Decisiones

| Tema | Decisión | Sustituye a |
|---|---|---|
| Alcance | Una sola receipt, sin partir en cuatro | B-1 (corte propuesto) |
| Vídeo de referencia y animación procedural | **Sale de R-03.** Va como spike después del vertical slice (H2), con spec propia y un criterio medible. Los clips ya generados (tanda V1 de [FAL.md](rondas/FAL.md)) se conservan como referencia y no se generan más hasta entonces | B-1, parte de B-3 (c) |
| Sólo WebGL | Se enmienda ADR-001: PixiJS sólo con WebGL y aviso si no está disponible. Lo redacta Mario | B-3 (a) |
| Herramientas y servicio de generación | ADR-002, que redacta Mario. Nada de eso entra en el repo hasta que esté aceptado | B-3 (b) y (d) |
| Módulos puros del render en `src/Game/` y `tests/unit/` | Los escribe William en borrador: la excepción de R-03 de [PLAN §1](../PLAN.md) se amplía a esas dos carpetas, sólo para R-03. Mario los revisa y adopta | C-9 |
| G3 | Si Mario modifica el borrador al adoptarlo, el G3 de esas partes lo cierra William o una sesión QA que no escribió ese código | B-8 |

### Estado de los bloqueantes

| ID | Estado | Qué queda |
|---|---|---|
| B-1 | Resuelto por decisión | William retira de la spec las líneas de vídeo y animación procedural y las lleva a «Fuera de alcance» con la referencia al spike; añade AC a los puntos de alcance que no tienen |
| B-2 | Resuelto | El plan v2 está en `main` (PR #4) |
| B-3 | Encaminado | Mario redacta la enmienda de ADR-001 y ADR-002. William añade a «Dependencias»: nada entra hasta que estén aceptados |
| B-4 | Abierto | William reescribe AC-06 con el umbral único de 55 fps, la escena de rendimiento con partículas y niebla, el nivel de calidad por defecto y la retirada. P-01 y P-03 se cierran en el PR #6 |
| B-5 | Casi resuelto | Tile 32 y 640 × 360 resueltos (VS-16). William sustituye `tileSize` e `internalWidth` por la referencia al contrato de R-01 (`display.json`: `logicalHeight`, `minLogicalWidth`, `maxLogicalWidth`) e indica el dueño de `atmosphere.json`. Sigue abierta VS-01 |
| B-6 | Casi resuelto | R-01 existe (PR #7). William cambia la línea del scaffold puente: el render se apoya en `feat/R-01-base`, y el puente no implementa alcance de R-02 |
| B-7 | Abierto | William añade la salida al objetivo, a AC-01 y al kit |
| B-8 | Resuelto por decisión | William añade la regla de G3 de la tabla de arriba a la cabecera |

Los hallazgos C-1 a C-11 y las notas siguen como están: se resuelven antes del AC afectado y no bloquean el G0.

## Veredicto propuesto por la sesión QA (sustituido por la resolución de arriba): **G0 rechazada**

La spec enmendada no es una receipt. Mezcla cuatro entregas con dueños, dependencias y formas de verificar distintas: lectura y luz en la sala de prueba, herramientas de assets y captura, dirección de arte con atmósfera de cinco pisos, y un *pipeline* de vídeo con animación procedural. Cinco de los diecisiete puntos de alcance no tienen ningún AC, y otros cinco sólo uno parcial (lista bajo la tabla). Además, la base de la enmienda (PLAN v2, PR #1) no está aprobada en `main`, y la enmienda trae dependencias que no cubre ningún ADR.

La propia spec prevé esta salida ([R-03:76](../specs/R-03-lectura-visual-luz.md)), pero el corte no coincide con la marca «(enm.)»: parte de lo enmendado se queda en R-03, y parte de lo original (AC-08) se va. El corte propuesto está en B-1. Una vez partida, la R-03 núcleo pasa con condiciones si se aplican B-2…B-8.

## Criterios de aceptación

| AC | G/W/T | Evidencia verificable por un tercero | Valores sin fijar | Tras partir | Observación |
|---|---|---|---|---|---|
| AC-01 | Sí | Parcial: prueba perceptiva en el móvil + pares de [visual-style §7.4](../design/visual-style.md) | Modelo del Primario (P-04); qué sala es «la más oscura» | R-03 | Omite la salida (B-7). Falta exigirlo en los dos niveles de calidad y durante un episodio de parpadeo (C-1) |
| AC-02 | Sí | Sí, con test de la función de cámara + capturas en las 4 esquinas | VS-03 (sala menor que la vista), VS-01 (ancho 640–800) | R-03 | Necesita mover a Daniel: R-02 o el puente (B-6, C-2) |
| AC-03 | Sí | No: «se mide» no dice con qué ni qué es un destello | Definición de destello; VS-11 | R-03 | No cubre «nunca en transición ni con input crítico» (GDD:84) (C-3) |
| AC-04 | Sí | No: «sin cambios bruscos» no se puede medir | Variación máxima por segundo con `reduceFlicker` | R-03 | La persistencia de ajustes está en «Casos límite» sin AC (C-4) |
| AC-05 | Sí | Parcial | — | R-03 | Falta el método: prueba a ciegas en escala de grises (C-5) |
| AC-06 | Sí | Sí, según [dispositivos §3](dispositivos.md) | P-03 («sostenido»), P-04, escena y nivel por defecto | R-03 | Mantiene a la vez 50 y 55 fps; la escena no incluye partículas ni niebla; no hay retirada si falla el nivel bajo (B-4) |
| AC-07 | Sí | Sí | Valor de `license` para imágenes generadas | R-03 (+ receipt de dirección de arte para el kit ampliado) | Depende del esquema del manifiesto (D-C, Mario) (C-6) |
| AC-08 | Sí | Sí, si el verificador existe y tiene un caso negativo | VS-16 (medida de celdas), `palette.json` sin reconciliar | Receipt de herramientas | Depende de ADR-002 (C-7) |
| AC-09 | Sí | Sí, con PNG interno exacto | 100 % frente al ≥ 99 % de M2; caso fraccionario | R-03 | Sólo cubre escala entera, cuando lo normal en el móvil es la fraccionaria (C-8) |
| AC-10 | Sí | Parcial: «distingue» sin método ni quién | Quién es el revisor; aciertos exigidos | Receipt de dirección de arte | Necesita los mini-kits y la atmósfera de 2–5 (C-10) |
| AC-11 | Sí | Sí, si se dice cómo se desactiva WebGL | WebGL1 frente a WebGL2 | R-03 | Contradice [ADR-001:19](../adr/ADR-001-stack-y-renderer.md) (B-3, C-11) |

Alcance sin AC: dirección de arte y referencias fijadas (`R-03:16-17`), kit ampliado salvo manifiesto y paleta (`:19`), oclusión de muros y los dos niveles de calidad (`:22`), vídeo y animación procedural (`:23-25`), partículas y niebla (`:26`), cono de lámpara (`:21`), suavizado de cámara (`:20`) y contador de FPS (`:31`).

## Hallazgos

### Bloqueantes para G0

1. **B-1. El alcance ya no es una receipt.**
   - **Qué dice la spec:** la enmienda añade nueve puntos de alcance (`R-03:16-17`, `:19`, `:22-27`), y la propia spec lo admite: «esta receipt deja de ser pequeña» (`R-03:76`).
   - **Qué piden el harness y AGENTS:** receipts «pequeñas, independientes y verificables» ([harness.md:7](../harness.md)), «spec de máximo una página» ([harness.md:375](../harness.md)) y una receipt por sesión y por rama ([AGENTS.md:21](../../AGENTS.md)).
   - **Vídeo y animación procedural:** son una idea nueva. Según la regla de alcance, sólo entra si sustituye algo equivalente o va después del vertical slice ([harness.md:123](../harness.md)).
   - **Corte propuesto.** Los IDs son orientativos; los nuevos los deciden Mario y William, y se dan de alta en STATUS y en el harness §11.

     | Receipt | Contenido (líneas actuales) | AC | Depende de |
     |---|---|---|---|
     | **R-03 núcleo** — lectura visual y luz en la sala de prueba | `:15`, `:18` (+ señal de salida, B-7), `:20-22`, `:28-31`; contrato `:40-46` sin `atmosphere.json` | AC-01…AC-07, AC-09, AC-11 | R-01 en `main`, R-02 para AC-02, enmienda de ADR-001 (sólo WebGL) |
     | **Herramientas de assets y evidencia** (p. ej. R-03b) | `:27` y la parte de `:25` que no es vídeo: proceso a rejilla y paleta, verificador en CI, gancho y script de captura | AC-08 + nuevos: el verificador falla con un asset fuera de paleta; la captura registra la cadena del renderer y aborta si es software ([render-notas:118](../design/research/render-notas-tecnicas.md)) | ADR-002; `scripts/` y `package.json` son de Mario ([PLAN.md:22-24](../PLAN.md)) |
     | **Dirección de arte y atmósfera por piso** (p. ej. R-03c) | `:16-17`, `:19`, `:26`; `atmosphere.json` (`:45`) | AC-10 + AC-07 y AC-08 aplicados al kit ampliado | R-03 núcleo (render) y herramientas |
     | **Referencia de movimiento y animación procedural** (spike, después de H2 o sustituyendo algo equivalente) | `:23-25` y la parte de vídeo de `:25` | Nuevo: criterio medible para elegir marioneta o frames (hoy «no alcanza la lectura», `:24`, no se puede medir) | ADR (descodificador de vídeo, servicio de generación) |

   - **Se pide** sustituir `R-03:76` por: «G0 de la enmienda rechazada (2026-12-05); el alcance se reparte según [g0-R-03-enmienda.md](../qa/g0-R-03-enmienda.md) B-1». Después, sacar las líneas indicadas a sus specs nuevas, cada una con responsable, revisor y rama propios.

2. **B-2. La base de la enmienda no está aprobada en `main`.**
   - La enmienda se apoya en [PLAN §1](../PLAN.md) (excepción de R-03), §2 y §5.1 (`R-03:4`, `:12`).
   - PLAN v2 es la PR #1, todavía abierta (`gh pr view 1`: `OPEN`). `main` sigue en `3606c2e`, y allí el responsable de R-03 es otro (`git show 3606c2e:docs/specs/R-03-lectura-visual-luz.md`, línea 4).
   - Sin esa PR no está claro quién es el responsable ni quién puede escribir en `src/` (criterio G0).
   - **Se pide:** Mario y William aprueban y mezclan la PR #1 antes de que entre código en `feat/R-03-camara-luz`. William añade en «Dependencias»: «PLAN v2 (PR #1) en `main`».

3. **B-3. Hay dependencias nuevas sin ADR que las cubra.**
   - **(a) Sólo WebGL.** «PixiJS forzado a WebGL, sólo GLSL» (`R-03:22`) y AC-11 contradicen «WebGL, con fallback que PixiJS ofrezca» ([ADR-001:19](../adr/ADR-001-stack-y-renderer.md)). Las notas técnicas ya lo señalan ([render-notas:8](../design/research/render-notas-tecnicas.md)). Hace falta enmendar ADR-001 o escribir un ADR nuevo.
   - **(b) Herramientas de desarrollo.** `R-03:27` cita un ADR-002 que todavía no existe (`docs/adr/` sólo tiene ADR-001). La lista candidata es `playwright`, `sharp` y `@types/node` ([render-notas:156](../design/research/render-notas-tecnicas.md)).
   - **(c) Vídeo.** Extraer frames, medir el ciclo y comparar lado a lado (`R-03:23`, `:25`) exige descodificar vídeo. `sharp` no lo hace, y ningún candidato lo cubre. Pregunta: ¿qué herramienta? ¿Binario del sistema o paquete?
   - **(d) Generación de imágenes y vídeo.** Es un servicio externo de pago ([rondas/FAL.md:3-5](rondas/FAL.md): tope de 75 USD y un modelo de imagen a vídeo). Ningún ADR recoge el proveedor, el uso de claves fuera del repo, ni que no entra ningún SDK en `package.json`.
   - **Se pide** añadir en «Dependencias y riesgos»: «No entra ningún paquete, binario ni servicio (captura, proceso de imágenes, vídeo, generación) hasta que ADR-002 esté aceptado y lo liste. "Sólo WebGL" y AC-11 esperan a la enmienda de ADR-001. Los cambios de `package.json` los hace Mario». Los ADR son tarea de Mario (D-D, [PLAN.md:91](../PLAN.md)). G0 sólo exige que la dependencia quede declarada.

4. **B-4. AC-06 es contradictorio y no acota lo caro.**
   - **Contradicción:** `R-03:54` conserva «propuesto: ≥ 50 FPS sostenidos» y, en la misma línea, adopta ≥ 55.
   - **«Sostenido» sin definir:** es la pregunta P-03 ([dispositivos.md:50](dispositivos.md), `:90`).
   - **Nivel de calidad:** «en al menos uno de los dos niveles» no dice cuál es el nivel por defecto ni cómo se elige (¿automático? ¿manual en `Settings.quality`?). Tampoco exige que el nivel que cumple el umbral cumpla también AC-01, AC-03, AC-04 y AC-05.
   - **Escena:** «todas las luces» coincide con [dispositivos.md:58](dispositivos.md) (ambiente, halo, cono y emergencia), pero deja fuera partículas, niebla, gradación y grano. Eso es lo más caro de la enmienda.
   - **Orden:** `R-03:22` hace del *lightmap* con oclusión el camino principal, mientras `R-03:72` sigue diciendo «probar primero un gradiente precalculado».
   - **Retirada:** no se dice qué pasa si ni el nivel bajo llega al umbral.
   - **Se pide este AC-06:** «Given la escena de rendimiento (todas las luces de [dispositivos §3] más el preajuste de atmósfera más caro, ¿cuál? —pregunta—), When corre en el Primario según [dispositivos §3], Then FPS medio ≥ 55 y ninguna caída por debajo de 55 más de 1 s (P-03) en el nivel de calidad por defecto, y ese nivel cumple AC-01, AC-03, AC-04 y AC-05».
   - **Y en «Dependencias y riesgos»,** en lugar de `:72`: «Se construye y se mide primero el nivel bajo (gradiente) en el Primario; el *lightmap* con oclusión entra después y sólo como nivel alto. Si el nivel bajo no llega a ≥ 55, se detiene la receipt y se abre un ADR ([ADR-001:28](../adr/ADR-001-stack-y-renderer.md)); el umbral no se baja. Los presupuestos de partículas van en `content/balance/` (valores: pregunta)». Las cifras de 300 y 100 partículas de [render-notas:51](../design/research/render-notas-tecnicas.md) son estimaciones, no valores.

5. **B-5. El contrato da por fijadas decisiones que siguen abiertas.**
   - **`tileSize: 32`** (`R-03:44`): VS-16 sigue abierta ([visual-style.md:332](../design/visual-style.md)), y [rondas/ESTADO.md:20](rondas/ESTADO.md) pide confirmarla antes de producir el kit.
   - **`internalWidth: 640`:** es un ancho fijo. Choca con el ancho variable 640–800 y con las claves que propone VS-01 (`logicalHeight`, `minLogicalWidth`, `maxLogicalWidth`, [visual-style.md:317](../design/visual-style.md)), y con el contrato de R-01 (`designWidth`, `designHeight`, [R-01:30](../specs/R-01-base-publicable.md)).
   - **Dueños:** ni `display.json` ni `atmosphere.json` tienen dueño en [PLAN §2](../PLAN.md) (líneas 28-29).
   - **Se pide** cambiar `R-03:44` por: «`content/balance/display.json` (contrato de R-01): resolución lógica y tile según `visual-style.md` §1–§2. Propuesta: tile 32 y alto 360, pendiente de VS-16 y VS-01; las claves las fija R-01. Dueño: ¿?». En `:45`, indicar el dueño de `atmosphere.json` (pregunta).

6. **B-6. La dependencia de R-01 y R-02 es ambigua.**
   - `R-03:71` exige «R-01 cerrada», y `:74` permite arrancar con un puente.
   - R-01 no existe en `origin` ([rondas/ESTADO.md:15](rondas/ESTADO.md)) y su G0 fue rechazada ([g0-R-01-R-02.md](g0-R-01-R-02.md)).
   - AC-02 necesita mover a Daniel, y la spec no dice si el puente implementa movimiento. Si lo implementa, duplica alcance de R-02.
   - **Se pide** cambiar `:74` por: «El scaffold puente sólo sirve para las rondas y no implementa alcance de R-02: Daniel se mueve con comandos del gancho de captura. Los AC de render (AC-02…AC-06, AC-09, AC-11) se verifican para G2/G3 sobre `feat/R-03-camara-luz` rebasada en R-01, y en R-02 para AC-02, ya en `main`».

7. **B-7. El objetivo y AC-01 omiten la salida.**
   - [AGENTS.md:36](../../AGENTS.md): la oscuridad nunca oculta «a Daniel, colisiones próximas, el interactuable seleccionado ni la salida».
   - `R-03:8` y AC-01 (`:49`) no nombran la salida, y el kit (`:18`) no trae ninguna, aunque visual-style ya la define: señal `G2` emisiva con pictograma ([visual-style.md:192](../design/visual-style.md)).
   - **Se pide** añadir «y la salida» a `:8` y a AC-01, y «una señal de salida» a `:18`. Si William prefiere dejarlo para otra receipt, debe escribirlo en «Fuera de alcance» con el motivo.

8. **B-8. El estado de la spec y la independencia de G3.**
   - **Estado:** `R-03:3` marca toda la spec «en curso» con el G0 de la enmienda pendiente. Así, el agente constructor puede implementar lo marcado «(enm.)» ([AGENTS.md:10](../../AGENTS.md)). Se pide: «en curso (alcance sin "(enm.)"); lo marcado "(enm.)" queda en propuesta hasta su G0».
   - **Independencia de G3:** Mario «revisa y adopta» (`R-03:4`) y puede rebasar o reemplazar el borrador ([PLAN.md:92](../PLAN.md), D-E). Al hacerlo pasaría a ser también implementador de lo que luego cierra en G3 ([AGENTS.md:25](../../AGENTS.md)). Se pide añadir en `:5`: «Si Mario modifica el borrador al adoptarlo, el G3 de esas partes lo cierra William o una sesión QA que no escribió ese código».

### A resolver antes del AC afectado

9. **C-1. AC-01.**
   - El Primario no está registrado (P-04). Mientras siga así, ningún AC de «móvil objetivo» pasa G2/G3 ([dispositivos.md:22](dispositivos.md), `:26`).
   - **Se pide:**
     - definir «la sala más oscura» como un escenario de datos con nombre (p. ej. `worst-case-dark`, [render-notas:112](../design/research/render-notas-tecnicas.md));
     - añadir «…con y sin `Reducir parpadeo`, durante un episodio de parpadeo y en los dos niveles de calidad»;
     - citar como evidencia los pares de [visual-style §7.4](../design/visual-style.md) (≥ 3:1 después de aplicar la luz), además de la prueba perceptiva.

10. **C-2. AC-02.**
    - VS-03 (sala más pequeña que la vista) tiene que decidirse «antes de R-03» ([visual-style.md:319](../design/visual-style.md)).
    - Con un ancho de 800 la cámara ve más sala (VS-01).
    - **Se pide** como evidencia: un test unitario de la función pura de cámara, con casos en las cuatro esquinas, a 640 y a 800 de ancho, y con una sala menor que la vista; y capturas de las cuatro esquinas.

11. **C-3. AC-03.**
    - **Método:** «se mide» no dice cómo. Se pide la evidencia:
      - un test de Vitest sobre la envolvente pura del parpadeo ([render-notas:45](../design/research/render-notas-tecnicas.md));
      - la salida del análisis de luminancia de 20 s.
    - **Definición de destello:** hay que citarla de WCAG 2.3.1. [render-notas:194](../design/research/render-notas-tecnicas.md) la da «citada de memoria».
    - **GDD:** [gdd.md:84](../design/gdd.md) dice «nunca coincide con un input crítico o una transición». R-03 no tiene ninguna de las dos. Se pide declararlo fuera de alcance, con la receipt que lo verificará (R-04 y R-06), o testearlo con una bandera de bloqueo.
    - **Animaciones continuas:** fuego, estática, baliza, lluvia y grano entran ahora en alcance. Antes de aplicar AC-03 a las salas de muestra hay que decidir VS-11 ([visual-style.md:327](../design/visual-style.md)).

12. **C-4. AC-04.**
    - «Sin cambios bruscos» no se puede medir. Se pide: «…Then el análisis registra 0 destellos y la luminancia no varía más de X por segundo». X va a `light.json` y es una pregunta para William.
    - Se pide añadir un AC para «Ajustes que persisten tras recargar» (`R-03:64`, que sólo es caso límite), que cubra `reduceFlicker`, `highContrastInteractables` y `quality`.
    - `:29` sitúa el ajuste «en pausa», pero R-02 sólo detiene el núcleo y no tiene menú. ¿Dónde aparece el ajuste en R-03?
    - Las etiquetas de los ajustes son texto visible: van en `content/text/` y pasan por `anti-slop-game`.

13. **C-5. AC-05.** Se pide el método: «En una captura en escala de grises, un revisor que no la construyó señala el interactuable en todas las capturas de la serie», y que se compruebe también en el nivel bajo.

14. **C-6. AC-07.**
    - El valor de `license` para assets generados está sin decidir. No bloquea R-03 ([harness.md:157](../harness.md)), pero el campo necesita un literal permitido (pregunta).
    - `source` debe registrar el generador y la entrada de `LOCK.md`.
    - El esquema del manifiesto es D-C (Mario): sin él, AC-07 no se puede verificar.

15. **C-7. AC-08.**
    - Depende de VS-16 (la medida de celdas sale de visual-style), de `assets/palette.json` sin reconciliar ([visual-style.md:154](../design/visual-style.md), `:310`) y del verificador (ADR-002).
    - **Se pide** como evidencia: el comando, su salida en CI y un caso negativo (un asset con un píxel fuera de paleta hace fallar el verificador).

16. **C-8. AC-09.**
    - El caso normal en el móvil es la escala fraccionaria ([render-notas:10](../design/research/render-notas-tecnicas.md), [visual-style.md:15](../design/visual-style.md)), y AC-09 sólo cubre la entera. VS-17 pide validar en el móvil que la escala fraccionaria no tiembla.
    - **Se pide:**
      - un AC o caso límite para la escala fraccionaria en el Primario, con la cámara en movimiento (¿métrica M11? Pregunta);
      - decidir si «cada píxel» significa el 100 % o el ≥ 99 % de M2 ([rondas/RUBRICA.md:126](rondas/RUBRICA.md));
      - indicar si el análisis es manual (PNG ×4) o automático (herramienta de ADR-002).

17. **C-9. Hay código del núcleo fuera de la excepción.**
    - La excepción de [PLAN.md:23](../PLAN.md) cubre `src/Render/`, `src/Client/`, `scripts/assets/` y `scripts/capture/`.
    - Las notas técnicas ponen `flicker.ts`, `visibility.ts`, `camera.ts`, `legibility.ts` y `particlesSim.ts` en `src/Game/`, y sus tests en `tests/unit/` ([render-notas:174-176](../design/research/render-notas-tecnicas.md)). Es lo correcto según el harness §7, pero nadie ha autorizado que William escriba ahí.
    - **Decisión de Mario:** ampliar la excepción (sólo como borrador) o escribir él esos módulos. La spec debe listar las carpetas que toca.

18. **C-10. AC-10.** Pasa a la receipt de dirección de arte.
    - **Se pide:**
      - quién es el revisor: la persona de G3, no un agente crítico;
      - el método: emparejar a ciegas cinco capturas en escala de grises con los cinco pisos, con 5/5 aciertos (umbral: pregunta).
    - El piso 2 no tiene referencia visual ([visual-style.md:163](../design/visual-style.md)).

19. **C-11. AC-11.**
    - Depende de la enmienda de ADR-001 (B-3a).
    - El arranque exige WebGL2 ([render-notas:19](../design/research/render-notas-tecnicas.md)), mientras que el AC dice «sin WebGL». ¿Qué pasa en un navegador con sólo WebGL1?
    - **Se pide:**
      - el procedimiento para desactivar WebGL (p. ej. un ajuste de Chrome), escrito en `tests/manual/`;
      - que el texto del aviso vaya en `content/text/` y pase por `anti-slop-game`.

### Notas

20. **N-1. «Todo el render en WebGL» (`R-03:22`) prejuzga VS-15** (interfaz en WebGL o en HTML, antes de R-04, [visual-style.md:331](../design/visual-style.md)). Se recomienda decir «el mundo» o citar VS-15.
21. **N-2. [gdd.md:181](../design/gdd.md) pide «Reducir parpadeo y vibración visual».** Falta decir si `reduceFlicker` también congela el grano, la viñeta, el temblor y el titileo de partículas. Las notas técnicas sólo lo dicen del grano ([render-notas:41](../design/research/render-notas-tecnicas.md)).
22. **N-3. La rúbrica evalúa IA.** V6 y V7 puntúan comportamiento («se detiene al ver a Daniel», «reacciona a luz/sonido», [rondas/RUBRICA.md:76-77](rondas/RUBRICA.md)), que `R-03:35` deja fuera. Se pide alinearla (archivo de William).
23. **N-4. Evidencia sin comandos.** `R-03:67-68` no nombra los comandos de test. La plantilla pide «Test (comando)» ([specs/_plantilla.md:27](../specs/_plantilla.md)).
24. **N-5. Silueta de Ana** (`R-03:19`). Según AGENTS, Ana «es ambigua hasta el piso 4». Las salas de muestra no deben presentarla legible; se recomienda anotarlo en la receipt de dirección de arte.
25. **N-6. Dueño de `player.json`.** [visual-style.md:62](../design/visual-style.md) y `:328` dicen que es de William; [PLAN.md:28](../PLAN.md) dice que es de Mario. Fuera de la spec, pero hay que alinearlo.

## Decisiones que necesita tomar Mario

- Aprobar y mezclar la PR #1 (PLAN v2), junto con William (B-2).
- Aceptar el corte de B-1: IDs, responsable de la receipt de herramientas (sus carpetas) y en qué momento va el spike de animación.
- ADR-002: qué entra (`playwright`, `sharp`, `@types/node`, ¿descodificador de vídeo?, ¿servicio de generación?). Enmienda de ADR-001: sólo WebGL, ¿WebGL2 obligatorio? (B-3, C-11).
- P-03 («sostenido») y P-04 (modelos); escena de rendimiento y nivel de calidad por defecto (B-4).
- VS-16 y VS-01, con William; claves y dueño de `display.json` y `atmosphere.json` (B-5).
- Ampliar o no la excepción a `src/Game/` y `tests/unit/` (C-9).
- Cómo se garantiza que G3 sea independiente si adopta y modifica el borrador (B-8).
