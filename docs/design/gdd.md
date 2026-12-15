# GDD — Umbral

> Documento de diseño de juego v1.1 · Navegador · Fable 5.2 · Móvil horizontal primero
> **v1.1 (2026-12-08):** añade mecánica de interacción y deducción por banco de palabras (estilo *The Case of the Golden Idol* ligero), Piso 1 centrado en exploración, pareidolia y coste de luz ↔ sombras en la lámpara (Piso 2), y gradiente espacial de realidad hacia lo surreal (pisos 1→5).
> **Decisiones de propagación de la v1.1 (2026-12-08; serie `V11-D`, distinta de la serie `D-01…` de las revisiones G0):** V11-D1 el Vigía del piso 1 es un encuentro real en recepción; en el piso 1 la pareidolia sólo trae sombras falsas · V11-D2 casos de uso y secciones con el modelo de deducción · V11-D3 la lámpara está en una mesa baja propia del piso 1; el piso 2 se queda sin objeto (pendiente de diseño) · V11-D4 un único componente de deducción para los pisos 1–4 y el tablero final · V11-D5 legibilidad de la Sombra frente a las sombras falsas (§4.5) · V11-D6 en la prosa, las acciones se nombran por su verbo, no por su tecla · V11-D7 la lámpara no afecta al Vigía en el piso 1; desde el piso 3, encendida lo atrae · V11-D8 el piso 5 tiene su micro-deducción, que entrega `LA PUERTA` · V11-D9 cada deducción declara su umbral de «Cerca» (1 hueco en los pisos, 2 en el tablero final) · V11-D10 la Sombra real nunca está quieta del todo a 3 tiles o menos, y tiene ojos como señal extra · V11-D11 la prueba de V11-D5 se reparte entre R-05 (sombras falsas) y R-06 (Sombra real). Lo que la v1.1 no define queda como **pendiente** en el texto.
> **Decisiones de R-04 (2026-12-15; serie `R4-D`):** las propone Mario y se cierran cuando William aprueba su PR. R4-D1 la bitácora pausa el mundo (§3) · R4-D2 la defensa no ocupa inventario y nunca se llevan más de cuatro objetos (§4.3) · R4-D3 reglas del componente de deducción: cuándo se valida, fichas tras un fallo, retirar y cambiar fichas, palabras repetidas y palabras que no encajan (§4.6, CU-03) · R4-D4 la escalera del piso 1 exige la deducción fijada y la lámpara (CU-07; P1-19 de `floors/piso-1-lobby.md`).
> «Fable 5.2» es Claude Fable 5.2, el agente de IA que construye el juego; el stack es TypeScript + Vite + PixiJS ([ADR-001](../adr/ADR-001-stack-y-renderer.md)).
> Transcrito del PDF original (antes titulado *Donde Mueren las Luces*). **Fuente de verdad del diseño jugable.**
> Si el harness ([../harness.md](../harness.md)) contradice este documento en reglas de juego, gana este documento.

## 1. Ficha del juego

| Campo | Definición |
|---|---|
| Título | **Umbral** |
| Género | Survival horror 2D de exploración y puzles ambientales |
| Cámara | Cenital/¾, seguimiento suave por sala |
| Duración | 25–35 minutos, una sesión completa |
| Público | Jugadores de horror atmosférico y exploración; controles accesibles |
| Plataforma | Web móvil horizontal y escritorio |
| Resolución de diseño | 1280×720, relación 16:9 adaptable |
| Estructura | Cinco pisos lineales con pequeñas rutas alternativas |

## 2. Fantasía del jugador y bucle principal

El jugador encarna a Daniel, atrapado en Umbral. Debe leer un espacio hostil, inspeccionar lo cotidiano para cosechar palabras, descubrir una ruta, administrar luz/objetos y evitar una presencia, y con lo cosechado deducir qué ocurrió en el piso. La deducción correcta entrega la palabra-pista del piso. Cada piso entrega una pieza de verdad y, salvo el piso 2 (objeto pendiente de diseño, §4.3), una herramienta.

```text
Observar → explorar e inspeccionar (cosechar palabras) → detectar bloqueo/amenaza
→ conseguir o usar objeto → deducir en la bitácora (palabra-pista)
→ abrir nueva ruta → alcanzar escalera/punto seguro
```

## 3. Acciones y controles

