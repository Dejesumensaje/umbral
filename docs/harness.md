# Umbral — Harness de arranque

> **Estado:** v0.6.1 (decisiones de R-04 R4-D1…R4-D4; propagación del GDD v1.1: deducción, pareidolia y deriva surreal; modo ligero de la v0.5 para R-02…R-08)
> **Plataforma inicial:** navegador, móvil en horizontal primero; teclado en escritorio
> **Agente de construcción:** Claude Fable 5.2 (modelo de IA que escribe el código; *no* es el lenguaje ni el compilador)
> **Stack técnico:** TypeScript (modo estricto) + Vite + PixiJS como renderer 2D; Vitest para pruebas; publicación continua en Netlify; código y trazabilidad en GitHub ([ADR-001](adr/ADR-001-stack-y-renderer.md))
> **Modo de trabajo:** Spec-Driven Development (SDD) con *receipts* pequeñas, independientes y verificables. Durante R-02…R-08 rige el **modo ligero** (§10): la PR es el receipt

## 0. Fuentes de verdad y precedencia

| Tema | Documento canónico |
|---|---|
| Reglas de juego, controles, objetos, amenazas, casos de uso, métricas | [design/gdd.md](design/gdd.md) |
| Historia, personajes, criaturas, finales, reglas narrativas | [design/narrative.md](design/narrative.md) |
| Proceso, roles, arquitectura, receipts, gates, backlog | este documento |
| Decisiones técnicas | [adr/](adr/) |
| Texto y UI dentro del juego | skill [`anti-slop-game`](../.agents/skills/anti-slop-game/SKILL.md) |
| Estado de cada receipt | [STATUS.md](STATUS.md) |

**El GDD manda sobre el juego; el harness manda sobre el proceso.** Si se contradicen sobre el juego, gana el GDD. El agente señala la contradicción en el PR; no la resuelve en silencio ni en el código.

### Historial de cambios

**v0.6.1 — decisiones de R-04 (2026-12-15)**
- Se cierran cuatro decisiones pendientes de R-04 (§4), registradas como **R4-D1…R4-D4** en la cabecera del [GDD](design/gdd.md): la bitácora pausa el mundo, la defensa no ocupa inventario, las reglas del componente de deducción y la lámpara como requisito de la escalera del piso 1.

**v0.6 — propagación del GDD v1.1 (2026-12-08)**
- El GDD y la narrativa v1.1 (deducción por banco de palabras, pareidolia y deriva de lo real a lo surreal) se aplican, con las decisiones de propagación **V11-D1…V11-D6** registradas en la cabecera del [GDD](design/gdd.md).
- **V11-D1:** el Vigía del piso 1 es un encuentro real en recepción; en el piso 1 sólo hay sombras falsas, que nunca causan derrota; la Sombra real aparece desde el piso 2.
- **V11-D2:** CU-03 pasa a «Deducir una palabra»; CU-05, CU-07 y CU-08, el bucle (§6) y la premisa (§2) usan el modelo de deducción.
- **V11-D3:** la lámpara pasa al piso 1 (R-04); el objeto del piso 2 queda pendiente de diseño (§5).
- **V11-D4:** un único componente de deducción para los pisos 1–4 y el tablero final. Es un aumento de alcance aceptado y explícito (§3); se reparte en el backlog (§11) y no se escribe contenido de deducción de otros pisos hasta que la del piso 1 funcione de principio a fin en la preview.
- **V11-D5:** regla de legibilidad de la Sombra frente a las falsas a 3 tiles o menos, con criterio en el plan de validación (§12).
- **V11-D6:** en la prosa del GDD y de la narrativa, las acciones se nombran por su verbo, no por su tecla.
- **V11-D7:** en el piso 1 la lámpara no afecta al Vigía; desde el piso 3, encendida lo atrae (R-07).
- **V11-D8:** el piso 5 tiene su micro-deducción, que entrega `LA PUERTA`: las cinco palabras se deducen (R-08).
- **V11-D9:** cada deducción declara su umbral de «Cerca» en los datos: 1 hueco en los pisos, 2 en el tablero final (un intercambio). Mismo componente (R-04).
- **V11-D10:** la Sombra real nunca está quieta del todo a 3 tiles o menos y tiene ojos como señal extra (R-06).
- **V11-D11:** la prueba de V11-D5 se reparte: R-05 prueba las sombras falsas y la ruta de escape; R-06, la distinción entre la Sombra real y las falsas.
- Las decisiones de propagación se llaman `V11-D…` para no confundirlas con la serie `D-01…` de las revisiones G0.

