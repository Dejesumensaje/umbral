# Umbral — Harness de arranque

> **Estado:** v0.3 (adaptado del borrador v0.2 *Donde Mueren las Luces*)
> **Plataforma inicial:** navegador, móvil en horizontal primero; teclado en escritorio
> **Tecnología acordada:** Fable 5.2 (pendiente de confirmar en [ADR-001](adr/ADR-001-stack-y-renderer.md)); publicación continua en Netlify; código y trazabilidad en GitHub
> **Modo de trabajo:** Spec-Driven Development (SDD) con *receipts* pequeñas, independientes y verificables

## 0. Fuentes de verdad y precedencia

| Tema | Documento canónico |
|---|---|
| Reglas de juego, controles, sistemas, casos de uso, métricas | [design/gdd.md](design/gdd.md) |
| Historia, personajes, criaturas, finales, reglas narrativas | [design/narrative.md](design/narrative.md) |
| Proceso, roles, arquitectura, receipts, gates, backlog | este documento |
| Texto y UI dentro del juego | skill [`anti-slop-game`](../.agents/skills/anti-slop-game/SKILL.md) |
| Estado de cada receipt | [STATUS.md](STATUS.md) |

Si dos documentos se contradicen, gana el de la tabla para ese tema y se abre un cambio pequeño para alinear el otro. No se resuelven contradicciones en el código.

### Cambios respecto a v0.2

- **Título fijado: *Umbral*** (mismo nombre que el edificio). Se elimina la lista de nombres candidatos.
- Controles alineados con el GDD: `F` lámpara, `Q` defensa/empuje (v0.2 tenía `F`/clic para defensa).
- MVP con **dos finales** (Revelar / Callar) según la historia; v0.2 decía «un final».
- Duración 25–35 min (GDD); v0.2 decía 20–35.
- La historia detallada vive en `design/narrative.md`; aquí sólo queda el resumen por piso.

## 1. Cómo usar este harness

Antes de construir una función, se redacta una spec corta; después se implementa sólo lo especificado y se adjunta un **receipt** que permite comprobar el resultado sin interpretar intenciones.

El objetivo no es producir todo el juego de una vez, sino alcanzar, una a una, pruebas jugables pequeñas: moverse en una habitación, recoger una palabra, encender una lámpara, cruzar un obstáculo, sobrevivir a una criatura y conectar cinco pisos. Cada receipt cerrada deja una versión que se puede ejecutar, revisar y revertir.

### Prompt de inicio para el equipo/agentes

```text
Construye «Umbral», un survival horror 2D de píxel visto desde arriba/¾. El jugador
explora Umbral, un edificio de cinco pisos conectado por escaleras. Cada piso es una
escena distinta, oscura y opresiva, con distribución, decoración, peligro y ritmo propios.

La exploración combina: (1) desplazamiento sencillo, (2) interacción contextual,
(3) objetos de supervivencia y de progreso —llave, lámpara, tabla, extintor—,
(4) criaturas que se evitan o se empujan, nunca se matan, y (5) palabras-pista que se
ordenan para resolver el misterio del edificio. La luz es un recurso de lectura y
tensión: zonas oscuras, parpadeos y siluetas, nunca una excusa para volver ilegible la acción.

Trabaja con Spec-Driven Development. No inicies una función sin una spec aprobable; no
des por terminada una función sin un receipt pequeño y reproducible. Mantén el juego
jugable en cada integración.

Optimiza primero para móvil horizontal con controles táctiles, y ofrece teclado en
escritorio. Versiona en GitHub y publica previews/producción en Netlify. Usa datos,
bocetos Markdown/ASCII y sprites temporales versionados hasta que el arte se cierre.

Roles: Visual define la lectura, los assets y los mapas; Desarrollo implementa sistemas,
datos e integración; Control/QA define pruebas, verifica receipts y protege rendimiento,
accesibilidad y regresiones. Cada receipt tiene un único responsable y una revisión de
otra persona o agente.
```

## 2. Visión y pilares

### Identidad fijada

- **Título:** *Umbral*
- **Edificio:** Umbral, complejo de apartamentos de cinco plantas
- **Protagonista:** Daniel Reyes
- **Hermana desaparecida:** Ana Reyes
- **Frase del MVP:** «NO VUELVAS A CERRAR LA PUERTA»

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
| 4 objetos: llave, lámpara, tabla, extintor | Decenas de consumibles o combinaciones complejas |
| Vigía y Sombra, esquivar y una defensa de 2 usos por punto seguro | IA de escuadrón, jefes complejos o arsenal |
| Palabras-pista y tablero de misterio | Diálogos ramificados extensos/voz |
| Táctil horizontal + teclado | Multijugador, guardado en nube, mandos (gamepad) en v1 |
| Una ruta crítica, dos finales y reinicio en punto seguro | Varias campañas, New Game+ o logros |