| Acción | Condición | Móvil horizontal | Escritorio | Resultado |
|---|---|---|---|---|
| Mover | Siempre | Stick virtual izquierdo | WASD/flechas | Desplazamiento en 8 direcciones |
| Interactuar | Dentro de rango | Botón `Interactuar` | E/Espacio | Inspecciona, recoge, abre, activa o usa contexto |
| Encender/apagar lámpara | Lámpara obtenida | Botón contextual | F | Cambia visibilidad y reacción de Sombra; desde el piso 3, también del Vigía |
| Usar objeto | Objetivo compatible | Botón contextual | E | Aplica llave, tabla o extintor |
| Defensa/empuje | Amenaza muy próxima; carga disponible | Botón secundario | Q | Gana distancia; no mata enemigos |
| Abrir bitácora | Siempre | Icono superior | Tab/I | Mapa, inventario, banco de palabras, deducción del piso y objetivos. Mientras está abierta, el mundo se pausa como en la pausa real (R4-D1) |
| Pausar | Siempre | Icono superior | Esc | Pausa y opciones de accesibilidad |

**Reglas de control:** las acciones de teclado y tacto disparan el mismo comando de juego. Los botones no cubren el centro de la pantalla; los objetivos interactuables muestran icono, nombre y verbo. El juego bloquea scroll y zoom gestual sólo sobre el canvas.

## 4. Sistemas principales

### 4.1 Movimiento, cámara y colisión

- Daniel se mueve a velocidad constante en ocho direcciones; la diagonal se normaliza.
- Las colisiones son sólidas contra paredes, fuego, huecos y mobiliario bloqueante.
- La cámara sigue a Daniel dentro de una sala y se detiene en sus límites. No hay corte brusco al cruzar una puerta; las transiciones entre pisos usan fundido breve.
- Si Daniel queda atrapado por un error, el menú ofrece «Volver al último punto seguro».

### 4.2 Interacción contextual y cosecha de pistas

La interacción es el motor de exploración del juego: cada piso incluye varios elementos cotidianos inspeccionables (buzones, radios, relojes, notas, archivos, objetos personales) que invitan a observar el espacio antes de apresurarse a la salida.

Un interactuable tiene: `id`, `tipo`, `posición`, `rango`, `requisito`, `estado` y `resultado`.

Prioridad de interacción: salida/puerta requerida → objeto de misión → pista/deducción → nota → decoración. Sólo se muestra una acción principal a la vez.

| Tipo | Ejemplos | Resultado |
|---|---|---|
| Inspección / lectura | nota, radio, buzones, reloj, archivo | Muestra detalle breve (sin repetir lo obvio) y **cosecha palabras** al banco de la bitácora |
| Recogible | llave, lámpara, tabla, extintor | Añade objeto al inventario y emite evento |
| Bloqueo | puerta, fuego, hueco | Comprueba requisito y abre/cambia ruta |
| Transición | escalera, puerta de piso | Valida progreso (incl. deducción del piso) y carga destino |
| Punto seguro | descansillo iluminado | Actualiza reinicio de sesión y recarga defensa |

**Cosecha de palabras:** al examinar pistas del entorno, las palabras clave resaltadas pasan automáticamente al **banco de palabras** de la bitácora. Explorar más allá de la ruta mínima entrega contexto y vocabulario para deducir qué ocurrió en ese piso.

### 4.3 Inventario y objetos

El inventario tiene cuatro espacios visibles, sin reorganización manual. Los objetos críticos no se pueden descartar.

| Objeto | Piso | Uso | Restricción |
|---|---|---|---|
| Llave de mantenimiento | 1 | Abre cuarto técnico/puerta marcada | Un solo destino |
| Lámpara | 1 (antes, 2) | Está sobre una mesa baja propia en la zona de espera del lobby, distinta de la mesa de la radio. Piso 1: alumbra sin coste para aprender a moverse con ella. Desde el piso 2: desenmascara sombras falsas (pareidolia) y revela marcas/rutas ocultas | Interruptor libre. Desde el piso 2, usarla de más despierta y da forma a las Sombras reales. Desde el piso 3, encendida atrae al Vigía; en el piso 1 no le afecta (V11-D7) |
| *Objeto del piso 2* | 2 | **Pendiente de diseño.** Al pasar la lámpara al piso 1, el piso 2 se queda sin objeto; no se inventa sustituto | — |
| Tabla | 3 | Cubre un hueco marcado | Uso único, ruta definida |
| Extintor | 4 | Apaga un foco de fuego | Carga para un obstáculo obligatorio |