**v0.5**
- **Jugable primero, pulido después:** se suspenden las rondas de pulido visual fino y el panel de críticos múltiples hasta completar el vertical slice jugable del Piso 1 (movimiento, interacción, llave, bloqueo, palabra `NO`, Vigía y escalera). Pisos 2–5 se prueban con placeholders antes de producir arte definitivo.
- **Gates ligeros durante R-02…R-08:** se comprimen en 2 pasos (checklist de 5–10 líneas antes de codear; CI verde + prueba humana de 2–5 min del otro para fusionar). **La PR es el receipt:** su descripción lleva el checklist y la prueba humana, y al fusionarse la receipt queda cerrada en STATUS. El receipt formal completo y las auditorías duras (contraste, FPS, licencias) se reservan para **R-09 (pase de lanzamiento)**.
- **Transición:** R-01 se cierra en modo completo (su receipt ya está escrito); R-02 y R-03, en modo ligero (§10).
- **Ramas cortas y merge rápido:** máximo 1 rama de código o contenido (`feat/`, `visual/`) activa por persona, vida ≤ 1 día, sin acumular PRs en borrador de decenas de commits. Las ramas `docs/` no cuentan.
- **Contexto mínimo para agentes:** cada sesión lee `AGENTS.md`, el checklist de la tarea, los archivos que toca y la sección del GDD que cite; no se obliga a releer toda la documentación en cada turno.

**v0.4**
- Título fijado: ***Umbral*** (mismo nombre que el edificio). *Donde Mueren las Luces* y los demás títulos explorados quedan archivados en `design/narrative.md` y no se usan en código, UI ni assets.
- MVP con **dos finales** (Revelar / Callar), según GDD CU-09 y la historia.
- La historia detallada vive sólo en `design/narrative.md`; aquí queda el resumen por piso.

**v0.3**
1. «Fable 5.2» se redefine como el **agente** que construye; el lenguaje pasa a ser TypeScript y el renderer queda fijado (ADR-001).
2. Jerarquía de documentos: el GDD manda sobre el juego; el harness, sobre el proceso.
3. Controles, duración, defensa, tablero de palabras y guardado local alineados con el GDD v1.0.
4. Se retira la tabla de nombres alternativos.
5. Reglas de revisión para el agente de IA (no se autoaprueba); ruta de plantilla de receipt corregida.

## 1. Cómo usar este harness

Antes de construir una función se fija su alcance por escrito; después se implementa sólo eso y se deja un **receipt** que permite comprobar el resultado sin interpretar intenciones. En modo ligero (R-02…R-08) el alcance es un checklist de 5–10 líneas y el receipt es la propia PR; en modo completo, una spec con G0 y `docs/receipts/R-XX/receipt.md` (§10).

El objetivo no es producir todo el juego de una vez, sino alcanzar, una a una, pruebas jugables pequeñas: moverse en una habitación, deducir una palabra, encender una lámpara, cruzar un obstáculo, sobrevivir a una criatura y conectar cinco pisos. Cada receipt cerrada deja una versión que se puede ejecutar, revisar y revertir.

### Prompt de inicio para el equipo/agentes

```text
Construye «Umbral», un survival horror 2D de píxel visto desde arriba/¾. El jugador
explora Umbral, un edificio de cinco pisos conectado por escaleras. Cada piso es una
escena distinta, oscura y opresiva, con distribución, decoración, peligro y ritmo propios.

La exploración combina: (1) desplazamiento sencillo, (2) interacción contextual,
(3) objetos de supervivencia y de progreso —llave, lámpara, tabla, extintor—,
(4) criaturas que se evitan o se empujan, nunca se matan, y (5) palabras que se cosechan
al inspeccionar, se usan para deducir qué ocurrió en cada piso y se ordenan al final para
resolver el misterio del edificio. La luz es un recurso de lectura y
tensión: zonas oscuras, parpadeos y siluetas, nunca una excusa para volver ilegible la acción.

Trabaja con Spec-Driven Development. No inicies una función sin un alcance escrito (checklist
o spec); no des por terminada una función sin evidencia reproducible en su PR. Mantén el
juego jugable en cada integración.

Optimiza primero para móvil horizontal con controles táctiles, y ofrece teclado en
escritorio. Implementa en TypeScript estricto con Vite y PixiJS; la lógica de juego vive
en un núcleo TypeScript puro, sin dependencias de PixiJS ni del DOM. Versiona en GitHub y
publica previews/producción en Netlify. Usa datos, bocetos Markdown/ASCII y sprites
temporales versionados hasta que el arte se cierre.

El GDD (docs/design/gdd.md) define el juego y prevalece sobre este prompt en reglas,
controles y contenido. Si encuentras una contradicción o un dato que falta, detente y
pregúntalo en el PR; no inventes el valor.

Roles: Visual define la lectura, los assets y los mapas; Desarrollo implementa sistemas,
datos e integración; Control/QA define pruebas, verifica receipts y protege rendimiento,
accesibilidad y regresiones. Cada receipt tiene un único responsable y una revisión de
otra persona o de otra sesión de agente que no haya escrito ese código.
```

### Reglas para el agente constructor (Claude Fable 5.2)

- Trabaja **una tarea pequeña por rama** (vida ≤ 1 día). Una receipt grande (R-04, R-05…) se reparte en varias tareas y PR; la receipt se cierra con la PR que completa su resultado verificable (§11).
- **Contexto mínimo:** lee siempre `AGENTS.md` (reglas no negociables), el checklist de la tarea, los 2–3 archivos que va a tocar y la sección del GDD que el checklist cite; el resto del GDD y los ADR sólo si hay duda de diseño o contrato.
- No amplía alcance: lo que no esté en el checklist se anota para la siguiente PR.
- No se autoaprueba: la otra persona prueba el cambio en navegador/preview y aprueba el merge.
- No añade dependencias fuera de las del ADR-001 sin un ADR nuevo.
- Todo valor numérico de juego (velocidades, rangos, cargas, tiempos) va en `content/balance/`, nunca dentro del código.
- Si falta un dato o hay contradicción, se detiene y lo pregunta en la PR; no inventa el valor.