**Regla de alcance:** una idea nueva entra sólo si reemplaza algo de alcance equivalente o aparece como receipt posterior al vertical slice.

> Nota: la skill `anti-slop-game` incluye guía de gamepad. Mientras el gamepad esté fuera de alcance, se aplica sólo la parte de teclado/tacto; los prompts igualmente se enlazan a IDs de acción, no a teclas.

## 4. Supuestos y decisiones pendientes

| Supuesto inicial | Confirmar antes de | Decisión que falta |
|---|---|---|
| «Fable 5.2» es el compilador F#→JavaScript | R-01 | Confirmar stack. Si es Fable (F#), requiere .NET SDK en las máquinas y en CI. Registrar en ADR-001 |
| Renderer 2D web mantenible (WebGL vía librería o Canvas 2D) | R-01 | Biblioteca/renderer concreto tras un spike breve (ADR-001) |
| Resolución base 1280×720, adaptable a móviles horizontales | R-01 | Mínimos de viewport y estrategia de escalado/letterbox |
| Cámara cenital/¾ con seguimiento suave por sala | R-03 | Vista exacta y tamaño lógico de tiles |
| Sesión de 25–35 min con puntos seguros | R-06 | Si `Continuar` (CU-01) usa guardado local en el MVP |
| Defensa = empuje con herramienta improvisada, 2 usos por punto seguro | R-05 | Objeto concreto y feedback |
| Audio original mínimo o con licencia clara | R-05 | Fuente/licencias de SFX y música |
| Palabras se ordenan en un tablero, no se teclean | R-08 | Idioma(s) del MVP (español primero) |

**Preguntas para después del arranque:** grado de violencia/clasificación, idiomas, licencias de referencias visuales, analítica/cookies y dominio de Netlify. No bloquean R-01 a R-03.

## 5. Pisos (resumen)