La defensa es una herramienta improvisada con **dos usos por punto seguro**. Sólo empuja/interrumpe; no convierte el juego en combate. **No ocupa espacio del inventario** (R4-D2). La llave, la tabla y el extintor se gastan al usarse, así que nunca se llevan más de cuatro objetos a la vez: la lámpara, el objeto del piso 2, la tabla y el extintor.

### 4.4 Luz, pareidolia y legibilidad

- **Oscuridad con propósito:** sin lámpara, la luz ambiental mínima deja distinguir a Daniel, las colisiones inmediatas y el interactuable seleccionado, pero mantiene el resto del espacio en penumbra suficiente para que la lámpara sea valiosa y la imaginación trabaje.
- **Pareidolia:** en penumbra, ciertos objetos cotidianos (percheros, cajas, mobiliario) proyectan sombras que simulan siluetas hostiles.
  - **Piso 1:** sólo hay sombras falsas. Nunca causan derrota; enseñan a mirar dos veces antes de que exista el riesgo.
  - **Desde el piso 2:** una Sombra real puede confundirse con ellas **a distancia**. De cerca se distingue siempre (regla de legibilidad, §4.5).
- **Lámpara con coste cualitativo (desde el piso 2; en el piso 1 no hay Sombras reales):** encender la lámpara desenmascara qué es real y revela marcas ocultas, pero **cuanto más tiempo permanece encendida, más forma y presencia cobran las Sombras reales** (obligando a usarla en pulsos tácticos y apagarla para que pierdan rastro y se disipen).
- **Lámpara y Vigía (V11-D7):** en el piso 1, encender la lámpara no cambia lo que ve el Vigía: el primer encuentro enseña sólo a evitar. Desde el piso 3, cuando el Vigía vuelve, la lámpara encendida lo atrae; apagarla es parte de la respuesta.
- **Parpadeo:** máximo 1–2 segundos; nunca coincide con un input crítico o una transición.
- **Accesibilidad:** `Reducir parpadeo` reemplaza variaciones bruscas por transiciones lentas; contraste de interactuables configurable.

### 4.5 Amenazas

| Amenaza | Patrón | Respuesta del jugador | Consecuencia |
|---|---|---|---|
| Vigía | Patrulla ruta, detecta por visión. Desde el piso 3, la lámpara encendida lo atrae (V11-D7) | Rodear, esperar, cortar línea de visión, empujar; desde el piso 3, apagar la lámpara | Contacto: reinicio en punto seguro |
| Sombra (desde el piso 2) | Permanece en oscuridad, investiga luz/ruido; toma forma cuanto más tiempo sigue encendida la lámpara | Apagar luz, cambiar ruta, distraer, empujar | Contacto: reinicio en punto seguro |
| Sombra falsa (pareidolia, desde el piso 1) | Proyección de un objeto cotidiano: estática, o se deshace al acercarse o con la lámpara | Mirar de nuevo, alumbrarla, seguir | **Nunca causa derrota** |
| Fuego/entorno | Bloqueo fijo | Extintor o ruta alternativa | Daño/reinicio si se fuerza |