## 2. Visión y pilares

### Identidad fijada

- **Título:** *Umbral*
- **Edificio:** Umbral, complejo de apartamentos de cinco plantas
- **Protagonista:** Daniel Reyes
- **Hermana desaparecida:** Ana Reyes
- **Frase del MVP:** «NO VUELVAS A CERRAR LA PUERTA»

### Premisa jugable

Daniel recorre un edificio que parece recordar a quienes vivieron allí. Para salir, debe reconstruir una frase a partir de **palabras-pista**: en cada piso inspecciona lo cotidiano, cosecha palabras y con ellas deduce qué ocurrió; la deducción correcta entrega la palabra-pista del piso (GDD §4.6). Cada palabra añade significado narrativo y, cuando corresponde, abre una interacción concreta. El inventario no es acumulación: cada objeto responde a un problema espacial o de supervivencia visible.

### Pilares innegociables

1. **Explorar para entender.** Cada espacio revela ruta, pista, amenaza o recurso; no hay relleno puramente decorativo.
2. **Supervivencia con decisiones pequeñas.** Evitar, gastar, iluminar o arriesgar debe ser más interesante que disparar sin límite.
3. **El edificio cuenta la historia.** Los cinco pisos se distinguen por función, sonido, paleta, distribución y regla de juego, no sólo por color.
4. **Tensión legible en píxel.** Oscuridad y parpadeo aumentan incertidumbre, pero interactuables, personaje, peligro inmediato y salida conservan contraste suficiente.
5. **Una partida terminable.** El MVP contiene un misterio completo y una ruta crítica de principio a fin; no depende de contenido procedural.

### Referencia visual

Píxel de contorno oscuro, figuras compactas, materialidad industrial/urbana y paletas apagadas con acentos cálidos. Se usan como guía de **lectura** —silueta fuerte, equipos reconocibles, sombras marcadas—, no como assets para copiar. Daniel es claramente civil/superviviente, no un soldado genérico: chaqueta gastada, mochila pequeña, lámpara reconocible.

## 3. Límites del MVP

| Incluido en MVP | Fuera de alcance inicial |
|---|---|
| Un edificio de 5 pisos conectados | Mundo abierto, generación procedural o múltiples edificios |
| Movimiento 8 direcciones y colisión | Saltos, plataformas o árbol de habilidades |
| Interacción contextual, inventario de 4 espacios | Crafteo libre, economía y peso de inventario |
| 4 objetos: llave, lámpara, tabla, extintor (el objeto del piso 2 está pendiente de diseño, §5) | Decenas de consumibles o combinaciones complejas |
| Vigía y Sombra, sombras falsas sin derrota, esquivar y una defensa de 2 usos por punto seguro | IA de escuadrón, jefes complejos o arsenal |
| Banco de palabras, una micro-deducción por piso (1–5) y tablero final, con **un único componente** de deducción (GDD §4.6). Aumento de alcance aceptado en la v1.1 | Diálogos ramificados extensos/voz; componentes de puzle distintos por piso; texto tecleado |
| Táctil horizontal + teclado; guardado local mínimo | Multijugador, guardado en nube, mandos (gamepad) en v1 |
| Una ruta crítica, dos finales y reinicio en punto seguro | Varias campañas, New Game+ o logros |

**Regla de alcance:** una idea nueva entra sólo si reemplaza algo de alcance equivalente o aparece como receipt posterior al vertical slice.

> La skill `anti-slop-game` incluye guía de gamepad. Mientras el gamepad esté fuera de alcance, se aplica sólo la parte de teclado/tacto; los prompts igualmente se enlazan a IDs de acción, no a teclas.

## 4. Decisiones

### Cerradas

