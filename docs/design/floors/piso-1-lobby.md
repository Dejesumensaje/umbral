# Piso 1 — Lobby

> **Estado:** v0.2, propuesta. Medidas en píxeles pasadas a la escala de visual-style v0.3 (tile 32 px, 640 × 360).
> **v0.2 (2026-12-08):** propagación del GDD v1.1. V11-D1: el Vigía de recepción es un encuentro real y en el piso sólo hay sombras falsas. V11-D3: lámpara sobre una mesa baja propia (`t`). V11-D2/V11-D4: `NO` ya no se recoge; se deduce en la bitácora. Lo que la v1.1 no define va a [§11.1](#111-preguntas-abiertas) (P1-19…P1-24). La propone la sesión de Mario; William, dueño del documento, la revisa en el G0 de la PR.
> **Dueño:** William (Visual), según el [plan v2](../../PLAN.md) §2. La redactó la sesión de Mario antes del cambio de roles (tarea V1.2, antes M1.2); William la adopta, la cambia o la descarta. Insumo de V2.3 (`content/levels/piso-1.json`) y de R-04/R-05. Los identificadores M*/W* del texto son los del plan v1.
> **Fuentes:** [GDD](../gdd.md) §3, §4, §5, CU-02/03/04/06/07, §7, §9 · [narrative.md](../narrative.md) Acto I · [harness](../../harness.md) §5–§6 · [visual-style.md](../visual-style.md) v0.3 §1–§8, VS-03, VS-09.
> **Referencias:** `references/Donde Mueren Las Luces_ Piso 1.png` y `references/Piso 1_ Lobby y Administración.png`, sólo como guía de lectura. Su título no aplica. Donde chocan con el GDD, gana el GDD ([§11.2](#112-contradicciones-entre-fuentes)).
> **Regla:** este documento no fija valores de balance (velocidades, rangos, conos, tiempos). Donde hacen falta, van como requisito o pregunta.

## 1. Datos fijos

| Dato | Valor | Fuente |
|---|---|---|
| Tile | 32 × 32 px | visual-style §1 |
| Vista lógica | 640 × 360 (20 × 11,25 tiles); ancho hasta 800 (25 tiles) | visual-style §1–§2 |
| Encuadre crítico | Todo lo crítico de un encuentro cabe en 640 px alrededor de Daniel | visual-style §2 |
| Objetivo del piso | Explorar, evitar al Vigía, abrir el cuarto técnico, deducir `NO` y llegar a la escalera | GDD §5 |
| Amenaza | Vigía en recepción: encuentro real, el primero del juego (V11-D1). Sombras falsas que nunca causan derrota | GDD §4.5, §5 |
| Recompensa | Lámpara + llave de mantenimiento + deducción → `NO` | GDD §4.3, §5 |
| Pieza narrativa | Nota «Tú cerraste la puerta»; radio con una fecha imposible; pistas cotidianas que cosechan palabras (buzones, reloj: [P1-20](#111-preguntas-abiertas)) | narrative.md, GDD §5 |

## 2. Intención de lectura

- **Qué enseña, sin tutorial:** moverse (vestíbulo), interactuar e inspeccionar (nota), bloqueo sin objeto (puerta del cuarto técnico), recoger la lámpara y encenderla sin coste, evitar al Vigía rodeando un bloque, recoger y usar la llave, y deducir `NO` con las palabras cosechadas antes de subir.
- **Pareidolia (V11-D1):** en el piso sólo hay sombras falsas; nunca causan derrota. Dónde y con qué objetos: [P1-22](#111-preguntas-abiertas).
- **Lectura visual propia:** cada sala cabe entera en pantalla. Lobby ámbar y estable; recepción con luz de emergencia, donde patrulla el Vigía; cuarto técnico a oscuras. El piso 2 (pasillo largo) será el primero con cámara que se desplaza.
- **Interacción principal:** llave → puerta marcada con la señal de salida.
- **Pieza narrativa:** la nota que espera a Daniel en el vestíbulo y la radio con una fecha imposible. La puerta principal se cierra tras él.

## 3. Mapa

**Dimensiones:** 29 × 22 tiles (928 × 704 px). **Origen:** (0,0) arriba a la izquierda; x crece a la derecha, y hacia abajo.
Cada línea del mapa empieza con el número de fila `yy` y un espacio; **ese prefijo no es parte del mapa**. Las dos líneas de arriba son la regla de columnas (decenas y unidades).

```text
   00000000001111111111222222222
   01234567890123456789012345678
00 XXXXXXXXXXXXXXXX##########XXX
01 XXXXXXXXXXXXXXXX#......^^#XXX
02 XXXXXXXXXXXXXXXX#......^^#XXX
03 XXXXXXXXXXXXXXXX#........#XXX
04 XXXXXXXXXXXXXXXX#H.......#XXX
05 XXXXXXXXXXXXXXXX#H......H#XXX
06 ######!##########a##LL##a#EE#
07 #............#p............p#
08 #.1.....2....#....o....o....#
09 #.........=..#..............#
10 #k..HHH...=..d.............s#
11 #...HHH...=..d...........r.s#
12 #...HHH...=..#..t..........s#
13 #.........=..#.ss...........#
14 #.4.....3....#..............#
15 #............#p............p#
16 ###################dddd#a####
17 XXXXXXXXXXXXXXX#p.........#XX
18 XXXXXXXXXXXXXXX#....n....s#XX
19 XXXXXXXXXXXXXXX#.......P.s#XX
20 XXXXXXXXXXXXXXX#....@.....#XX
21 XXXXXXXXXXXXXXX#####MM#####XX
```

Esquema de conexiones:

```text
              [ p1-tecnico ]          escalera al piso 2
                    |  LL (llave)
[ p1-recepcion ]-d-[ p1-sala-central ]
                    |  dddd (arco)
              [ p1-vestibulo ]        inicio y punto seguro
                    |  MM (cerrada siempre)
```

- Muros de 1 tile. Cada sala está cerrada por `#` (o por un tile de muro con luz, puerta o ascensor). `X` queda siempre fuera de ese contorno y no toca ningún tile transitable, ni en diagonal.
- Todas las puertas del recorrido miden 2 tiles o más. No hay pasillos: las salas se conectan puerta a puerta.

## 4. Leyenda

Capas: **suelo** (tiles base), **muro** (tiles de colisión), **mobiliario** (sprite con colisión en la base, ordenado por Y; visual-style §3), **entidad** (interactuables y actores), **luz** (`LightSource`), **datos** (no se dibuja).
«Bloquea visión» es una **propuesta** para la visión del Vigía; la regla la decide William ([P1-01](#111-preguntas-abiertas)).

| Car. | Significado | Sólido | Bloquea visión (propuesta) | Capa |
|---|---|---|---|---|
| `X` | Exterior. No pertenece a ninguna sala; se pinta `N0` | sí | sí | ninguna |
| `#` | Muro | sí | sí | muro |
| `.` | Suelo | no | no | suelo |
| `d` | Vano de puerta sin hoja (siempre abierto); conecta dos salas | no | no | suelo |
| `L` | Puerta del cuarto técnico, cerrada con llave. Lleva la señal de salida encima | sí hasta abrirse; luego no | sí hasta abrirse | entidad sobre muro |
| `M` | Puerta principal del edificio. Cerrada siempre | sí | sí | entidad sobre muro |
| `E` | Ascensor fuera de servicio (decorado) | sí | sí | entidad sobre muro |
| `^` | Escalera al piso 2 | sí | sí | entidad |
| `a` | Muro con aplique ámbar | sí | sí | muro + luz |
| `!` | Muro con luz de emergencia | sí | sí | muro + luz |
| `=` | Mostrador de recepción con frontal alto | sí | sí | mobiliario |
| `H` | Archivador o estantería alta | sí | sí | mobiliario |
| `o` | Columna | sí | sí | mobiliario |
| `s` | Sofá o banco | sí | no | mobiliario |
| `p` | Maceta | sí | no | mobiliario |
| `r` | Mesa baja con la radio encima | sí | no | mobiliario + entidad |
| `t` | Mesa baja con la lámpara encima (V11-D3). Mueble propio, distinto de `r` | sí | no | mobiliario + entidad |
| `k` | Escritorio con la llave encima | sí | no | mobiliario + entidad |
| `n` | Nota en el suelo | no | no | entidad |
| `@` | Inicio de Daniel | no | no | datos (sobre suelo) |
| `P` | Punto seguro: tile de reaparición | no | no | datos + entidad (sobre suelo) |
| `1`–`4` | Waypoints del Vigía, en orden. `1` es además su aparición | no | no | datos (sobre suelo) |

Notas de la leyenda:
- `r`, `k` y `t`: el objeto está sobre un mueble sólido. Se interactúa desde un tile vecino. Al recoger la llave o la lámpara, el mueble sigue siendo sólido.
- `n`: está en el suelo y Daniel puede pisarla.
- `NO` ya no es una entidad del mapa: se deduce en la bitácora (GDD §4.6, CU-03).
- `@`, `P` y `1`–`4` son suelo a efectos de colisión.
- Si William decide que el mostrador no bloquea la visión, en los datos se sustituye `=` por `H` en los mismos tiles. La geometría no cambia.

## 5. Salas y zonas

Rectángulo **interior** (sólo suelo y mobiliario) en tiles: `x, y, ancho, alto`. Los límites de cámara incluyen los muros que rodean la sala (los muros compartidos cuentan en las dos).

| Id | Interior (x, y, an, al) | Cámara con muros (x, y, an, al) | Función | Luz |
|---|---|---|---|---|
| `p1-vestibulo` | 16, 17, 10, 4 | 15, 16, 12, 6 (192 × 96 px) | Entrada, inicio, punto seguro, nota | Ambiente estable. Sin parpadeo: es el punto seguro |
| `p1-sala-central` | 14, 7, 14, 9 | 13, 6, 16, 11 (256 × 176 px) | Distribuidor y zona de espera: puerta bloqueada, ascensor, radio, lámpara | Ambiente ámbar estable (apliques `W3`) |
| `p1-recepcion` | 1, 7, 12, 9 | 0, 6, 14, 11 (224 × 176 px) | Encuentro con el Vigía; llave | Emergencia con parpadeo |
| `p1-tecnico` | 17, 1, 8, 5 | 16, 0, 10, 7 (160 × 112 px) | Escalera. Primer sitio a oscuras donde la lámpara sirve | Oscura: sólo el halo de Daniel y la señal emisiva de la escalera |

Subzonas (no son salas de cámara; sirven para patrulla y diseño):

| Id | Rect (x, y, an, al) | Dentro de | Uso |
|---|---|---|---|
| `p1-recepcion-personal` | 1, 7, 9, 9 | `p1-recepcion` | Lado del personal: patrulla del Vigía y llave. **Propuesta:** el Vigía nunca sale de aquí ([P1-02](#111-preguntas-abiertas)) |
| `p1-recepcion-mostrador` | 11, 9, 2, 5 | `p1-recepcion` | Lado del público, tras el mostrador. Zona de observación |
| `p1-recepcion-refugio` | 11, 10, 2, 3 | `p1-recepcion-mostrador` | Núcleo de la zona de observación: el mostrador lo tapa desde todo el lado del personal |
| `p1-vestibulo-descansillo` | 22, 17, 4, 4 | `p1-vestibulo` | Área iluminada del punto seguro |

**Recepción y administración.** La narrativa llama al piso «Lobby y administración». Aquí la administración es el lado del personal de la recepción (escritorio de seguridad, archivadores). No hay sala aparte.

## 6. Entidades

Los ids de entidad son estables y van en kebab-case. Las entidades de varios tiles se anclan en su tile **superior izquierdo**; se da el tamaño en tiles. Los ids de objeto y palabra (`llave-mantenimiento`, `lampara`, `no`) son provisionales hasta los esquemas de R-04.

| Id | Tipo (GDD §4.2) | Tile (x, y) | Tam. | Car. | Notas |
|---|---|---|---|---|---|
| `p1-inicio` | inicio de Daniel | 20, 20 | 1 × 1 | `@` | Mira al norte. Justo dentro de la puerta principal (CU-01) |
| `p1-punto-seguro-vestibulo` | punto seguro | 23, 19 | 1 × 1 | `P` | Reaparición mirando al norte. Área iluminada: `p1-vestibulo-descansillo`. Activo desde el inicio del piso ([P1-07](#111-preguntas-abiertas)) |
| `p1-puerta-principal` | lectura (bloqueo permanente) | 20, 21 | 2 × 1 | `M` | Se cierra tras Daniel al empezar. No se abre nunca. Sin señal de salida `G2`: no es una salida |
| `p1-nota-puerta` | inspección / lectura (cosecha palabras: [P1-20](#111-preguntas-abiertas)) | 20, 18 | 1 × 1 | `n` | Primera interacción. Está en la línea recta del inicio al arco |
| `p1-arco-vestibulo` | conexión (vano) | 19, 16 | 4 × 1 | `d` | `p1-vestibulo` ↔ `p1-sala-central` |
| `p1-vano-recepcion` | conexión (vano) | 13, 10 | 1 × 2 | `d` | `p1-sala-central` ↔ `p1-recepcion`. Entra directo al refugio, tras el mostrador |
| `p1-radio` | inspección / lectura (cosecha palabras: P1-20) | 25, 11 | 1 × 1 | `r` | Emite una fecha imposible. Accesible desde (24,11), (26,11), (25,10) y (25,12) |
| `p1-ascensor` | lectura (decoración) | 26, 6 | 2 × 1 | `E` | **Propuesta VS-09:** decorado fuera de servicio. Sólido; nunca es transición; panel apagado, sin `G2` ni `R2`; prioridad de decoración |
| `p1-puerta-tecnico` | bloqueo | 20, 6 | 2 × 1 | `L` | Requisito: `llave-mantenimiento`. Sin llave: pista corta (CU-04). Con llave: `Usar`, la llave se consume y la puerta queda abierta para siempre. Se usa desde (20,7)–(21,7) |
| `p1-senal-tecnico` | marca emisiva de salida | 20, 6 | 2 × 1 | — | Va sobre `p1-puerta-tecnico`. Pictograma: candado mientras está cerrada; flecha al abrirse |
| `p1-llave-mantenimiento` | recogible (objeto de misión) | 1, 10 | 1 × 1 | `k` | Sobre el escritorio de seguridad, en el lado del personal. Se recoge desde (2,10), (1,9) o (1,11) |
| `p1-lampara` | recogible (objeto de misión) | 16, 12 | 1 × 1 | `t` | Sobre una mesa baja propia, delante del sofá oeste de la zona de espera (V11-D3). Posición **propuesta** ([P1-24](#111-preguntas-abiertas)). Se recoge desde (15,12), (17,12) o (16,11) |
| `p1-pistas` | inspección (cosecha palabras) | **pendiente** | — | — | Buzones, reloj parado y los demás interactuables cotidianos del GDD §5. Cuáles, dónde y qué palabras cosecha cada uno: [P1-20](#111-preguntas-abiertas) |
| `p1-deduccion` | deducción (bitácora) | — | — | — | Frase con 2–3 huecos que entrega `no` (GDD §4.6, CU-03). Frase y palabras: [P1-21](#111-preguntas-abiertas) |
| `p1-escalera` | transición | 23, 1 | 2 × 2 | `^` | Destino: piso 2. Se usa desde (23,3)–(24,3). Requisito propuesto: deducción del piso fijada (`no`) ([P1-06](#111-preguntas-abiertas)); ¿también la lámpara? ([P1-19](#111-preguntas-abiertas)) |
| `p1-senal-escalera` | marca emisiva de salida | 23, 1 | 2 × 2 | — | Va sobre `p1-escalera`. Barras mientras falte el requisito; flecha cuando se cumple |
| `p1-vigia` | amenaza (Vigía) | 2, 8 | 1 × 1 | `1` | Aparece en el waypoint 1. Patrulla en [§7](#7-vigía) |
| `p1-luz-emergencia-recepcion` | luz (emergencia, con parpadeo) | 6, 6 | — | `!` | En el muro norte de recepción. Debe cubrir `p1-recepcion-personal` (el Vigía patrulla zonas iluminadas) |
| `p1-aplique-sala-oeste` | luz (ambiente) | 17, 6 | — | `a` | Muro norte de la sala central |
| `p1-aplique-sala-este` | luz (ambiente) | 24, 6 | — | `a` | Muro norte de la sala central |
| `p1-aplique-vestibulo` | luz (ambiente, punto seguro) | 24, 16 | — | `a` | Muro norte del vestíbulo, sobre el descansillo. No parpadea nunca |

## 7. Vigía

Encuentro real, el primero del juego (V11-D1, GDD §4.5): enseña a evitar. No es una presencia sugerida.

### 7.1 Patrulla

Bucle cerrado, **sentido horario**, alrededor del bloque de archivadores (`H`, x 4–6, y 10–12). Empieza en W1 y va hacia W2.

| Orden | Id | Tile (x, y) | Llega mirando | Espera | Mira durante la espera |
|---|---|---|---|---|---|
| 1 | `p1-vigia-w1` | 2, 8 | norte | no | — |
| 2 | `p1-vigia-w2` | 8, 8 | este | sí | este: hacia el mostrador y la abertura norte |
| 3 | `p1-vigia-w3` | 8, 14 | sur | no | — |
| 4 | `p1-vigia-w4` | 2, 14 | oeste | sí | norte: hacia la llave |

Tramos: W1→W2 por y = 8 (mira al este); W2→W3 por x = 8 (al sur); W3→W4 por y = 14 (al oeste); W4→W1 por x = 2 (al norte). La duración de las esperas, la velocidad, el rango y el cono van en `content/balance/enemies.json` (William).

### 7.2 Dónde se esconde o rodea el jugador

- **Refugio tras el mostrador** (`p1-recepcion-refugio`, x 11–12, y 10–12). El vano de la sala central entra directo aquí. Desde aquí la sala se ve entera (cabe en pantalla) y el jugador estudia la vuelta. Trazando líneas de centro a centro desde cada tile de la patrulla, el mostrador (x 10, y 9–13) corta todas. La fila y = 9 del lado del público queda en el límite de visión desde W2; por eso el refugio empieza en y = 10.
- **Dos aberturas** para pasar al lado del personal: norte (x 10–12, y 7–8) y sur (x 10–12, y 14–15). Son la ruta alternativa una de otra.
- **El bloque de archivadores** (x 4–6, y 10–12) corta la visión entre lados opuestos del bucle. Se rodea en sentido contrario al Vigía.
- **Franja de la llave** (x 2–3, y 9–13): tapada por el bloque mientras el Vigía baja por x = 8.
- **Salida de escape:** siempre el vano (13, 10–11), a 2 tiles del refugio.

Ventana prevista: el Vigía pasa W1 y va hacia el este. El jugador sale por la abertura sur, va al oeste por y = 15 y sube a (2,10). Recoge la llave mientras el bloque lo tapa (el Vigía baja por x = 8). Vuelve por el norte (y = 7) antes de que el Vigía llegue a W4 y mire al norte. Recorrido aproximado: 10 tiles hasta la llave y 10 de vuelta al refugio.

### 7.3 Requisitos para los valores de balance (cualitativos)

- Daniel es más rápido que el Vigía (narrativa: «figura lenta»).
- La vuelta deja al menos una ventana en la que Daniel recorre unos 10 tiles hasta la llave y otros 10 de vuelta sin entrar en el cono.
- Desde ninguna pose de la patrulla el cono alcanza `p1-recepcion-refugio`. Con el mostrador bloqueando la visión se cumple por geometría; si no bloquea, ver [P1-01](#111-preguntas-abiertas).
- El cono nunca alcanza la sala central a través del vano: el mostrador tapa la línea entre el lado del personal y (13, 10–11).
- La espera en W4 mirando al norte debe leerse como «vigila la llave»: el jugador ve hacia dónde mira (cono con borde discontinuo, visual-style §6).

### 7.4 Sin derrota encadenada (CU-06)

- El punto seguro (23,19) está en otra sala, con dos salas y muros entre él y la recepción. No hay línea de visión posible.
- **Propuesta:** el Vigía no sale de `p1-recepcion-personal`, tampoco cuando persigue ([P1-02](#111-preguntas-abiertas)). Así nunca llega al vano ni a la sala central.
- Tras el contacto, Daniel reaparece a 3 salas de distancia del Vigía (por recorrido). Esté donde esté el Vigía, el primer movimiento tras reaparecer es seguro.
- La defensa vuelve a 2 usos en el punto seguro (GDD §4.3).

## 8. Rutas

### 8.1 Ruta crítica

| Paso | Dónde (tiles) | Acción | Enseña |
|---|---|---|---|
| 1 | Inicio (20,20) | La puerta principal (20–21, 21) se cierra tras Daniel. Primer movimiento en < 2 s (GDD §9) | Moverse |
| 2 | Hacia (20,19) | `p1-nota-puerta` (20,18) entra en rango: `Leer`. Cosecha palabras (P1-20) | Interactuar, inspeccionar |
| 3 | Arco (19–22, 16) → (20–21, 7) | La señal de salida con candado está al fondo, en línea recta | Leer la salida |
| 4 | Frente a (20–21, 6) | `p1-puerta-tecnico` sin llave: pista corta, no cambia (CU-04) | Bloqueo |
| 5 | Junto a (16,12) | Recoger `p1-lampara` de la mesa baja `t`. Encenderla no tiene coste en este piso | Recoger un objeto; usar la lámpara |
| 6 | (14,10) → vano (13, 10–11) → refugio (11–12, 10–12) | Entrar en recepción y observar | Observar, esperar |
| 7 | Abertura sur (11,14) → (3..9, 15) → (2,10) | Recoger `p1-llave-mantenimiento` (1,10) | Rodear, cortar visión |
| 8 | (2,9) → (3..9, 7) → abertura norte (10–12, 7–8) → refugio → vano | Salir de recepción | Evitar al Vigía |
| 9 | Frente a (20–21, 6) | `Usar` llave: la puerta se abre, la señal pasa a flecha | Llave → bloqueo |
| 10 | (20–21, 5) → cuarto técnico | El cuarto está a oscuras: primer sitio donde la lámpara sirve | Usar la lámpara |
| 11 | Bitácora, en cualquier sala | Completar la deducción del piso con las palabras cosechadas → `NO` (CU-03). Qué pistas son obligatorias: P1-20 | Deducir |
| 12 | (23–24, 3) | `p1-escalera`: fundido y piso 2 (CU-07) | Cambiar de piso |

Opcional, en cualquier momento: `p1-radio` (25,11) y las demás pistas que no sean obligatorias (P1-20), `p1-ascensor` (26–27, 6), `p1-puerta-principal`. El orden de los pasos 2–5 y 11 es libre: las pistas se pueden inspeccionar y la deducción intentar en cualquier momento.

Duración estimada: unos 80 tiles a pie más lecturas, observación, 1–2 intentos con el Vigía, la cosecha y la deducción. La cosecha y la deducción no estaban en la estimación de la v0.1: se recalcula en H2. Encaja en 4–6 min si la velocidad de `player.json` ronda lo previsto; se confirma en H2. Si sale corto, se amplía la sala central en la spec, no en los datos.

### 8.2 Rutas alternativas

- Entrar y salir del lado del personal por la abertura norte o la sur, en cualquier combinación.
- Ir a recepción antes de probar la puerta: el paso 4 se salta y el bloqueo se aprende directamente con `Usar`.
- Empujar al Vigía (2 usos) si el jugador se queda sin salida: gana distancia, no lo elimina.

### 8.3 Comprobación de soft-lock

| Situación | Qué pasa | ¿Bloquea? |
|---|---|---|
| Recepción antes que la puerta | Llave en inventario; la puerta se abre a la primera | No |
| Escalera antes de deducir `NO` | Si se adopta P1-06: no sube y muestra el requisito narrativo (CU-07). La deducción se hace en la bitácora desde cualquier sala, y las pistas siguen en el piso | No |
| Banco incompleto al intentar la deducción | La deducción queda abierta sin castigo; todas las salas siguen accesibles para cosechar lo que falta | No |
| Subir sin la lámpara | Depende de P1-19 y P1-09: si la escalera no la exige y no se puede volver del piso 2, el piso 2 se juega sin lámpara | **Puede bloquear**: P1-19 |
| Contacto con el Vigía antes de recoger la llave | Reinicio en (23,19); la llave sigue en el escritorio | No |
| Contacto después de recoger la llave y antes de un punto seguro | Se conserva o vuelve al escritorio según P1-05. En los dos casos hay llave alcanzable | No |
| Intentar soltar la llave | No se puede: objeto crítico (GDD §4.3) | No |
| Inventario lleno | En el piso 1 entran la llave y la lámpara | No |
| Volver atrás | Todas las puertas siguen abiertas. `L` no se vuelve a cerrar. Se puede volver a cualquier sala | No |
| Recargar la página tras usar la llave sin pasar por un punto seguro | Inventario y estado de la puerta deben guardarse juntos ([P1-05](#111-preguntas-abiertas)). Si ambos vuelven atrás, la llave está en el escritorio | No, si el guardado es atómico |
| Daniel atrapado por un error de colisión | Menú: «Volver al último punto seguro» (GDD §4.1) | No |

## 9. Legibilidad

### 9.1 Pasos y anchuras

- Mínimo de visual-style §3: 1 tile (hitbox de Daniel 10 px, 3 px de holgura por lado). En este piso **todo paso obligatorio mide 2 tiles o más**: vanos, aberturas del mostrador, franjas alrededor del bloque, paso del cuarto técnico.
- Hueco de 1 tile sólo en (26, 10–12), entre la radio y el sofá: es un rincón, no un paso.

### 9.2 Encuadres

Todas las salas del piso 1 son menores que la vista de 640 × 360, así que cada una se ve entera:

| Punto clave | Sala | Tamaño con muros | ¿Cabe en 640 × 360? | Qué se ve a la vez |
|---|---|---|---|---|
| Puerta bloqueada | `p1-sala-central` | 512 × 352 | Sí | Puerta y señal, ascensor, radio, lámpara (`t`), vano de recepción, arco |
| Encuentro con el Vigía | `p1-recepcion` | 448 × 352 | Sí | Vigía, toda su vuelta, llave, refugio, vano de escape |
| Escalera | `p1-tecnico` | 320 × 224 | Sí | Escalera y su señal, puerta de vuelta |
| Inicio y punto seguro | `p1-vestibulo` | 384 × 192 | Sí | Inicio, nota, punto seguro, arco |

- **VS-03 (sólo se señala):** como ninguna sala llena la vista, la cámara no se desplaza en este piso. Con la propuesta de VS-03, cada sala se centra con relleno `N0`. Falta confirmar que eso cumple R-03 AC-02.
- **Cámara y vanos:** el layout supone que desde la sala central no se ve la recepción. Por eso el vano entra al refugio, fuera de la vuelta del Vigía ([P1-12](#111-preguntas-abiertas)).

### 9.3 Salida y elementos críticos

- **Salida:** la señal emisiva de `p1-puerta-tecnico` se ve desde toda la sala central y está en línea recta desde el arco. En el cuarto técnico, la de la escalera es emisiva y no depende de la luz. Las dos cambian de pictograma (candado o barras → flecha), no sólo de color.
- **Falsas salidas:** la puerta principal y el ascensor no llevan `G2`.
- **Oscuridad del cuarto técnico:** ya no hay nada que recoger en el suelo. La escalera es emisiva y se ve sin luz. Sin la lámpara encendida, el halo de `light.json` debe bastar para ver las colisiones próximas (GDD §4.4); si no llega, el cuarto necesita una luz tenue.
- **Sombras falsas (V11-D1):** nunca causan derrota ni tapan la lectura del Vigía, de su cono o de la salida. Su ubicación es [P1-22](#111-preguntas-abiertas).
- **Parpadeo:** sólo la luz de emergencia de recepción. El vestíbulo (punto seguro) nunca parpadea. El visor del Vigía es marca emisiva y no se apaga con el parpadeo (visual-style §4, §6).
- **Prioridad de interacción:** no hay dos interactuables obligatorios a menos de 3 tiles entre sí. En el inicio, la puerta principal (decoración) y la nota quedan cerca; gana la nota por prioridad (GDD §4.2).

### 9.4 Controles táctiles sobre el mundo

Cálculo propio para el caso más justo de visual-style §8.2 (533 × 300 px CSS, ×2,5, vista de 640 × 360, sala centrada según la propuesta de VS-03). Hay que verificarlo con el overlay de W1.3.

| Sala | Stick en reposo | `Interactuar` | Empuje | Iconos sup. der. | Objetivo sup. izq. (transitorio) |
|---|---|---|---|---|---|
| Recepción | Suelo (1–2, 11–15) y muro | Muro y (12, 12–14) | Abertura sur (9–11, 14–15) | Abertura norte (10–12, 7–8) | Muro norte, luz y fila 7 (0–6, 6–7) |
| Sala central | Borde inferior del vano (13,11) y sofás (15–16, 13) | Sofá y suelo (26–27, 12–14) | Suelo (23–25, 14–15) | Aplique, ascensor y maceta (24–27, 6–8) | Parte izquierda de la puerta (20,6), si la placa llega a 240 px CSS |
| Técnico | Muro oeste y borde de la estantería (17, 4–5) | — | Muros | Muros | — |
| Vestíbulo | Suelo (16, 19–20) y muro | Muro | Borde inferior | — | — |

- Ningún interactuable obligatorio (`k`, `n`, `t`, `L`, `^`) ni el punto seguro quedan bajo un control persistente. La mesa `t` (16,12) queda junto a la zona del stick en reposo de la sala central (sofás 15–16, 13): hay que comprobarlo con el overlay ([P1-24](#111-preguntas-abiertas)). La llave (1,10) queda a unos 26 px lógicos del borde del stick en reposo.
- Donde Daniel pasa bajo un control (aberturas de recepción), se aplica la regla de visual-style §8.2: el control baja de opacidad.
- La placa del objetivo, si aparece al entrar en la sala central, tapa medio tile de la puerta marcada durante su tiempo en pantalla. Es transitoria; se revisa en `ui.md` (M2.1).

## 10. Textos (sólo ids e intención)

Los textos finales son M2.4 y pasan por [`anti-slop-game`](../../../.agents/skills/anti-slop-game/SKILL.md). El formato de id depende del esquema W2.2; estos son provisionales. Los verbos del prompt los fija `ui.md` (M2.1), enlazados a `action.interact`.

| Id | Entidad | Intención |
|---|---|---|
| `p1.nota.puerta` | `p1-nota-puerta` | La nota que espera a Daniel. La frase está fijada en narrative.md; M2.4 sólo la revisa |
| `p1.radio.fecha` | `p1-radio` | La radio da una fecha que no puede ser. Qué fecha: M2.4. Debe leerse en pantalla, no sólo oírse |
| `p1.puerta-principal.cerrada` | `p1-puerta-principal` | No abre desde dentro. Sin dar a entender que alguna llave la abre |
| `p1.ascensor.fuera-de-servicio` | `p1-ascensor` | Sin corriente. Descarta el ascensor como ruta |
| `p1.puerta-tecnico.bloqueada` | `p1-puerta-tecnico` | Pista corta de CU-04: nombra lo que falta, sin instrucciones de control |
| `p1.llave.descripcion` | `p1-llave-mantenimiento` | Una línea en el inventario con un detalle concreto de la llave |
| `p1.lampara.descripcion` | `p1-lampara` | Una línea en el inventario con un detalle concreto de la lámpara |
| `p1.pista.*` | `p1-pistas` | Un texto por pista inspeccionable, con las palabras que cosecha resaltadas. Contenido: P1-20 |
| `p1.deduccion.frase` | `p1-deduccion` | La frase con huecos sobre el incidente del piso. Contenido: P1-21 |
| `deduccion.cerca` | componente de deducción | Texto de «Cerca» (GDD §4.6). Común a todos los pisos |
| `p1.escalera.requisito` | `p1-escalera` | Sólo si se adopta P1-06: requerimiento narrativo, nunca un error técnico (CU-07) |
| `p1.objetivo.escalera` | bitácora | Objetivo al empezar: llegar a la escalera |
| `p1.objetivo.llave` | bitácora | Objetivo tras encontrar la puerta cerrada, si el objetivo cambia ([P1-15](#111-preguntas-abiertas)) |
| `palabra.no` | `p1-deduccion` | La palabra-pista que entrega la deducción del piso, para la bitácora y el tablero final |

## 11. Preguntas abiertas y contradicciones

### 11.1 Preguntas abiertas

| Id | Pregunta | Para | Antes de |
|---|---|---|---|
| P1-01 | **Visión y mobiliario.** ¿Qué bloquea la visión del Vigía? Propuesta: `#`, `=`, `H`, `o`, puertas cerradas sí; `s`, `p`, `r`, `k`, `t` no. Si el mostrador no bloquea, se cambia `=` por `H` en los datos | William | R-05 |
| P1-02 | **Correa del Vigía.** ¿Se queda siempre en `p1-recepcion-personal` (x 1–9, y 7–15), también al perseguir? El layout lo supone | William | R-05 |
| P1-03 | **¿Qué hace al ver a Daniel?** narrative.md dice que «se detiene»; GDD CU-06 habla de contacto y reinicio, así que se acerca. Ver [C1](#112-contradicciones-entre-fuentes) | William + Mario | R-05 |
| P1-04 | **Vigía tras el reinicio.** ¿Vuelve a W1 o sigue donde estaba? Las dos opciones son seguras en este piso; hay que fijarla | William | R-05 |
| P1-05 | **Llave tras el contacto o al recargar.** ¿Se conserva si aún no se pasó por un punto seguro? CU-05 dice «objetos ya guardados». Las dos opciones evitan el soft-lock si inventario y estado del mundo se guardan juntos | William | R-05 / R-06 |
| P1-06 | **Requisito de la escalera.** Propuesta: la escalera exige la deducción del piso fijada (`no`). GDD §4.2 ya dice que la transición «valida progreso (incl. deducción del piso)»; si se puede subir sin ella, el tablero del piso 5 queda incompleto. ¿Se adopta como regla para todos los pisos? | William | R-04 / R-06 |
| P1-07 | **Punto seguro.** ¿Se activa al pisar su área o al interactuar? GDD §4.2 lo lista como interactuable. Propuesta: el del vestíbulo está activo desde el inicio | William | R-05 |
| P1-08 | **Defensa en el piso 1.** ¿Daniel tiene el empuje desde el inicio? El GDD no dice cuándo se obtiene | William + Mario | R-05 |
| P1-09 | **Volver del piso 2 al 1.** ¿Se puede? Si sí, propuesta de llegada: (23,3) mirando al sur | William | R-06 |
| P1-10 | **VS-03.** Las cuatro salas son menores que la vista: cámara fija por sala en todo el piso. Confirmar presentación (centrar + `N0`) | William + QA | R-03 |
| P1-11 | **VS-09.** Propuesta: el ascensor es decorado fuera de servicio, sólido, lectura de baja prioridad, sin `G2`. ¿Vale para los demás pisos donde aparezca? | Mario (con William) | R-06 |
| P1-12 | **Cámara en vanos.** ¿Se ve algo de la sala vecina al cruzar un vano (transición suave, GDD §4.1)? Si se ve, el refugio sigue valiendo, pero conviene saberlo | William | R-03 |
| P1-13 | **Evento de inicio.** ¿Cómo se representa en datos que la puerta principal se cierra al empezar? No debe retrasar el primer movimiento (< 2 s) | William | R-06 |
| P1-14 | **Rango de interacción.** Las posiciones suponen que se interactúa desde un tile vecino (también en diagonal). Confirmar con el valor por tipo | William | R-04 |
| P1-15 | **Objetivo.** ¿Cambia el objetivo al encontrar la puerta cerrada? Afecta a `p1.objetivo.llave` | Mario + William | M2.1 / R-04 |
| P1-16 | **Radio.** ¿Suena al acercarse o sólo al interactuar? El texto tiene que estar en pantalla en ambos casos (GDD §7) | Mario + William | R-05 |
| P1-17 | **Resuelta por la v1.1 (2026-12-08):** la palabra no está pintada ni se recoge; se deduce en la bitácora (GDD §4.6, CU-03) | — | Cerrada |
| P1-18 | **Cara de los muros.** Con muros de 1 tile, ¿la cara frontal se dibuja dentro del propio tile o necesita una fila más? Afecta a la hoja de tiles, no a la colisión | William (visual-style) | Hoja de tiles |
| P1-19 | **Lámpara y escalera.** ¿La escalera exige también llevar la lámpara? Si no la exige y no se puede volver del piso 2 (P1-09), el piso 2 queda sin lámpara | William + Mario | R-04 |
| P1-20 | **Pistas del piso.** Cuáles hay además de la nota y la radio (el GDD nombra buzones y reloj), dónde van, qué palabras cosecha cada una y cuáles son obligatorias para la deducción | William | R-04 |
| P1-21 | **Deducción del piso 1.** La frase con 2–3 huecos, la palabra correcta de cada hueco y las palabras del banco. Sin esto R-04 no puede cerrar su deducción completa | William | R-04 |
| P1-22 | **Sombras falsas del piso 1.** En qué salas y con qué objetos. Nunca causan derrota | William | R-05 |
| P1-23 | **Resuelta (V11-D7, 2026-12-08):** en el piso 1, encender la lámpara no cambia lo que ve el Vigía; la lámpara lo atrae desde el piso 3. La patrulla y las ventanas de §7 no dependen de la lámpara | — | Cerrada |
| P1-24 | **Posición de la mesa `t`.** Propuesta (16,12), delante del sofá oeste. Hay que comprobar con el overlay que no queda bajo el stick en reposo (§9.4). Si se adopta la fila extra de muro de P1-18 (VS-19, en la PR #5), todas las coordenadas de y se desplazan y la mesa con ellas | William | R-04 |

**Qué necesita el esquema de nivel (W1.1) para representar este piso:**

1. Rejilla: ancho, alto, tamaño de tile (16) y filas, más un mapa carácter → tipo de tile con `solid` y `blocksVision`.
2. Un tipo «exterior» (`X`) que no se dibuja y no pertenece a ninguna sala.
3. Salas con rectángulo interior, rectángulo de cámara, perfil de luz y lista de conexiones (vanos con sus tiles).
4. Subzonas con id y rectángulo, referenciables desde un enemigo (correa) o un punto seguro (área).
5. Entidades con `id`, `tipo`, tile ancla, tamaño en tiles (2 × 1, 1 × 2, 2 × 2), orientación, estado inicial, requisitos (objeto y/o deducción fijada), resultado e ids de texto (GDD §4.2).
6. Entidades que viven sobre un tile sólido (`k`, `r`, `t`) y otras sobre suelo (`n`).
7. Marcas emisivas asociadas a una entidad, con pictograma por estado.
8. Enemigo: tipo, aparición, waypoints ordenados, modo (bucle o ida y vuelta), esperas por waypoint con orientación, y referencias a `enemies.json` para velocidad, visión y duraciones.
9. Luces: id, tipo (`ambient | emergency`, R-03), tile y referencia a `light.json`.
10. Punto seguro: tile de reaparición, orientación y área.
11. Inicio del jugador y transición: piso destino y punto de entrada en el destino.
12. Un evento de inicio de piso (puerta que se cierra), si P1-13 lo pide.
13. Interactuables de inspección con la lista de palabras que cosecha cada uno, y la deducción del piso con el contrato del componente de deducción (R-04, GDD §4.6).

### 11.2 Contradicciones entre fuentes

| Id | Fuentes | Contradicción | Cómo queda aquí |
|---|---|---|---|
| C1 | narrative.md (criaturas) / GDD CU-06, §4.5 | El Vigía «se detiene cuando ve a Daniel» frente a «contacto: reinicio» | Abierta: P1-03 |
| C2 | Referencias / GDD §4.3 | Las referencias ponen la llave dentro del cuarto de mantenimiento; el GDD dice que la llave abre el cuarto técnico | Gana el GDD: la llave está en recepción y abre el cuarto técnico |
| C3 | Referencias / GDD §5 | Las referencias añaden baños, sala de juntas, seguridad y administración; el GDD pide sala central, recepción y cuarto técnico | Gana el GDD. Seguridad y administración se integran en el lado del personal de recepción; baños y sala de juntas no entran |
| C4 | Referencias / GDD, narrative.md | Las referencias usan el ascensor para subir; GDD y narrativa usan escaleras | Ascensor decorativo (P1-11, VS-09) |
| C5 | Referencias / CU-03 | `NO` pintado en una pared de la sala de juntas frente a objeto recogible que desaparece | Superada por la v1.1: `NO` se deduce en la bitácora (CU-03, P1-17) |
| C6 | Referencias / visual-style §1, AGENTS.md | Título antiguo | No aplica: el juego es Umbral. El tile de 32 px de las referencias coincide con visual-style v0.3 |
| C7 | visual-style §8.2 | Con la escala de la v0.2, el caso «533 × 300 CSS, ×5, DPR 3» daba ×4 y no ×5 | Resuelta en la v0.3: el mismo viewport da ×2,5 (1599 / 640), que es lo que dice §8.2 |