El **Vigía del piso 1** es un encuentro real: patrulla la recepción, donde está la llave. Es el primer encuentro del juego y enseña a evitar ([floors/piso-1-lobby.md §7](floors/piso-1-lobby.md#7-vigía)).

No hay barras de vida enemigas ni eliminación permanente. Antes de cada encuentro, la sala ofrece al menos una ruta de escape legible.

**Legibilidad de la Sombra frente a las sombras falsas (regla):**
- **A 3 tiles o menos de Daniel**, la Sombra real se distingue siempre de una falsa por **al menos dos señales que no dependen del brillo ni del color**: la silueta o forma, y el movimiento (las falsas son estáticas o se deshacen).
- **La Sombra real nunca está quieta del todo** a 3 tiles o menos: aunque no persiga ni haya luz, tiene un movimiento propio (ondula o respira). Así el movimiento la distingue también a oscuras (V11-D10).
- **Tiene ojos**, como señal extra; nunca son la única.
- **A más de 3 tiles** se permite la ambigüedad.
- La regla se cumple también con `Reducir parpadeo` y con el contraste reforzado activados.
- Las sombras falsas nunca causan derrota, y se mantiene la ruta de escape legible antes de cada encuentro.

### 4.6 Banco de palabras, deducción por piso y tablero final

Inspirado en *The Case of the Golden Idol* (en versión compacta para una sesión de 25–35 min), las palabras no se recogen como monedas sueltas flotando en el suelo: **se cosechan al inspeccionar pistas del entorno** y se usan para deducir qué ocurrió.

- **Micro-deducción por piso (pisos 1–5):** la bitácora presenta una frase corta con 2–3 huecos sobre el incidente de ese piso. El jugador encaja palabras de su banco.
  - **Validación sin ensayo ciego:** si está completa y correcta, se fija y revela la **palabra-pista del piso** (`NO`, `VUELVAS`, `A`, `CERRAR` y, en la azotea, `LA PUERTA`; V11-D8). Si falla sólo **1 hueco**, el tablero indica «Cerca» sin señalar cuál; con 2+ fallos no da pista.
- **Tablero final (piso 5):** tras deducir `LA PUERTA`, el jugador ordena las cinco palabras-pista en la antena: **NO / VUELVAS / A / CERRAR / LA PUERTA**. El orden correcto desbloquea la elección final.

**Un único componente.** Las micro-deducciones y el tablero final son el mismo componente de huecos, con datos distintos; no hay componentes por piso. Es un aumento de alcance aceptado en la v1.1 y se contiene así (regla de alcance del harness §3).

- **Interacción:** tocar una ficha del banco y después tocar un hueco. Arrastrar es opcional. Nada se teclea. Fichas y huecos son áreas táctiles grandes, con texto legible, y siguen las reglas de UI de §3 y §7.
- **Datos de una deducción** (contrato en R-04): id, piso, frase con sus huecos (ids de texto), la palabra correcta de cada hueco y la palabra-pista que entrega. Cada interactuable de inspección declara qué palabras cosecha.
- **Qué exige la regla «Cerca»:**
  - En datos: la palabra correcta **por hueco**, no sólo la frase completa, porque la validación cuenta los huecos incorrectos, y el **umbral de «Cerca»** de cada deducción (V11-D9): 1 en las micro-deducciones y 2 en el tablero final, donde el error más pequeño posible es intercambiar dos palabras. Con 0 huecos mal se fija y entrega la palabra-pista; hasta el umbral, «Cerca»; por encima, sin pista.
  - En la interfaz: «Cerca» se muestra como texto en pantalla (no sólo color ni sonido) y no marca qué hueco falla. Su texto va en `content/text/`.
- **Reglas del componente (R4-D3):**
  - **Cuándo se valida:** sola, al llenar el último hueco. No hay botón de confirmar. Un hueco vacío nunca cuenta como fallo, porque con huecos vacíos no se valida.
  - **Tras un fallo:** las fichas siguen colocadas. El jugador cambia las que quiera, y cada cambio que deja todos los huecos llenos vuelve a validar.
  - **Retirar y cambiar:** tocar una ficha colocada la devuelve al banco. Tocar una ficha del banco y después un hueco ocupado la sustituye; la anterior vuelve al banco.
  - **Una palabra, un hueco:** cada ficha se coloca en un solo hueco a la vez, y una frase no repite palabra.
  - **Palabras que no encajan:** el banco guarda todo lo cosechado en el piso, también lo que no va en la frase. Así deducir pide elegir, no sólo colocar. En el tablero final, el banco son las cinco palabras-pista.

## 5. Escenarios, progresión y deriva hacia lo surreal

El edificio acompaña el deterioro mental de Daniel: **cada piso se aleja un poco más de la realidad cotidiana hacia un viaje surrealista**, pasando de un vestíbulo reconocible a espacios imposibles (geometrías deformadas, un bosque interior, objetos fuera de escala).

| Piso | Objetivo jugable | Diseño espacial y grado de realidad | Amenaza | Recompensa |
|---|---|---|---|---|
| 1. Lobby | Explorar, aprender controles, evitar al Vigía, abrir cuarto técnico y deducir el incidente | **Cotidiano, casi real.** Sala central, recepción, varios interactuables (buzones, radio, reloj, notas) y cuarto técnico. La lámpara está en una mesa baja propia de la zona de espera: se aprende a usarla sin coste | **Vigía en recepción**: patrulla real, primer encuentro, enseña a evitar. Sombras falsas (pareidolia) que nunca causan derrota | Lámpara + llave + deducción → `NO` |
| 2. Apartamentos | Desenmascarar sombras y seguir marcas ocultas con la lámpara | **Inquietante / pareidolia.** Pasillo longitudinal con desvíos cortos; objetos cotidianos proyectan siluetas engañosas | **Sombra** (reacciona y cobra forma con el abuso de la lámpara; a distancia puede confundirse con una sombra falsa; de cerca, nunca, §4.5) | Objeto pendiente de diseño (§4.3) + deducción → `VUELVAS` |
| 3. Servicio | Cruzar zona inundada y arquitectura contradictoria | **Deformación espacial.** Máquinas sobredimensionadas, vapor, hueco, atajo y puertas que no encajan con el plano real | Vigía en corredor estrecho; la lámpara encendida lo atrae (V11-D7) | Tabla + deducción → `A` |
| 4. Planta quemada | Apagar foco de fuego y enfrentar el recuerdo | **Surrealismo franco.** Habitaciones calcinadas invadidas por un bosque carbonizado, muebles gigantes/fuera de escala y rutas calientes | Fuego + Sombra | Extintor + deducción → `CERRAR` |
| 5. Azotea | Deducir `LA PUERTA`, armar el mensaje completo y decidir | **Onírico / memoria abierta.** Espacio abierto imposible, antena monumental, horizonte fuera de escala y salida | Presencia de Ana (nunca enemiga) | Deducción → `LA PUERTA` + tablero y final |

Cada piso debe introducir: una lectura visual propia, un escalón más en la deriva hacia lo surreal, una interacción principal y una pieza de deducción. No repetir la misma geometría ni usar un enemigo sin enseñar una nueva decisión.

## 6. Casos de uso prioritarios

### CU-01 — Iniciar partida
- **Actor:** jugador. **Precondición:** carga inicial completada.
- **Flujo:** pulsa `Jugar` → se muestra breve aviso de controles/accesibilidad → aparece en lobby junto al primer punto seguro.
- **Éxito:** puede mover a Daniel en menos de 2 segundos.
- **Alternativa:** si hay estado local válido, `Continuar` ofrece el último piso/punto seguro.

### CU-02 — Mover y chocar con un muro
- **Actor:** jugador.
- **Flujo:** aplica dirección → Daniel se mueve → alcanza pared → colisión detiene sólo el eje bloqueado.
- **Éxito:** puede deslizarse por esquinas y no atraviesa la geometría.

### CU-03 — Deducir una palabra
- **Actor:** jugador. **Precondición:** el piso tiene una deducción abierta en la bitácora y el banco contiene palabras cosechadas al inspeccionar (§4.2).
- **Flujo:** abre la bitácora → elige la deducción del piso → toca una ficha del banco → toca un hueco de la frase → repite hasta llenar los huecos → al llenar el último, el sistema valida (§4.6) → la frase se fija, la palabra-pista del piso aparece en la bitácora y se reproduce confirmación visual y sonora.
- **Éxito:** al volver a abrir la bitácora, la frase sigue fijada y la palabra-pista sigue registrada, también tras recargar (guardado local).
- **Excepciones:**
  - Falla un solo hueco: aparece «Cerca», sin señalar cuál. Sin castigo.
  - Fallan dos o más: no hay pista. Sin castigo.
  - Al banco le faltan palabras para completar la frase: la deducción queda abierta; el jugador sigue explorando.
  - Tras un fallo, las fichas siguen colocadas y el jugador cambia las que quiera (§4.6, R4-D3).

### CU-04 — Resolver un bloqueo con objeto
- **Flujo:** Daniel se acerca a una puerta/fuego/hueco → sistema detecta requisito → muestra `Usar [objeto]` si lo posee → confirma → cambia el estado visual y de colisión.
- **Éxito:** se abre una ruta nueva.
- **Excepción:** sin objeto, se muestra pista corta y el bloqueo no cambia.

### CU-05 — Usar lámpara frente a la Sombra
- **Precondición:** piso 2 o superior; en penumbra hay siluetas, unas falsas (pareidolia) y quizá una Sombra real.
- **Flujo:** jugador enciende la lámpara → se revelan marcas y las sombras falsas se deshacen → si hay una Sombra real, toma forma cuanto más tiempo sigue encendida, recibe el estímulo y se aproxima → jugador la distingue de las falsas (§4.5) y apaga la lámpara, cambia de ruta o la empuja.
- **Éxito:** alcanza la marca sin contacto, y nunca confunde de cerca una sombra falsa con la real.
- **Excepciones:**
  - Si la Sombra real toca a Daniel, reinicia en punto seguro y conserva el progreso de objetos ya guardados.
  - Una sombra falsa nunca causa derrota, aunque Daniel la atraviese.

### CU-06 — Evitar al Vigía
- **Primer encuentro:** recepción del piso 1, alrededor de la llave ([floors/piso-1-lobby.md §7](floors/piso-1-lobby.md#7-vigía)).
- **Flujo:** Vigía patrulla → jugador entra en línea de visión → alerta visual/sonora → jugador rompe visión o se aleja.
- **Éxito:** alerta termina y ruta sigue disponible.
- **Desde el piso 3:** la lámpara encendida atrae al Vigía; apagarla es parte de la respuesta (V11-D7). En el piso 1 no le afecta.
- **Fallo:** contacto reinicia; el enemigo no debe encadenar una derrota inevitable al reaparecer.

### CU-07 — Cruzar entre pisos
- **Precondición:** requisito de escalera cumplido.
- **Flujo:** interactúa con escalera → fundido breve → se carga punto de entrada del siguiente piso → bitácora actualiza objetivo.
- **Éxito:** se conservan el banco de palabras, las deducciones fijadas, las palabras-pista, los objetos y el estado de progreso.
- **Requisito del piso 1 (R4-D4):** la deducción del piso fijada (`NO`) y la lámpara en el inventario. Así no se llega al piso 2 sin la lámpara, que allí hace falta para la pareidolia y las marcas ocultas.
- **Excepción:** escalera no desbloqueada muestra el requerimiento narrativo, no un error técnico. Si falta más de un requisito, se leen en texto todos los que faltan.

### CU-08 — Ordenar el mensaje final
- **Precondición:** cinco palabras deducidas, una por piso; la del piso 5 es `LA PUERTA` (V11-D8).
- **Flujo:** abre antena → el componente de deducción (§4.6) muestra cinco huecos y las cinco fichas → toca ficha y toca hueco hasta ordenar la frase → sistema valida.
- **Éxito:** se activa la decisión final.
- **Excepción:** orden incorrecto conserva fichas, sin castigo. Si sólo hay dos palabras intercambiadas aparece «Cerca», sin señalar cuáles (umbral 2, V11-D9); con más errores, sin pista.

### CU-09 — Elegir final
- **Flujo:** tras ordenar la frase, jugador selecciona `Transmitir` o `Destruir registro` → confirmación no ambigua → epílogo correspondiente → créditos/reinicio.
- **Éxito:** final se completa y menú permite empezar de nuevo.
- **Regla:** no se puede seleccionar por accidente con un toque sobre una zona amplia.

## 7. UI, audio y accesibilidad

### UI
- Superior izquierda: objetivo corto; aviso breve, sólo cuando ocurre, al cosechar una palabra o al fijar una deducción.
- Superior derecha: pausa, bitácora y configuración.
- Inferior izquierda: stick táctil con zona muerta ajustada.
- Inferior derecha: uno o dos botones contextuales; icono + verbo, nunca sólo icono.
- Bitácora: mapa visitado, cuatro espacios de inventario, banco de palabras, deducción del piso y objetivo actual.
- Deducción y tablero final: un único componente (§4.6). Se toca la ficha y después el hueco; arrastrar es opcional; nada se teclea. «Cerca» y la confirmación se leen en pantalla como texto, no sólo como color o sonido.

### Audio
- Capas: ambiente de piso, zumbido eléctrico, pasos, amenaza, interacción y narración puntual.
- La dirección de audio apoya el espacio pero no es requisito para avanzar; toda información crítica tiene señal visual.
- Sliders independientes: principal, ambiente, efectos y música.

### Accesibilidad obligatoria para MVP
- Reducir parpadeo y vibración visual.
- Texto con tamaño aumentado y fondo opaco.
- Contraste reforzado de objetivo/interactuable.
- Remapeo de teclado básico si el framework lo permite sin desviar alcance; si no, documentar en post-MVP.
- Pausa real: detiene enemigos y temporizadores.

## 8. Fuera de alcance del MVP

Multijugador, combate con armas, crafteo libre, inventario con peso, procedimientos aleatorios, decisiones narrativas múltiples fuera del final, voces extensas, mundo abierto, logros y monetización.

## 9. Métricas de aceptación del diseño

| Señal | Objetivo MVP |
|---|---|
| Tiempo hasta primer movimiento | < 2 s tras iniciar |
| Ruta crítica | Completable sin guía externa |
| Derrotas injustas | 0 en pruebas QA reproducibles |
| Lectura de objetivo | 100 % de testers identifica el próximo objetivo tras abrir bitácora |
| Rendimiento | Fluido en dispositivo móvil objetivo definido por QA |
| Duración | 25–35 min en primera partida de prueba |