| Tema | Decisión | Fuente |
|---|---|---|
| Título | *Umbral* | Decisión del equipo (v0.4) |
| Stack | TypeScript estricto + Vite + PixiJS + Vitest; Netlify; GitHub. Versiones exactas fijadas en ADR-001 durante R-01 | Harness v0.3, ADR-001 |
| Duración | Una sesión de 25–35 min | GDD §1 |
| Defensa | Empuje/interrupción con `Q` o botón secundario; 2 usos por punto seguro; no mata | GDD §3, §4.3 |
| Lámpara | Se obtiene en el piso 1, sobre una mesa baja propia; interruptor libre. En el piso 1 no tiene coste; desde el piso 2 desenmascara sombras falsas y da forma a las Sombras reales si se abusa de ella. Desde el piso 3, encendida atrae al Vigía; en el piso 1 no le afecta | GDD §3, §4.3, §4.4, §4.5 (V11-D3, V11-D7) |
| Palabras | Se cosechan al inspeccionar y se deducen: una micro-deducción por piso (1–5; la del piso 5 entrega `LA PUERTA`) y un tablero final con el mismo componente; umbral de «Cerca» por deducción en los datos (tocar ficha → tocar hueco; arrastrar opcional; nada se teclea); frase `NO VUELVAS A CERRAR LA PUERTA` | GDD §4.6, CU-03, CU-08 (V11-D2, V11-D4) |
| Vigía del piso 1 | Encuentro real en recepción, con la patrulla de `floors/piso-1-lobby.md` §7; primer encuentro de evasión | GDD §4.5, CU-06 (V11-D1) |
| Pareidolia y Sombra | Piso 1: sólo sombras falsas, sin derrota. Desde el piso 2, Sombra real; a 3 tiles o menos se distingue siempre de una falsa por silueta y movimiento: nunca está quieta del todo y tiene ojos como señal extra | GDD §4.4, §4.5 (V11-D1, V11-D5, V11-D10) |
| Finales | Dos: `Transmitir` (Revelar) y `Destruir registro` (Callar) | GDD CU-09, historia |
| Bitácora | Abrirla pausa el mundo, como la pausa real | GDD §3 (R4-D1) |
| Inventario y defensa | Cuatro espacios. La defensa no ocupa ninguno; la llave, la tabla y el extintor se gastan al usarse, así que nunca hay más de cuatro objetos | GDD §4.3 (R4-D2) |
| Componente de deducción | Valida solo al llenar el último hueco; tras un fallo las fichas siguen puestas; tocar una ficha colocada la devuelve al banco; cada palabra, en un solo hueco; el banco incluye palabras que no encajan | GDD §4.6, CU-03 (R4-D3) |
| Escalera del piso 1 | Exige la deducción fijada (`NO`) y la lámpara | GDD CU-07 (R4-D4; P1-19) |
| Guardado | Local mínimo (`localStorage`): último punto seguro, palabras y objetos, para `Continuar` (CU-01). Sin nube | GDD CU-01 |
| Idioma | Español para el MVP; los textos van en `content/` para traducir después | Harness v0.3 |

### Pendientes

No bloquean el armazón; se confirman antes de la receipt indicada.

| Supuesto inicial | Confirmar antes de | Decisión que falta |
|---|---|---|
| Resolución base 1280×720 (16:9), adaptable a móviles horizontales | R-01 | Mínimos de viewport y estrategia de escalado/crop seguro |
| Cámara cenital/¾ con seguimiento suave por sala | R-02 | Tamaño lógico de tile (necesario para colisiones) y vista exacta |
| Parpadeo ≤ 1–2 s y nunca más de 3 destellos por segundo | R-03 | Validar con `Reducir parpadeo` |
| Audio original mínimo o con licencia clara | R-05 | Fuente/licencias de SFX y música |
| La Sombra no reacciona a la luz del fuego del piso 4 | R-07 | Decidir si el fuego la atrae |
| — | R-04 | Contenido de la deducción del piso 1 y pistas que cosechan sus palabras (`floors/piso-1-lobby.md` P1-20, P1-21) |
| — | R-06 | Objeto del piso 2 (la lámpara pasó al piso 1) |

**Preguntas para después del arranque:** grado de violencia, licencias de referencias visuales, analítica/cookies y dominio de Netlify. No bloquean R-01 a R-03.

## 5. Pisos (resumen)

