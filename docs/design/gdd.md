# GDD — Umbral

> Documento de diseño de juego v1.1 · Navegador · Fable 5.2 · Móvil horizontal primero
> **v1.1 (2026-12-08):** añade mecánica de interacción y deducción por banco de palabras (estilo *The Case of the Golden Idol* ligero), Piso 1 centrado en exploración y presencia sugerida del Vigía, pareidolia y coste de luz ↔ sombras en la lámpara (Piso 2), y gradiente espacial de realidad hacia lo surreal (pisos 1→5).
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

El jugador encarna a Daniel, atrapado en Umbral. Debe leer un espacio hostil, descubrir una ruta, administrar luz/objetos y evitar una presencia antes de recuperar una palabra-pista. Cada piso entrega una herramienta y una pieza de verdad.

```text
Observar → explorar → detectar bloqueo/amenaza → conseguir o usar objeto
→ recuperar palabra → abrir nueva ruta → alcanzar escalera/punto seguro
```

## 3. Acciones y controles

| Acción | Condición | Móvil horizontal | Escritorio | Resultado |
|---|---|---|---|---|
| Mover | Siempre | Stick virtual izquierdo | WASD/flechas | Desplazamiento en 8 direcciones |
| Interactuar | Dentro de rango | Botón `Interactuar` | E/Espacio | Recoge, abre, activa o usa contexto |
| Encender/apagar lámpara | Lámpara obtenida | Botón contextual | F | Cambia visibilidad y reacción de Sombra |
| Usar objeto | Objetivo compatible | Botón contextual | E | Aplica llave, tabla o extintor |
| Defensa/empuje | Amenaza muy próxima; carga disponible | Botón secundario | Q | Gana distancia; no mata enemigos |
| Abrir bitácora | Siempre | Icono superior | Tab/I | Mapa, inventario, palabras y objetivos |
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
| Lámpara | 1 | Piso 1: alumbra sin coste para aprender a moverse con ella. Desde el piso 2: desenmascara sombras falsas (pareidolia) y revela marcas/rutas ocultas | Interruptor libre. Desde el piso 2, usarla de más despierta y da forma a las Sombras reales |
| Tabla | 3 | Cubre un hueco marcado | Uso único, ruta definida |
| Extintor | 4 | Apaga un foco de fuego | Carga para un obstáculo obligatorio |

La defensa es una herramienta improvisada con **dos usos por punto seguro**. Sólo empuja/interrumpe; no convierte el juego en combate.

### 4.4 Luz, pareidolia y legibilidad

- **Oscuridad con propósito:** sin lámpara, la luz ambiental mínima deja distinguir a Daniel, las colisiones inmediatas y el interactuable seleccionado, pero mantiene el resto del espacio en penumbra suficiente para que la lámpara sea valiosa y la imaginación trabaje.
- **Pareidolia (desde el piso 2):** en penumbra, ciertos objetos cotidianos (percheros, cajas, mobiliario) proyectan sombras que simulan siluetas hostiles; al mismo tiempo, una Sombra real puede confundirse con ellas (delatada sólo por sus ojos en la oscuridad).
- **Lámpara con coste cualitativo (desde el piso 2; en el piso 1 no hay Sombras):** encenderla (`F`) desenmascara qué es real y revela marcas ocultas, pero **cuanto más tiempo permanece encendida, más forma y presencia cobran las Sombras reales** (obligando a usarla en pulsos tácticos y apagarla para que pierdan rastro y se disipen).
- **Parpadeo:** máximo 1–2 segundos; nunca coincide con un input crítico o una transición.
- **Accesibilidad:** `Reducir parpadeo` reemplaza variaciones bruscas por transiciones lentas; contraste de interactuables configurable.

### 4.5 Amenazas

| Amenaza | Patrón | Respuesta del jugador | Consecuencia |
|---|---|---|---|
| Vigía | Patrulla ruta, detecta por visión | Rodear, esperar, cortar línea de visión, empujar | Contacto: reinicio en punto seguro |
| Sombra | Permanece en oscuridad, investiga luz/ruido | Apagar luz, cambiar ruta, distraer, empujar | Contacto: reinicio en punto seguro |
| Fuego/entorno | Bloqueo fijo | Extintor o ruta alternativa | Daño/reinicio si se fuerza |

No hay barras de vida enemigas ni eliminación permanente. Antes de cada encuentro, la sala ofrece al menos una ruta de escape legible.

### 4.6 Banco de palabras, deducción por piso y tablero final

Inspirado en *The Case of the Golden Idol* (en versión compacta para una sesión de 25–35 min), las palabras no se recogen como monedas sueltas flotando en el suelo: **se cosechan al inspeccionar pistas del entorno** y se usan para deducir qué ocurrió.

- **Micro-deducción por piso (pisos 1–4):** la bitácora presenta una frase corta con 2–3 huecos sobre el incidente de ese piso. El jugador encaja palabras de su banco.
  - **Validación sin ensayo ciego:** si está completa y correcta, se fija y revela la **palabra-pista del piso** (`NO`, `VUELVAS`, `A`, `CERRAR`). Si falla sólo **1 hueco**, el tablero indica «Cerca» sin señalar cuál; con 2+ fallos no da pista.
- **Tablero final (piso 5):** al recuperar `LA PUERTA`, el jugador ordena las cinco palabras-pista acumuladas en la antena: **NO / VUELVAS / A / CERRAR / LA PUERTA**. El orden correcto desbloquea la elección final.

