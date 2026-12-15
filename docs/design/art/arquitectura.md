# Arte: arquitectura y kit del piso 1

> **Estado:** v0, ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas que usa:** `assets/source/refs/arquitectura/lobby-albedo-plano.jpg` (construcción sin luz pintada), `assets/source/refs/identidad/lobby-luz.jpg` y `assets/source/refs/pisos/piso-1-lobby.jpg` (atmósfera, densidad).
> **Base:** [visual-style.md](../visual-style.md) §1 (tile 32 px), §3 («Muros en vista ¾», sin validar en motor), §5 (paleta, reglas de píxel), §7 (contraste). No se repite.
> **Defectos de las referencias** (ascensor, entrada acristalada en diagonal): [LOCK.md](../../../assets/source/refs/LOCK.md), «No vale para». Todo va a rejilla ortogonal de 32 px; props en subcuadrícula de 16 px.
> **Todo asset va con luz plana** (visual-style §3): sin ámbar pintado ni sombras proyectadas.

## 1. Construcción de muros

| Elemento | Dibujo | Tamaño | Colores | Colisión |
|---|---|---|---|---|
| Muro norte, cara | Frente del muro, con junta y desgaste | 32 × 48 por tile | `N3` base, `N2` juntas, `N4` brillo | Las dos filas de tile que ocupa cara + remate (64 px) |
| Muro norte, remate (tapa) | Borde superior en bloque | 32 × 16 por tile, encima de la cara | `N6`, filo `N7`, línea inferior `N2` | Incluida en las dos filas |
| Línea de contacto | Línea oscura entre cara y suelo | 1 px | `N0` | — |
| Muro lateral y sur | Sólo tapa | 16 px de grosor visual, tile completo de colisión | `N6`, `N7` | Tile completo |
| Esquina exterior | Remate que gira, sin cara | 16 × 16 | `N6`, `N7` | Tile completo |
| Esquina interior | Cara de un muro termina contra la tapa del otro | 32 × 64 (cara 48 + remate 16) | cara `N3`, tapa `N6` | Tile completo |

- Un muro se lee en **tres franjas**: tapa (`N6`), cara (`N3`) y línea de contacto (`N0`) sobre el suelo. Es el par medido de visual-style §7.2 (3,7:1 tapa/cara).
- La tapa de un muro sur pasa por encima de Daniel cuando él está detrás: aplica la regla de oclusión `N7`.
- Un muro nunca termina en un borde plano sin tapa: siempre hay remate.

## 2. Aberturas

| Elemento | Tamaño | Estados | Lectura |
|---|---|---|---|
| Puerta, cerrada | 32 × 48, entera dentro de la cara (no invade el remate; VS-19) | cerrada, abierta, bloqueada (pomo con marca) | Marco `W1`, hoja `W2`/`W1`, pomo `W3`; ancho de 1 tile |
| Puerta, abierta | 32 × 48 | hoja girada, hueco `N0`/`N1` dentro | El hueco oscuro es la señal de «pasa» |
| Ventana | 32 × 16 dentro de la cara de 48, sobre el zócalo y bajo el remate | cristal entero / roto | Marco `N6`, vidrio `N2` con raya `N7`. No deja pasar luz (el motor la pone) |
| Reja (piso 3 y 4) | 32 × 32 | — | Barras `N5` sobre `N1` |
| Escalera (enlace entre pisos) | 64 × 48 (2 tiles de ancho; propuesta) | cerrada (barras), abierta (peldaños) | Hueco enmarcado con peldaños; marco `N6`; única conexión entre pisos |

- Las puertas y la escalera se leen por su **hueco**: una puerta abierta es una mancha más oscura que la pared; una cerrada es un panel `W1`/`W2`.
- La señal de salida (`G1` carcasa, `G2` pictograma, emisiva) va sobre el marco de la escalera habilitada; con barras o candado si está cerrada (visual-style §7.3).
- El ascensor no se dibuja (LOCK.md, «Por decidir» 2).

## 3. Kit del piso 1 (propuesta, 32 px)