Detalle jugable en [design/gdd.md §5](design/gdd.md#5-escenarios-progresión-y-deriva-hacia-lo-surreal) y narrativo en [design/narrative.md](design/narrative.md#estructura-por-actos-y-pisos).

| Piso | Atmósfera y distribución | Objeto | Palabra / verdad | Amenaza |
|---|---|---|---|---|
| 1. Lobby y administración | Cotidiano, casi real. Luz de emergencia; sala central, recepción, cuarto técnico | Lámpara y llave de mantenimiento | **NO** (deducida) · una radio emite una fecha imposible | Vigía en recepción (encuentro real) · sombras falsas sin derrota |
| 2. Apartamentos familiares | Inquietante, pareidolia. Pasillo longitudinal, puertas entreabiertas, TV estática | **Pendiente de diseño** | **VUELVAS** (deducida) · mensaje de Irene a Ana | Sombra + sombras falsas |
| 3. Lavandería y servicio | Deformación espacial. Máquinas, vapor, suelo anegado, hueco y atajo | Tabla | **A** (deducida) · la puerta de servicio se cerró desde dentro | Vigía en corredor estrecho; la lámpara lo atrae |
| 4. Planta quemada | Surrealismo franco. Habitaciones ennegrecidas invadidas por un bosque carbonizado, rutas calientes | Extintor | **CERRAR** (deducida) · recuerdo de Sergio y Ana | Fuego + Sombra |
| 5. Azotea y antenas | Onírico. Espacio abierto imposible, viento, antena, salida | — | **LA PUERTA** (deducida) · Ana revela la verdad | Presencia de Ana (no enemiga) |

Cada piso introduce una lectura visual propia, una interacción principal y una pieza narrativa. No se repite geometría ni se usa un enemigo sin enseñar una nueva decisión.

### Mejoras de juego recomendadas (no bloquean MVP)

- **Mapa diegético incompleto:** cada piso revela sólo las habitaciones visitadas; una marca muestra el último punto seguro.
- ~~**Luz con coste cualitativo, no una barra más**~~: incorporada al GDD v1.1 (§4.4, pareidolia y coste de la lámpara desde el piso 2).
- **Palabras con doble función:** dos o tres actúan como «clave semántica» para una interacción concreta (p. ej. `NO` en un panel de evacuación). Sólo casos escritos, no parser libre.
- **Tensión por geometría:** puertas, líneas de visión, pasillos estrechos y rutas alternas antes que multiplicar enemigos.

## 6. Experiencia de juego y controles

### Bucle por sala

1. Entrar y leer luz, rutas y amenaza.
2. Elegir explorar, usar un objeto o evitar.
3. Inspeccionar y cosechar palabras, conseguir un recurso o abrir una nueva conexión.
4. Actualizar banco de palabras, deducción o inventario y hacer que el mundo reaccione de forma pequeña (luz, sonido, puerta, patrulla).
5. Alcanzar escalera, punto seguro o nueva sala.

### Controles

Tabla canónica en [design/gdd.md §3](design/gdd.md#3-acciones-y-controles):

| Acción | Móvil horizontal | Escritorio |
|---|---|---|
| Mover | Stick virtual izquierdo | WASD / flechas |
| Interactuar / recoger / usar objeto | Botón `Interactuar` a la derecha | E / Espacio |
| Encender/apagar lámpara | Botón contextual (con lámpara obtenida) | F |
| Defensa/empuje | Botón secundario | Q |
| Bitácora | Icono superior | Tab / I |
| Pausa | Icono superior | Esc |

- Teclado y tacto emiten los mismos **comandos de dominio** (`Move`, `Interact`, `ToggleLamp`, `Push`, `OpenLog`, `Pause`).
- Los prompts se enlazan a IDs de acción (`action.interact`), nunca a teclas en duro.
- Los botones táctiles no tapan el centro de la escena; áreas táctiles grandes; icono + verbo.
- Scroll y zoom gestual se bloquean sólo sobre el canvas.

## 7. Arquitectura técnica

### Principios

- **Datos antes que lógica específica:** pisos, salas, spawns, bloqueos, palabras, textos e interacciones se describen en datos versionados en `content/`.
- **Estado explícito y serializable:** el estado de la partida está separado de la vista; facilita pruebas y el guardado local.
- **Núcleo TypeScript puro:** reglas de inventario, colisiones, misiones, IA simple y transiciones se prueban con Vitest sin DOM, canvas ni PixiJS.
- **Adaptadores del borde:** entrada, audio, almacenamiento, renderer y Netlify no deciden reglas de juego.
- **Renderer fijado:** PixiJS sólo dibuja el modelo de presentación. Si el spike de R-01 muestra problemas de rendimiento en móvil, se cambia mediante ADR sin tocar el núcleo.

### Módulos

```text
Input (touch/keyboard) → Commands → Game update (TS puro)   → GameState
                                      ↓                     ↑
                               Event log / save        Level data (content/)
                                      ↓
Renderer PixiJS ← Presentation model ← World/lighting/animation
Audio/UI        ← Game events
```

**Entidades mínimas:** `Player`, `Room`, `Door/Stairs`, `Interactable`, `Item`, `WordClue` (palabra cosechada), `Deduction` (frase con huecos; sirve también para el tablero final), `Enemy`, `LightSource`, `Obstacle`, `SafePoint`, `GameState`, `GameEvent`.

### Riesgos y mitigación

| Riesgo | Señal temprana | Mitigación/receipt |
|---|---|---|
| El agente constructor deriva o amplía alcance | PRs grandes, dependencias nuevas o valores inventados | Una tarea por sesión, reglas del agente (§1), revisión independiente y ADR para dependencias |
| Toolchain retrasa el juego | No hay build reproducible el primer día | R-01 fija comandos, versiones (ADR-001) y preview Netlify |
| Iluminación oscura degrada FPS o legibilidad | Caídas en móvil medio o QA no encuentra objetivos | R-03 prueba máscara/gradiente simple y umbrales de contraste |
| Cinco pisos diluyen el contenido | Salas o bloqueos intercambiables | Vertical slice de 2 pisos primero; el resto desde una plantilla de diferencia |
| Tacto impreciso | Movimientos involuntarios, botones cubren escena | R-02/R-03 prueban en móvil real y fijan zonas muertas/tamaños |
| Trabajo paralelo rompe integración | Ramas largas, conflictos en archivos centrales | Contratos de datos, ownership de carpetas, receipts cortas |
| Arte temporal se queda como definitivo | Inconsistencia de escala/paleta | `visual-style.md` y `assets/manifest.json` desde R-03 |
| Combate crece en alcance | Ajustes interminables de daño/IA | Una defensa + dos enemigos; el empuje es apoyo, no pilar |

## 8. Estructura del repositorio

```text
/
├── AGENTS.md / CLAUDE.md             # instrucciones para agentes
├── README.md                         # cómo ejecutar, probar y desplegar
├── CONTRIBUTING.md                   # ramas, PR y receipts
├── docs/
│   ├── harness.md                    # este documento
│   ├── STATUS.md                     # índice de receipts
│   ├── specs/                        # specs en modo completo y las ya escritas (+ _plantilla.md)
│   ├── receipts/                     # evidencia por receipt en modo completo (+ _plantilla.md)
│   ├── adr/                          # decisiones técnicas (ADR-001...)
│   ├── design/
│   │   ├── gdd.md                    # GDD v1.0: fuente de verdad del juego
│   │   ├── narrative.md              # historia: fuente de verdad narrativa
│   │   ├── game-loop.md
│   │   ├── floors/                   # mapa ASCII, intención y rutas por piso
│   │   └── visual-style.md           # paleta, escala, contraste y animación
│   └── qa/                           # matrices, regresiones y reportes
├── src/
│   ├── Game/                         # TS puro: dominio y actualización, sin PixiJS ni DOM
│   │   ├── Domain/
│   │   ├── Systems/                  # movimiento, interacción, IA, inventario
│   │   └── Levels/
│   ├── Client/                       # arranque web, UI, entrada y adaptación móvil
│   ├── Render/                       # PixiJS: cámara, luz, sprites, animación
│   └── Infrastructure/               # audio, storage (localStorage)
├── content/
│   ├── levels/                       # JSON de salas, conexiones y spawns
│   ├── items/
│   ├── words/
│   ├── text/                         # textos del juego (es)
│   └── balance/                      # todo valor numérico de juego
├── assets/                           # source/, sprites/, tiles/, audio/, manifest.json
├── tests/
│   ├── unit/                         # reglas puras (Vitest)
│   ├── integration/                  # carga de nivel y rutas críticas
│   └── manual/                       # guiones reproducibles en móvil/escritorio
├── scripts/                          # validar datos, empaquetar, capturar evidencia
├── public/
├── netlify.toml
├── .agents/skills/                   # skills compartidas (anti-slop-game…)
├── .claude/agents/                   # subagentes por rol (visual, desarrollo, qa) y de gestión (project-manager)
└── .github/                          # workflows/ci.yml y plantilla de PR
```

`docs/receipts/` no contiene notas vagas: cada carpeta enlaza su spec, PR/commit, evidencia y resultado QA. `assets/source/` nunca se publica automáticamente si contiene material que no debe distribuirse.

## 9. Roles, contratos y colaboración

Tres roles funcionales, aunque trabajen dos personas. Una persona puede alternar sombreros, pero no autoaprueba su propio receipt de riesgo medio/alto. Cada rol tiene un subagente en `.claude/agents/`. Además, el subagente `project-manager` coordina sin producir: deriva el estado del repo y de GitHub, propone la siguiente tarea de cada persona y señala bloqueos y contradicciones; no aprueba gates ni edita archivos de los roles.

| Rol | Propiedad | Entrega | No decide sin consultar |
|---|---|---|---|
| **Visual** | Lenguaje visual, mapas, sprites, UI, paletas, luz percibida | `visual-style.md`, layouts de sala, manifiesto de assets, estados UI, criterios de legibilidad | Reglas de dominio, formato de datos compartidos, rendimiento |
| **Desarrollo** | Build TypeScript/Vite, arquitectura, sistemas, datos, integración, despliegue | Código, tests, validadores, ADR, preview Netlify | Intención visual/narrativa o criterios QA acordados |
| **Control / QA** | Escenarios de prueba, gates, regresiones, accesibilidad, rendimiento, triage | Plan de prueba, receipt aprobado/rechazado, defectos con pasos | «Arreglar» una spec ambigua con supuestos ocultos |

### Contratos de trabajo

1. Cada integración parte de un checklist o una spec con **comportamiento, datos afectados, criterio y fuera de alcance**.
2. Visual publica primero una propuesta de datos/layout; Desarrollo no deduce medidas o conexiones desde una imagen.
3. Desarrollo expone contratos estables: esquema de nivel, IDs de items/eventos y puntos de extensión; cambios incompatibles requieren ADR o migración pequeña.
4. QA convierte cada criterio en pasos reproducibles y puede rechazar un receipt por evidencia insuficiente, aunque «parezca funcionar».
5. Todo asset lleva fuente y licencia en `assets/manifest.json`; si es temporal, `placeholder: true`.

Ramas, PR y commits: ver [CONTRIBUTING.md](../CONTRIBUTING.md).

## 10. Artefactos SDD

- Spec: [specs/_plantilla.md](specs/_plantilla.md) → `docs/specs/R-XX-slug.md`
- Receipt: [receipts/_plantilla.md](receipts/_plantilla.md) → `docs/receipts/R-XX/receipt.md`
- ADR: `docs/adr/ADR-XXX-slug.md` (contexto, opciones, decisión, consecuencias)

### Gates de aceptación

Durante el desarrollo del MVP (**R-02…R-08**) se aplica el **modo ligero** para mantener iteración rápida. Los gates completos (G0–G4 con receipt formal y auditorías duras) se aplican a **R-01** (ya en curso con su receipt) y al **pase de lanzamiento (R-09)**.

#### Modo ligero (R-02…R-08)

| Paso | Requisito para pasar |
|---|---|
| 1 — Alcance breve | Checklist de 5–10 líneas en la descripción de la PR (plantilla en `.github/pull_request_template.md`): qué entra, qué queda fuera, qué sección del GDD o CU cubre y cómo se prueba. No requiere spec ni G0 previos |
| 2 — Integrable y probado | CI verde (`typecheck`, `test`, `build`), sin regresiones obvias y **2–5 min de prueba humana** de la otra persona en la preview. Quien prueba deja en la PR una línea: quién, dispositivo y navegador, y qué vio |

**La PR es el receipt.** Con los dos pasos cumplidos y la PR fusionada, el responsable marca la receipt como «cerrada» en [STATUS.md](STATUS.md) y enlaza la PR. No se crea `docs/receipts/R-XX/receipt.md` en modo ligero. Si una receipt necesita varias PR, se cierra con la que completa su resultado verificable de §11; las anteriores la dejan «en curso».

Lo que el modo ligero **no** relaja: las reglas no negociables de `AGENTS.md`, el texto visible revisado con `anti-slop-game`, los assets en el manifiesto y la regla de dependencias: un cambio que requiera ADR (dependencia nueva o contrato de datos incompatible) necesita el ADR aceptado por ambos antes de fusionar.

El subagente `qa` es opcional en modo ligero (el revisor puede usarlo para la prueba) y obligatorio en modo completo.

**Transición de las receipts en curso (2026-12-08):**
- **R-01** se cierra en modo completo: su receipt ya está escrito y falta el G3 de William.
- **R-02** pasa a modo ligero. Su spec, ya en curso, sirve de alcance; cada PR lleva el checklist de los AC que cubre.
- **R-03** se cierra en modo ligero, con el alcance acotado al lobby si se aprueba DL-107 (PR #10). Las condiciones B-1…B-8 del [G0 de la enmienda](qa/g0-R-03-enmienda.md) dejan de bloquear el cierre; se mantienen como regla B-1 (vídeo y animación procedural fuera de alcance) y B-3 (nada de ADR-002/ADR-003 entra sin estar aceptado). El resto pasa a seguimiento.

#### Modo completo (R-01 y R-09)

| Gate | Requisito para pasar |
|---|---|
| G0 — Spec lista | Alcance pequeño, criterios observables, responsable y dependencias claros |
| G1 — Integrable | Build limpio, tipos (`tsc --noEmit`)/lint/tests requeridos y datos validados |
| G2 — Jugable | El flujo AC funciona en preview en al menos un entorno objetivo |
| G3 — Revisado | QA independiente (persona u otra sesión de agente) completa el receipt y adjunta evidencia |
| G4 — Seguro para `main` | Sin regresión crítica; documentación/manifest actualizados si correspondía |

En modo completo, un receipt no se cierra por una conversación: se cierra con los G0–G4 que le apliquen y evidencia enlazada.

En cualquier modo, un cambio nunca se fusiona a `main` sin CI verde y revisión de la otra persona, pero tampoco se bloquea días por burocracia documental durante el prototipado.

## 11. Backlog por receipts

### Etapa 1 — Prototipo jugable (un piso y el núcleo completo)

| ID | Receipt | Resultado verificable | Roles |
|---|---|---|---|
| R-01 | Base publicable | Vite + TypeScript + PixiJS, versiones en ADR-001, CI y preview Netlify; canvas 1280×720 adaptado al viewport horizontal | Desarrollo, QA |
| R-02 | Movimiento, colisión y controles | Daniel se mueve en una sala con teclado y stick táctil; sin scroll accidental ni atravesar muros (CU-02) | Desarrollo, QA |
| R-03 | Lectura visual y luz | Kit temporal, cámara por sala, luz/parpadeo legibles en móvil; `Reducir parpadeo` | Visual, Desarrollo, QA |
| R-04 | Interacción, progreso y deducción | Llave, lámpara (piso 1) y un bloqueo con UI contextual e inventario de 4 espacios; inspección que cosecha palabras; **componente único de deducción** (tocar ficha → tocar hueco, «Cerca») con su contrato de datos y **una deducción completa del piso 1** que entrega `NO` (CU-03, CU-04) | Desarrollo, Visual, QA |
| R-05 | Amenaza y pareidolia | Vigía evitable en la recepción del piso 1, empuje, reinicio en punto seguro y sombras falsas que nunca causan derrota (CU-06). AC de legibilidad: ver nota bajo la tabla | Desarrollo, Visual, QA |

### Etapa 2 — Juego completo y salida (cinco pisos y final publicable)

| ID | Receipt | Resultado verificable | Roles |
|---|---|---|---|
| R-06 | Conexión de pisos y contenido 1–2 | Lobby y apartamentos conectados; Sombra real, pareidolia y coste de la lámpara; contenido de deducción del piso 2 (`VUELVAS`); objeto del piso 2 si se diseña; guardado local (banco, deducciones y objetos) y `Continuar` (CU-01, CU-05, CU-07) | Visual, Desarrollo |
| R-07 | Contenido 3–4 | Servicio y planta quemada con tabla/extintor, Vigía atraído por la lámpara encendida (V11-D7) y el contenido de deducción de los pisos 3 y 4 (`A`, `CERRAR`), sin soft-lock | Visual, Desarrollo, QA |
| R-08 | Piso 5 y resolución | Azotea; deducción del piso 5 que entrega `LA PUERTA` (V11-D8); tablero final con el **mismo componente de deducción** de R-04 y umbral de «Cerca» 2 (V11-D9); dos epílogos (CU-08, CU-09) | Todo el equipo |
| R-09 | Pase de lanzamiento | Recorrido completo, rendimiento, contraste, controles, licencias y smoke test Netlify | Todo el equipo |

**Reglas del backlog tras la v1.1 (V11-D4, V11-D5):**
- La deducción se construye **una vez**, en R-04. R-06, R-07 y R-08 sólo añaden datos y textos; un componente distinto por piso no entra (regla de alcance, §3).
- **Jugable primero:** no se escribe contenido de deducción de los pisos 2–5 hasta que la deducción del piso 1 funcione de principio a fin en la preview.
- **AC de amenaza de R-05 (V11-D5, V11-D11):** las sombras falsas son estáticas o se deshacen y nunca causan derrota, y la ruta de escape se lee antes del encuentro con el Vigía, también con `Reducir parpadeo` y contraste reforzado. La distinción entre la Sombra real y las falsas a 3 tiles o menos se prueba cuando existe la Sombra real, en R-06, incluido que nunca está quieta del todo (V11-D10); el criterio está en §12.

## 12. Plan de validación

| Área | Pruebas clave |
|---|---|
| Movimiento | Diagonales, esquinas, foco perdido, dos teclas, arrastre táctil y bloqueo de scroll |
| Interacción | Fuera de rango, objeto ya consumido, inventario lleno/no aplicable, reset de sala |
| Progreso | Puerta sin llave, uso correcto/incorrecto, retorno entre pisos, sin soft-lock, `Continuar` tras recargar |
| Enemigos | Detección, contacto, reinicio en punto seguro, sin derrota encadenada al reaparecer |
| Sombra y pareidolia (V11-D5) | Con la Sombra real y una sombra falsa a 3 tiles o menos de Daniel, quien prueba las distingue por al menos dos señales que no son brillo ni color (silueta o forma, y movimiento; la Sombra real nunca está quieta del todo, también a oscuras), sin contar los ojos; se repite con `Reducir parpadeo` y con contraste reforzado activados. Atravesar o tocar una sombra falsa nunca reinicia. Antes de cada encuentro hay una ruta de escape legible |
| Deducción | Tocar ficha → tocar hueco en móvil y escritorio, sin teclear; 0 huecos mal fija la frase y entrega la palabra-pista; hasta el umbral de la deducción (1 hueco en los pisos; 2 en el tablero final, un intercambio) muestra «Cerca» como texto sin señalar cuáles; por encima, sin pista; la frase fijada sobrevive a reabrir la bitácora, cambiar de piso y recargar |
| Luz | Oscuro pero legible, parpadeo ≤ 2 s y ≤ 3 destellos/s, desactivable |
| UI | 16:9 y móviles anchos; texto no truncado; controles no cubren el objetivo |
| Rendimiento | Carga inicial, cambio de piso y escena con luces/enemigo en dispositivos objetivo |
| Publicación | URL directa de Netlify, refresh/redirect, assets cargan, versión visible |

### Definición de terminado por receipt

- Criterios del checklist (modo ligero) o AC de la spec (modo completo) comprobados en la preview correspondiente.
- Sin defectos bloqueantes ni rutas que dejen al jugador atrapado.
- Evidencia en la PR (modo ligero) o adjunta al receipt (modo completo); tests actualizados cuando la regla es automatizable.
- Documentación de nivel, contrato o asset actualizada si hubo cambio.
- Revisión cruzada: la otra persona prueba la preview (modo ligero) u otra persona o sesión de agente completa el receipt (modo completo).

## 13. Cadencia y registro

- **Inicio de tarea:** checklist de 5–10 líneas y responsable (modo ligero); spec de máximo una página con G0 (modo completo).
- **Durante:** commits pequeños con `R-XX`; si cambia el alcance, se actualiza el checklist de la PR (o la spec), no se oculta en código.
- **Cierre diario:** integrar sólo lo que tiene CI verde y prueba humana; dejar blockers en seguimiento. 10 min de desbloqueos y 15 min probando el último preview.
- **Cierre semanal:** recorrer el juego desde cero, priorizar los tres defectos que rompan tensión/claridad y archivar una nota en `docs/qa/`.
- **Estado global:** [STATUS.md](STATUS.md) enumera R-XX, estado, owner, PR/preview y próximo riesgo. En modo ligero enlaza la PR que cierra cada receipt; en modo completo, el receipt.

## 14. Próxima acción

1. **Cerrar R-01** en modo completo: G3 de William sobre el receipt existente.
2. **Cerrar R-03 sin ronda 4**, en modo ligero (§10): fusionar el kit (PR #5) y el render (PR #9), en ese orden, con el alcance acotado al lobby si se aprueba DL-107 (PR #10).
3. **Completar el vertical slice jugable del Piso 1 (R-02 → R-04 → R-05):** movimiento + colisiones, recoger la lámpara y la llave, abrir el cuarto técnico, evitar al Vigía, cosechar palabras y deducir `NO`, y llegar a la escalera. La pantalla de inicio y `Continuar` (CU-01) siguen en R-06.
4. **Probar 5 minutos en navegador y móvil real** al tener el Piso 1 jugable completo (H2 de PLAN); ajustar sensaciones ahí y sólo entonces pasar a los pisos 2–5 con placeholders antes de pulir arte.
