# GDD — Umbral

> Documento de diseño de juego v1.0 · Navegador · Fable 5.2 · Móvil horizontal primero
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

### 4.2 Interacción contextual

Un interactuable tiene: `id`, `tipo`, `posición`, `rango`, `requisito`, `estado` y `resultado`.

Prioridad de interacción: salida/puerta requerida → objeto de misión → palabra → nota → decoración. Sólo se muestra una acción principal a la vez.

| Tipo | Ejemplos | Resultado |
|---|---|---|
| Recogible | llave, tabla, palabra | Añade item/registro y emite evento |
| Bloqueo | puerta, fuego, hueco | Comprueba requisito y abre/cambia ruta |
| Lectura | nota, radio, mural | Muestra texto breve y registra pista |
| Transición | escalera, puerta de piso | Valida progreso y carga destino |
| Punto seguro | descansillo iluminado | Actualiza reinicio de sesión |

### 4.3 Inventario y objetos

El inventario tiene cuatro espacios visibles, sin reorganización manual. Los objetos críticos no se pueden descartar.

| Objeto | Piso | Uso | Restricción |
|---|---|---|---|
| Llave de mantenimiento | 1 | Abre cuarto técnico/puerta marcada | Un solo destino |
| Lámpara | 2 | Revela marcas y rutas ocultas | Atrae a la Sombra; interruptor libre |
| Tabla | 3 | Cubre un hueco marcado | Uso único, ruta definida |
| Extintor | 4 | Apaga un foco de fuego | Carga para un obstáculo obligatorio |

La defensa es una herramienta improvisada con **dos usos por punto seguro**. Sólo empuja/interrumpe; no convierte el juego en combate.

### 4.4 Luz y legibilidad

- Luz ambiental mínima: el jugador siempre distingue a Daniel, las colisiones próximas y el punto de interacción seleccionado.
- Lámpara: cono suave delante de Daniel que revela marcas y puede alertar a la Sombra.
- Parpadeo: máximo 1–2 segundos; nunca coincide con un input crítico o una transición.
- Accesibilidad: `Reducir parpadeo` reemplaza variaciones bruscas por transiciones lentas; contraste de interactuables configurable.

### 4.5 Amenazas

| Amenaza | Patrón | Respuesta del jugador | Consecuencia |
|---|---|---|---|
| Vigía | Patrulla ruta, detecta por visión | Rodear, esperar, cortar línea de visión, empujar | Contacto: reinicio en punto seguro |
| Sombra | Permanece en oscuridad, investiga luz/ruido | Apagar luz, cambiar ruta, distraer, empujar | Contacto: reinicio en punto seguro |
| Fuego/entorno | Bloqueo fijo | Extintor o ruta alternativa | Daño/reinicio si se fuerza |

No hay barras de vida enemigas ni eliminación permanente. Antes de cada encuentro, la sala ofrece al menos una ruta de escape legible.

### 4.6 Palabras-pista y tablero

Las palabras son objetos narrativos obligatorios, no texto libre. Al recoger una, aparece durante 1,5 s, se añade al tablero y actualiza una frase incompleta. El tablero final ordena: **NO / VUELVAS / A / CERRAR / LA PUERTA**.

En el piso 5, el jugador arrastra/toca las cinco fichas para ordenarlas. Se aceptan sólo posiciones correctas; una pista visual sutil permite evitar ensayo sin fin. El orden correcto desbloquea la elección final.

## 5. Escenarios y progresión

| Piso | Objetivo jugable | Diseño espacial | Amenaza | Recompensa |
|---|---|---|---|---|
| 1. Lobby | Abrir acceso a escalera | Sala central, recepción y cuarto técnico | Vigía | Llave + `NO` |
| 2. Apartamentos | Seguir marcas reveladas | Pasillo longitudinal con desvíos cortos | Sombra | Lámpara + `VUELVAS` |
| 3. Servicio | Cruzar zona inundada | Máquinas, vapor, hueco y atajo | Vigía en corredor estrecho | Tabla + `A` |
| 4. Planta quemada | Apagar foco de fuego | Habitaciones dañadas, rutas calientes | Fuego + Sombra | Extintor + `CERRAR` |
| 5. Azotea | Armar mensaje y decidir | Espacio abierto, antena y salida | Presencia de Ana | `LA PUERTA` + final |

Cada piso debe introducir: una lectura visual propia, una interacción principal y una pieza narrativa. No repetir la misma geometría ni usar un enemigo sin enseñar una nueva decisión.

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