| ID | Pieza | Tamaño | Variantes |
|---|---|---|---|
| `floor_base` | Suelo de baldosa pequeña de 16 px: cuatro baldosas (2 × 2) por tile, como en visual-style §5.2 y en las hojas de arte fuente | 32 × 32 | 4 (limpia, grieta, mancha, papeles) |
| `floor_dark` | Suelo de pasillo y cuartos | 32 × 32 | 2 |
| `wall_n_face` | Cara norte | 32 × 48 | 4 (lisa, panel, grieta, cartel) |
| `wall_cap` | Remate | 32 × 16 | 3 |
| `wall_corner_o`, `wall_corner_i` | Esquinas | 16 × 16 y 32 × 64 | 1 por orientación |
| `door_closed`, `door_open` | Puerta | 32 × 48 | 2 (lobby, cuarto técnico) |
| `window` | Ventana | 32 × 16 | 2 |
| `stairs_n` | Escalera | 64 × 48 | cerrada / abierta |
| `desk_curve` | Mostrador de recepción | 128 × 48 | 1 (cuatro tramos de 32 × 48) |
| `sofa`, `table_low`, `plant` | Mobiliario | 64 × 32, 48 × 32, 16 × 32 | 2 de sofá (con desgaste) |
| `board_cork`, `sign_wall` | Tablón y letrero | 48 × 32, 48 × 16 | 1 |
| `pillar` | Columna | 32 × 48 | 1 |

- Piso 1 (acentos de visual-style §5.2): burdeos `#7A2E2A` en tapicería, `#A37B52` en mostrador, `#2F8A8C` en monitores.

## 4. Costuras, densidad y desgaste

- **Costura:** los bordes de tile repiten sus 2 px de borde; nunca hay un píxel de otro tono en la unión (comprobar a ×4).
- Las variantes se alternan por plantilla fija en datos; sin tres iguales seguidas ni patrón de damero evidente.
- **Densidad:** ≤ 1 detalle (grieta, mancha, cartel) por cada 2 tiles de pared visible; los suelos de paso mantienen su valor `N5` (nada de ruido que oculte el contorno de Daniel).
- **Desgaste:** concentrado en esquinas, zócalos y bajo las puertas; el centro del pasillo queda más limpio.
- Tramado sólo en superficies grandes; sin degradados suaves dentro de un tile (visual-style §3).

## 5. Sólidos legibles a ≤ 3 tiles en la oscuridad

| Elemento | Qué se ve con luz ambiente mínima |
|---|---|
| Muros | Tapa `N6` como forma tenue y línea `N0` |
| Mostrador, sofás, columnas | Borde superior `N7` de 1 px y base oscura |
| Huecos y escalera | Marco `N6` y hueco más oscuro que la pared |
| Puertas | Dintel `W1` y pomo `W3` |
| Escaleras de salida | Señal emisiva `G2` |

- Lo que bloquea muestra su base con `N0` y su filo con `N7`; lo que no bloquea (cuadros, carteles) no tiene filo.

## Lista de comprobación para críticos

1. Cada muro norte muestra cara de 48 px, remate de 16 px y línea `N0` abajo.
2. No hay muro sin remate ni esquina sin tapa.
3. Las puertas miden 32 × 48 y su estado (abierta o cerrada) se lee por el hueco.
4. La escalera es el único enlace entre pisos y no hay ascensor.
5. Ningún tile tiene luz ámbar pintada.
6. En una captura a ×4 no hay costuras visibles entre variantes del mismo suelo.
7. A 3 tiles de Daniel se ven la tapa, la cara y la línea de contacto.
8. Los props bloqueantes tienen filo `N7`; los decorativos no.
9. Todo píxel pertenece a la paleta.
10. No hay diagonales ni elementos fuera de la rejilla de 16 px.

## Preguntas abiertas

| ID | Pregunta |
|---|---|
| ART-R1 | Baldosa del piso 1: queda en 16 px (2 × 2 por tile). En las referencias fijadas la baldosa mide entre 0,4 y 0,6 de la altura de Daniel; 16 px da 0,35 y 32 px daría 0,7. Se revisa con la primera captura del motor. |
| ART-R0 | Cara de 48 px + remate 16 px (dos tiles): propuesta [VS-19](../visual-style.md#10-preguntas-abiertas); valores en `content/balance/display.json`. Cuesta una fila de suelo por muro norte. |
| ART-R2 | Escalera de 64 × 48: ¿ancho de 1 o 2 tiles? Medida a cerrar con el layout del piso (M1.2). |
| ART-R3 | Esquinas interiores y exteriores: validar en motor (visual-style §9). |
| ART-R4 | Ventanas: ¿dejan pasar luz de luna al piso 1? Falta regla en `luz-y-efectos.md`. |
| ART-R5 | Muros con puerta en la pared lateral o sur: ¿puerta de tapa sola? No definido. |