Detalle jugable en [design/gdd.md §5](design/gdd.md#5-escenarios-y-progresión) y narrativo en [design/narrative.md](design/narrative.md#estructura-por-actos-y-pisos).

| Piso | Atmósfera y distribución | Objeto | Palabra / verdad | Amenaza |
|---|---|---|---|---|
| 1. Lobby y administración | Luz de emergencia; sala central, recepción, cuarto técnico | Llave de mantenimiento | **NO** · una radio emite una fecha imposible | Vigía en recepción |
| 2. Apartamentos familiares | Pasillo longitudinal, puertas entreabiertas, TV estática | Lámpara | **VUELVAS** · nota de Irene a Ana | Sombra |
| 3. Lavandería y servicio | Máquinas, vapor, suelo anegado, hueco y atajo | Tabla | **A** · la puerta de servicio se cerró desde dentro | Vigía en corredor estrecho |
| 4. Planta quemada | Habitaciones ennegrecidas, rutas calientes | Extintor | **CERRAR** · recuerdo de Sergio y Ana | Fuego + Sombra |
| 5. Azotea y antenas | Espacio abierto, viento, antena, salida | — | **LA PUERTA** · Ana revela la verdad | Presencia de Ana (no enemiga) |

Cada piso introduce una lectura visual propia, una interacción principal y una pieza narrativa. No se repite geometría ni se usa un enemigo sin enseñar una nueva decisión.

### Mejoras de juego recomendadas (no bloquean MVP)

- **Mapa diegético incompleto:** cada piso revela sólo las habitaciones visitadas; una marca muestra el último punto seguro.
- **Luz con coste cualitativo, no una barra más:** la lámpara revela rutas/interactuables y atrae a la Sombra; se apaga en cualquier momento.
- **Tensión por geometría:** puertas, líneas de visión, pasillos estrechos y rutas alternas antes que multiplicar enemigos.

## 6. Controles

Tabla canónica en [design/gdd.md §3](design/gdd.md#3-acciones-y-controles). Reglas de implementación:

- Teclado y tacto emiten los mismos **comandos de dominio** (`Move`, `Interact`, `ToggleLamp`, `Push`, `OpenLog`, `Pause`).
- Los prompts se enlazan a IDs de acción (`action.interact`), nunca a teclas en duro.
- Los botones táctiles no tapan el centro de la escena; áreas táctiles grandes; icono + verbo.
- Scroll y zoom gestual se bloquean sólo sobre el canvas.

## 7. Arquitectura técnica propuesta

### Principios

- **Datos antes que lógica específica:** pisos, salas, spawns, bloqueos, palabras e interacciones se describen en datos versionados.
- **Estado explícito y serializable:** el estado de la partida está separado de la vista/renderizado.
- **Núcleo puro:** reglas de inventario, colisiones, misiones, IA simple y transiciones se prueban sin DOM ni canvas.
- **Adaptadores del borde:** entrada, audio, almacenamiento, renderer y Netlify no deciden reglas de juego.
- **No imponer WebGL ni «sin librerías»:** el renderer se elige tras un spike breve de rendimiento y productividad (ADR-001).

### Módulos

```text
Input (touch/keyboard) → Commands → Game update (núcleo puro) → GameState
                                      ↓                     ↑
                               Event log / save        Level data
                                      ↓
Renderer 2D ← Presentation model ← World/lighting/animation
Audio/UI   ← Game events
```

**Entidades mínimas:** `Player`, `Room`, `Door/Stairs`, `Interactable`, `Item`, `WordClue`, `Enemy`, `LightSource`, `Obstacle`, `SafePoint`, `GameState`, `GameEvent`.

### Riesgos y mitigación

| Riesgo | Señal temprana | Mitigación/receipt |
|---|---|---|
| Toolchain retrasa el juego | No hay build reproducible el primer día | R-01 fija comandos, versiones y preview Netlify |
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
│   ├── specs/                        # una spec por receipt (+ _plantilla.md)
│   ├── receipts/                     # evidencia por receipt cerrada (+ _plantilla.md)
│   ├── adr/                          # decisiones técnicas (ADR-001...)
│   ├── design/
│   │   ├── gdd.md
│   │   ├── narrative.md
│   │   ├── floors/                   # mapa ASCII, intención y rutas por piso
│   │   └── visual-style.md           # paleta, escala, contraste y animación
│   └── qa/                           # matrices, regresiones y reportes
├── src/                              # se crea en R-01 según ADR-001
│   ├── Game/                         # dominio y actualización pura (Domain, Systems, Levels)
│   ├── Client/                       # arranque web, UI, entrada y adaptación móvil
│   ├── Render/                       # renderer, cámara, luz, sprites, animación
│   └── Infrastructure/               # audio, storage
├── content/                          # levels/, items/, words/, balance/
├── assets/                           # source/, sprites/, tiles/, audio/, manifest.json
├── tests/                            # unit/, integration/, manual/
├── scripts/                          # validar datos, empaquetar, capturar evidencia
├── public/
├── netlify.toml
├── .agents/skills/                   # skills compartidas (anti-slop-game…)
├── .claude/agents/                   # subagentes por rol (visual, desarrollo, qa)
└── .github/                          # CI y plantilla de PR
```

`docs/receipts/` no contiene notas vagas: cada carpeta enlaza su spec, PR/commit, evidencia y resultado QA. `assets/source/` nunca se publica automáticamente si contiene material que no debe distribuirse.

## 9. Roles, contratos y colaboración

Tres roles funcionales, aunque trabajen dos personas. Una persona puede alternar sombreros, pero no autoaprueba su propio receipt de riesgo medio/alto. Cada rol tiene un subagente en `.claude/agents/`.

| Rol | Propiedad | Entrega | No decide sin consultar |
|---|---|---|---|
| **Visual** | Lenguaje visual, mapas, sprites, UI, paletas, luz percibida | `visual-style.md`, layouts de sala, manifiesto de assets, estados UI, criterios de legibilidad | Reglas de dominio, formato de datos compartidos, rendimiento |
| **Desarrollo** | Build, arquitectura, sistemas, datos, integración, despliegue | Código, tests, validadores, ADR, preview Netlify | Intención visual/narrativa o criterios QA acordados |
| **Control / QA** | Escenarios de prueba, gates, regresiones, accesibilidad, rendimiento, triage | Plan de prueba, receipt aprobado/rechazado, defectos con pasos | «Arreglar» una spec ambigua con supuestos ocultos |

### Contratos de trabajo

1. Cada integración parte de una spec con **comportamiento, datos afectados, criterio y fuera de alcance**.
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

| Gate | Requisito para pasar |
|---|---|
| G0 — Spec lista | Alcance pequeño, criterios observables, responsable y dependencias claros |
| G1 — Integrable | Build limpio, tipos/lint/tests requeridos y datos validados |
| G2 — Jugable | El flujo AC funciona en preview en al menos un entorno objetivo |
| G3 — Revisado | QA independiente completa el receipt y adjunta evidencia |
| G4 — Seguro para `main` | Sin regresión crítica; documentación/manifest actualizados si correspondía |

Un receipt no se cierra por una conversación. Se cierra con los G0–G4 que le apliquen y evidencia enlazada.

## 11. Backlog por receipts

### Etapa 1 — Prototipo jugable (un piso y el núcleo completo)

| ID | Receipt | Resultado verificable | Roles |
|---|---|---|---|
| R-01 | Base publicable | Build reproducible, CI y preview Netlify; canvas 1280×720 adaptado al viewport horizontal | Desarrollo, QA |
| R-02 | Movimiento, colisión y controles | Daniel se mueve en una sala con teclado y stick táctil; sin scroll accidental ni atravesar muros (CU-02) | Desarrollo, QA |
| R-03 | Lectura visual y luz | Kit temporal, cámara por sala, luz/parpadeo legibles en móvil; `Reducir parpadeo` | Visual, Desarrollo, QA |
| R-04 | Interacción y progreso | Llave, lámpara y un bloqueo con UI contextual e inventario de 4 espacios (CU-03, CU-04) | Desarrollo, Visual, QA |
| R-05 | Amenaza y palabra-pista | Vigía evitable, empuje, reinicio en punto seguro y palabra en bitácora (CU-03, CU-06) | Desarrollo, Visual, QA |

### Etapa 2 — Juego completo y salida (cinco pisos y final publicable)

| ID | Receipt | Resultado verificable | Roles |
|---|---|---|---|
| R-06 | Conexión de pisos y contenido 1–2 | Lobby y apartamentos conectados; Sombra + lámpara (CU-05, CU-07) | Visual, Desarrollo |
| R-07 | Contenido 3–4 | Servicio y planta quemada con tabla/extintor, sin soft-lock | Visual, Desarrollo, QA |
| R-08 | Piso 5 y resolución | Azotea, tablero de palabras, dos epílogos (CU-08, CU-09) | Todo el equipo |
| R-09 | Pase de lanzamiento | Recorrido completo, rendimiento, contraste, controles, licencias y smoke test Netlify | Todo el equipo |

## 12. Plan de validación

| Área | Pruebas clave |
|---|---|
| Movimiento | Diagonales, esquinas, foco perdido, dos teclas, arrastre táctil y bloqueo de scroll |
| Interacción | Fuera de rango, objeto ya consumido, inventario lleno/no aplicable, reset de sala |
| Progreso | Puerta sin llave, uso correcto/incorrecto, retorno entre pisos, sin soft-lock |
| Enemigos | Detección, contacto, reinicio en punto seguro, sin derrota encadenada al reaparecer |
| Luz | Oscuro pero legible, parpadeo ≤ 2 s y desactivable, sin riesgo fotosensible innecesario |
| UI | 16:9 y móviles anchos; texto no truncado; controles no cubren el objetivo |
| Rendimiento | Carga inicial, cambio de piso y escena con luces/enemigo en dispositivos objetivo |
| Publicación | URL directa de Netlify, refresh/redirect, assets cargan, versión visible |

### Definición de terminado por receipt

- Criterios de aceptación comprobados en el preview correspondiente.
- Sin defectos bloqueantes ni rutas que dejen al jugador atrapado.
- Evidencia adjunta al receipt; tests actualizados cuando la regla es automatizable.
- Documentación de nivel, contrato o asset actualizada si hubo cambio.
- Revisión cruzada: otra persona/agente confirma el resultado.

## 13. Cadencia y registro

- **Inicio de receipt:** spec de máximo una página, checklist QA y responsable.
- **Durante:** commits pequeños con `R-XX`; actualizar la spec si cambia el alcance, no ocultarlo en código.
- **Cierre diario:** integrar sólo receipts con G1; dejar blockers en seguimiento.
- **Cierre semanal:** recorrer el juego desde cero, priorizar los tres defectos que rompan tensión/claridad y archivar una nota en `docs/qa/`.
- **Estado global:** [STATUS.md](STATUS.md) enumera R-XX, estado, owner, PR/preview y próximo riesgo; es índice, no sustituto de receipts.

## 14. Próxima acción

R-01, R-02 y R-03 ya tienen spec en `docs/specs/` (estado: propuesta). Para arrancar en paralelo:

1. **Desarrollo:** cerrar ADR-001 (stack + renderer), luego scaffold, build reproducible, CI, preview Netlify y viewport 1280×720 (R-01).
2. **Visual:** `design/visual-style.md`, áreas seguras de interfaz y layout ASCII del lobby en `design/floors/piso-1-lobby.md` (insumo de R-03/R-04).
3. **QA:** definir dispositivo móvil objetivo y matriz de entrada móvil/escritorio en `docs/qa/` (insumo de R-02/R-03).

Al cerrar R-03, jugar cinco minutos en un móvil real. Si el tacto o la legibilidad no funcionan allí, se ajustan antes de producir los cinco pisos.