## 5. Escenarios, progresión y deriva hacia lo surreal

El edificio acompaña el deterioro mental de Daniel: **cada piso se aleja un poco más de la realidad cotidiana hacia un viaje surrealista**, pasando de un vestíbulo reconocible a espacios imposibles (geometrías deformadas, un bosque interior, objetos fuera de escala).

| Piso | Objetivo jugable | Diseño espacial y grado de realidad | Amenaza | Recompensa |
|---|---|---|---|---|
| 1. Lobby | Explorar, aprender controles, abrir cuarto técnico y deducir el incidente | **Cotidiano, casi real.** Sala central, recepción, varios interactuables (buzones, radio, reloj, notas) y cuarto técnico. La lámpara está en la mesa baja de la zona de espera: se aprende a usarla sin coste | **Vigía sugerido** (ecos, parpadeo o silueta fugaz al abrir el cuarto técnico; el terror nace de la imaginación) | Lámpara + llave + deducción → `NO` |
| 2. Apartamentos | Desenmascarar sombras y seguir marcas ocultas con la lámpara | **Inquietante / pareidolia.** Pasillo longitudinal con desvíos cortos; objetos cotidianos proyectan siluetas engañosas | **Sombra** (reacciona y cobra forma con el abuso de la lámpara; sólo se ven sus ojos en la oscuridad) | Deducción → `VUELVAS` |
| 3. Servicio | Cruzar zona inundada y arquitectura contradictoria | **Deformación espacial.** Máquinas sobredimensionadas, vapor, hueco, atajo y puertas que no encajan con el plano real | Vigía en corredor estrecho | Tabla + deducción → `A` |
| 4. Planta quemada | Apagar foco de fuego y enfrentar el recuerdo | **Surrealismo franco.** Habitaciones calcinadas invadidas por un bosque carbonizado, muebles gigantes/fuera de escala y rutas calientes | Fuego + Sombra | Extintor + deducción → `CERRAR` |
| 5. Azotea | Armar mensaje completo y decidir | **Onírico / memoria abierta.** Espacio abierto imposible, antena monumental, horizonte fuera de escala y salida | Presencia de Ana (nunca enemiga) | `LA PUERTA` + final |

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

### CU-03 — Recoger una palabra-pista
- **Precondición:** Daniel está dentro de rango y no la ha recogido.
- **Flujo:** aparece `Recoger: NO` → interactúa → objeto desaparece → bitácora actualiza frase y se reproduce confirmación.
- **Éxito:** al volver a abrir la bitácora, la palabra permanece registrada.
- **Excepción:** fuera de rango no se ejecuta acción.

### CU-04 — Resolver un bloqueo con objeto
- **Flujo:** Daniel se acerca a una puerta/fuego/hueco → sistema detecta requisito → muestra `Usar [objeto]` si lo posee → confirma → cambia el estado visual y de colisión.
- **Éxito:** se abre una ruta nueva.
- **Excepción:** sin objeto, se muestra pista corta y el bloqueo no cambia.

### CU-05 — Usar lámpara frente a la Sombra
- **Flujo:** jugador enciende lámpara → se revelan marcas → Sombra recibe estímulo y se aproxima → jugador apaga luz o abandona la zona.
- **Éxito:** puede alcanzar la marca sin contacto.
- **Excepción:** si la Sombra toca a Daniel, reinicia en punto seguro y conserva progreso de objetos ya guardados.

### CU-06 — Evitar al Vigía
- **Flujo:** Vigía patrulla → jugador entra en línea de visión → alerta visual/sonora → jugador rompe visión o se aleja.
- **Éxito:** alerta termina y ruta sigue disponible.
- **Fallo:** contacto reinicia; el enemigo no debe encadenar una derrota inevitable al reaparecer.

### CU-07 — Cruzar entre pisos
- **Precondición:** requisito de escalera cumplido.
- **Flujo:** interactúa con escalera → fundido breve → se carga punto de entrada del siguiente piso → bitácora actualiza objetivo.
- **Éxito:** se conservan palabras, objetos y estado de progreso.
- **Excepción:** escalera no desbloqueada muestra el requerimiento narrativo, no un error técnico.

### CU-08 — Ordenar el mensaje final
- **Precondición:** cinco palabras recogidas.
- **Flujo:** abre antena → tablero de fichas → ordena frase → confirma → sistema valida.
- **Éxito:** se activa la decisión final.
- **Excepción:** orden incorrecto conserva fichas y da retroalimentación sutil sin castigo.

### CU-09 — Elegir final
- **Flujo:** tras ordenar la frase, jugador selecciona `Transmitir` o `Destruir registro` → confirmación no ambigua → epílogo correspondiente → créditos/reinicio.
- **Éxito:** final se completa y menú permite empezar de nuevo.
- **Regla:** no se puede seleccionar por accidente con un toque sobre una zona amplia.

## 7. UI, audio y accesibilidad

### UI
- Superior izquierda: objetivo corto y palabra más reciente sólo cuando cambia.
- Superior derecha: pausa, bitácora y configuración.
- Inferior izquierda: stick táctil con zona muerta ajustada.
- Inferior derecha: uno o dos botones contextuales; icono + verbo, nunca sólo icono.
- Bitácora: mapa visitado, cuatro espacios de inventario, palabras y objetivo actual.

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
