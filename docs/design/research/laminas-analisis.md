# Análisis de las láminas de referencia (piso 1, 3, 4 y 5)

Fuente: cinco láminas en `docs/design/references/*.png` (1536x1024 cada una). Recortes en `artifacts/refs/<piso>/` (carpeta excluida de git). Medición con los scripts desechables de `artifacts/tools/` (`analyze.mjs`, `daniel.mjs`, `crop.sh`; resultados en `result.json`). No hay lámina del piso 2.

## 0. Advertencia: son imágenes de IA, no píxel art de rejilla

Las láminas son imágenes generadas con aspecto de píxel art, reescaladas y suavizadas. Evidencia medida sobre `nivel.png`:

| Medida | 1a | 1b | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Tramos horizontales de 1 px (ruido y antialias) | 55,2 % | 54,5 % | 54,5 % | 54,9 % | 53,5 % |
| Tramos de 2 px | 12,8 % | 13,3 % | 14,3 % | 14,7 % | 17,2 % |
| Tramos >= 5 px (superficies planas) | 23,4 % | 23,5 % | 22,3 % | 18,7 % | 17,2 % |
| Moda / mediana del tramo | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 |
| Concentración de bordes por fase (k=2..8; 1,0 = sin rejilla, k = rejilla perfecta) | 1,02-1,11 | 1,00-1,08 | 1,01-1,06 | 1,02-1,09 | 1,02-1,05 |

Consecuencias:
- No existe un píxel de arte único: la moda 1 es ruido de reescalado, no un píxel de 1 px. Los bordes no se alinean con ninguna rejilla (concentración <= 1,11).
- La ventana de autocorrelación para detalles pequeños da 2 px en casi todas las láminas, y el patrón de cuadrícula del suelo da 12-13 px. Es decir, hay al menos dos "tamaños" mezclados (detalle y celda de suelo) y varían de una lámina a otra.
- El tamaño de píxel y de tesela de las láminas no se puede copiar: sirven de referencia de paleta, iluminación, composición y vocabulario de props. La escala real (tesela de 32 px declarada en las propias láminas) debe fijarla la guía de estilo.
- Los recortes de Daniel, props y tilesets son ilustraciones (con contorno claro y brillo anaranjado alrededor), no sprites exportables.

## 1. Datos por piso

Método de color: mediana de corte a k=24 sobre `nivel.png` (cada segundo píxel), con cuota recalculada por centroide más cercano. Luminancia = 0,2126 R + 0,7152 G + 0,0722 B sobre sRGB sin linealizar. "Luces" = píxeles con luminancia > 55 % y R > B + 25.

### 1.1 Cifras globales del mapa (`nivel.png`)

| Piso | Tamaño recorte | Píxeles lum. < 12 % | Luminancia media | Cuota de luces cálidas | Teselas estimadas (ver 1.5) |
|---|---|---|---|---|---|
| 1a | 868x440 | 33,4 % | 25,8 % | 10,4 % | aprox. 33 x 17 (celdas de 13 px: 67 x 34) |
| 1b | 868x440 | 33,1 % | 25,2 % | 10,0 % | aprox. 33 x 17 (misma medida) |
| 3 | 835x438 | 39,5 % | 20,8 % | 4,8 % | no fiable |
| 4 | 862x438 | 40,0 % | 21,3 % | 5,9 % | no fiable |
| 5 | 862x450 | 34,3 % | 22,6 % | 6,8 % | no fiable |

### 1.2 Paleta de las muestras (`paleta.png`, centro de cada muestra, 5 columnas)

**Piso 1a**

| Fila | Muestras |
|---|---|
| Estructura / Entorno | #7f6d64 #85857d #5d7484 #73615a #63626f |
| Iluminación | #eca054 #fdf1a8 #f3ad6c #6f5239 #41372e |
| Corporativo / Oficina | #ba6d38 #a65037 #1ab3bd #0d7b8e #103644 |
| Señalización / Riesgo | #723029 #67444d #624c62 #4f3955 #56222a |

**Piso 1b** (misma estructura, valores casi idénticos)

| Fila | Muestras |
|---|---|
| Estructura / Entorno | #827169 #84847e #607380 #6f605b #615f6b |
| Iluminación | #eba157 #fdf1ab #eeae70 #6e513a #3f362e |
| Corporativo / Oficina | #bc6e3b #a65541 #28b1bc #177689 #143341 |
| Señalización / Riesgo | #71302a #66434e #624a63 #533955 #58242e |

**Piso 3**

| Fila | Muestras |
|---|---|
| Estructura / Hormigón | #a99888 #777572 #6b7b86 #695a54 #5f5a62 |
| Maquinaria / Tuberías | #e2ab6b #8c6a4b #916d4d #514233 #342f28 |
| Agua / Humedad | #bcbc8c #587a6c #1e6778 #08576c #09303d |
| Señalización / Riesgo | #c86e2f #bd5a35 #9d4f45 #5c3646 #522327 |

**Piso 4**

| Fila | Muestras |
|---|---|
| Estructura / Concreto | #a28d84 #797473 #5f6f7c #625a5f #57515b |
| Fuego / Calor | #ea8434 #fcd57b #e97a32 #c94f25 #40261e |
| Hollín / Quemado | #3c2a21 #794d33 #855e46 #272121 #14151a |
| Escombros / Daño | #272d32 #5f5f5c #273138 #243d4b #0c1b25 |
| Señalización / Peligro | #d6692c #db5e2d #d5542d #73282c #521b1f |

**Piso 5**

| Fila | Muestras |
|---|---|
| Hormigón / Asfalto | #9b8a86 #66656d #5d5958 #646071 #444659 |
| Metal / Técnico | #e2be87 #9f8a79 #876957 #58473f #2f2826 |
| Luz / Advertencia | #f6ab56 #ce703b #c36439 #874634 #4d3131 |
| Noche / Cielo | #528fa7 #427691 #366484 #294a66 #182532 |
| Narrativo / Ana | #c24e4d #89536c #7f475e #60374e #562631 |

Nota: las muestras de la lámina no coinciden exactamente con lo que hay dibujado en el mapa (p. ej. el mapa del piso 1 casi no contiene el cian #1ab3bd salvo en monitores). La paleta de la lámina es indicativa; el mapa es lo que se ve.

### 1.3 Colores dominantes del mapa (k=24, primeros 12 por cuota)

| Piso | Colores (hex cuota %) |
|---|---|
| 1a | #050407 12,4; #5b2d16 8,2; #121116 8,0; #110b0c 7,2; #794223 6,0; #5d4031 5,7; #322017 5,6; #2a180c 4,6; #2b2220 4,1; #8c4823 4,0; #a05b2a 3,6; #3e3335 3,5 |
| 1b | #060507 14,2; #141316 10,3; #502f1e 7,1; #2f2018 7,0; #1e140d 6,1; #5d4841 4,9; #805840 4,5; #6c4629 4,4; #2a2321 4,3; #b5794f 3,7; #3a3232 3,6; #61341d 3,6 |
| 3 | #060507 11,0; #0d0b0c 10,9; #171516 7,9; #39261b 7,1; #453b36 6,9; #24211d 6,5; #1b120e 6,3; #694a35 5,5; #623d22 4,5; #7d5b3d 3,7; #472a1a 3,6; #964c1a 3,3 |
| 4 | #040508 13,3; #120c0c 12,7; #201412 10,0; #2c1d17 8,0; #4c2513 6,9; #4e3529 6,4; #36261f 5,8; #62351f 4,8; #724d3a 4,1; #7f4a27 3,0; #743618 2,8; #a8541a 2,6 |
| 5 | #0f1019 13,2; #09070a 12,0; #211d20 10,2; #3e2720 7,1; #1d2231 6,3; #3f3743 4,7; #523e44 4,5; #272b39 4,2; #533022 3,8; #8a5c3b 3,5; #bc652c 3,3; #645458 3,2 |

Colores de acento (resto de los 24, por piso): 1a/1b ámbar #f3a11c, #f8bb5c, #fadf9e, naranja #dc701d; 3 ámbar #d48116, #ddaa60, #e9d6b2, teal #1a615c, #1d342f; 4 naranja fuego #d75e0b, #ea7b10, #f8a40f, #faedc8; 5 azul #1d2231, #29415e, rojo #a0372a, ámbar #fac06c, #e59733, #f1d8ae.

### 1.4 Colores de luz más cálidos y brillantes (k=5 sobre píxeles luminosos)

| Piso | Luces (hex, % del mapa) |
|---|---|
| 1a | #f3b026 2,6; #e88928 2,6; #e7a653 2,6; #eccc8b 1,3; #f0bb66 1,3 |
| 1b | #f0b339 2,5; #e3b781 2,5; #df8b34 2,5; #eaac64 1,25; #c98b63 1,25 |
| 3 | #f8af1c 1,2; #e1c28e 1,2; #d89236 1,2; #edbb67 0,6; #c19766 0,6 |
| 4 | #f8b01c 1,5; #ecc483 1,5; #ee8817 1,5; #f3ba54 0,7; #d58e53 0,7 |
| 5 | #f4b23e 1,7; #e18b39 1,7; #e2a272 1,7; #fcca74 0,85; #f9d89c 0,85 |

Constante: la luz principal está en #f3b026-#f8b01c (ámbar saturado) y los núcleos de lámpara en #fadf9e-#fdf1a8. Las cuotas del k=5 son mitades por la propia mediana de corte, así que sólo valen como orden de magnitud.

### 1.5 Tamaño de píxel de arte y teselas

Autocorrelación de los perfiles de gradiente por columna y por fila (lag con mayor correlación):

| Piso | Detalle (lag 2-12) X / Y | Suelo (lag 20-60) X / Y |
|---|---|---|
| 1a | 12 (0,25) y 2 (0,25) / 12 (0,22) | 26 (0,14) / 26 (0,29), 39 y 52 casi iguales |
| 1b | 2 (0,24) y 12 (0,19) / 12 (0,29) | 41 (0,13) y 27 / 26 (0,41), 39 (0,37), 52 (0,28) |
| 3 | 2 (0,28) / 12 (0,25) | 40 (0,17) y 27 / 38 (0,23) y 26 |
| 4 | 11 (0,36) / 10 (0,26) | 49 / 35 y 46 (correlaciones de 0,09 a 0,13, sin pico claro) |
| 5 | 2 (0,33) / 2 (0,46) | 46 / 22 (0,38) |

Lectura:
- Piso 1 (ambas láminas): la cuadrícula visible del suelo tiene celdas de aprox. 13 px (confirmado a ojo con ampliación x4); los picos en 26, 39 y 52 son múltiplos de 13. Con tesela = 2 celdas (26 px): aprox. 33 x 17 teselas en el recorte de 868x440. Si la tesela fuera la celda: 67 x 34.
- La lectura "13 px de celda de suelo" y "2 px de detalle" implica que, a la escala de la lámina, una celda de suelo equivale a unos 6 píxeles de detalle. Es una cifra de orden de magnitud, no una rejilla real.
- Pisos 3, 4 y 5: no hay pico fiable (correlaciones < 0,15 en 3 y 4; en 5 el pico de 22 en Y es coherente con celdas de 11 px, pero en X no se repite). No se estima nº de teselas.
- Proporción: los recortes de nivel miden aprox. 1,9 : 1, no 16:9, así que no equivalen a una pantalla de 1280x720.

## 2. Comparación entre pisos

### 2.1 Constante

| Elemento | Valor medido |
|---|---|
| Tono más oscuro / contorno | #040508-#060507 (negro azulado), entre 11 % y 14 % del mapa en los cinco |
| Segundo y tercer oscuro | #0d0b0c-#141316 y #121116-#171516 |
| Oscuridad total (< 12 % de luminancia) | 33-40 % del mapa; luminancia media 21-26 % |
| Luz de lámpara | #f3b026-#f8b01c; núcleo #fadf9e-#fdf1a8; halo #e88928-#df8b34 |
| Madera / suelo cálido | #5b2d16, #794223, #8c4823 (marrones del 1 al 5; en el piso 5 menos cuota) |
| Motivo de suelo | cuadrícula de losetas pequeñas (celda aprox. 13 px) con junta oscura; patrón en 1, 3, 4 y en el recorte de materiales del 5 |
| Encuadre de muros | borde de bloques claros #ae9d86 / #85857d con interior oscuro |
| Rojo de señal | #56222a / #723029 en manchas y señales; #a0372a en cartelería |
| Estructura de las muestras | cinco columnas por fila; fila 1 siempre gris azulado desaturado (#5d7484-#85857d) |
| Daniel | contorno muy oscuro #25150c-#26180f, chaqueta marrón #52341c-#7c481d, luz de borde anaranjada #e08b28 |

### 2.2 Cambia por piso

| Piso | Diferencia dominante |
|---|---|
| 1 | Ámbar cálido uniforme, la mayor cuota de luz (10 %), cian sólo en monitores (#1ab3bd) y manchas rojas oscuras |
| 3 | Mayor porcentaje de marrón/óxido, tuberías, agua teal #1e6778-#08576c-#09303d, cuota de luz baja (4,8 %) y la oscuridad más alta de los pisos de interior (39,5 %) |
| 4 | Fuego #d75e0b-#ea7b10-#f8a40f, hollín #120c0c-#201412, la mayor oscuridad (40,0 %); contraste fuerte entre llama y negro |
| 5 | Única con azul de noche (#0f1019, #1d2231, #29415e, #366484), cielo, luna roja #a0372a-#c24e4d, lluvia y charcos con reflejo; luz cálida sólo en lámparas puntuales |

## 3. Paleta maestra propuesta (55 colores)

Construida a partir de las medidas anteriores (valores redondeados al más cercano medido; no inventados salvo donde se indica). Roles orientativos: la guía de estilo fija los definitivos.

### Neutros / hormigón (10)

| Hex | Rol |
|---|---|
| #060507 | negro de contorno y más profundo |
| #121116 | sombra profunda fría |
| #24211d | sombra neutra cálida |
| #3e3335 | junta y sombra de hormigón |
| #453b36 | hormigón oscuro |
| #5f5f5c | hormigón medio |
| #777572 | hormigón |
| #85857d | hormigón claro |
| #a99888 | hormigón iluminado |
| #ae9d86 | bloque de muro / borde claro |

### Marrones cálidos (9)

| Hex | Rol |
|---|---|
| #1b120e | madera / suelo en sombra |
| #322017 | madera oscura |
| #502f1e | madera media oscura |
| #5b2d16 | suelo cálido |
| #794223 | madera media |
| #8c4823 | madera iluminada |
| #a05b2a | madera con luz |
| #ab7042 | cuero / cartón |
| #ac8359 | papel / cartón claro |

### Rampa ámbar de luz (8)

| Hex | Rol |
|---|---|
| #a84818 | halo lejano |
| #dc701d | halo medio |
| #e09545 | luz sobre superficies |
| #f3a11c | luz principal |
| #f8bb5c | luz alta |
| #eccc8b | luz de pantalla / papel iluminado |
| #fadf9e | núcleo de lámpara |
| #fdf1a8 | punto de máxima luz (uso mínimo) |

### Sombras azul marino (6)

| Hex | Rol |
|---|---|
| #0f1019 | noche, sombra más fría |
| #1d2231 | sombra azulada |
| #272b39 | sombra media |
| #29415e | azul de piedra / cielo |
| #366484 | azul de noche iluminado |
| #5d7484 | hormigón azulado claro |

### Verde azulado / agua (6)

| Hex | Rol |
|---|---|
| #09303d | agua profunda |
| #08576c | agua |
| #1e6778 | agua iluminada |
| #0d7b8e | pantalla / agua reflejo |
| #1ab3bd | monitor, cian de interfaz |
| #bcbc8c | espuma / vapor iluminado |

### Fuego (5)

| Hex | Rol |
|---|---|
| #a33909 | brasa |
| #c94f25 | llama baja |
| #d75e0b | llama |
| #ea7b10 | llama alta |
| #fcd57b | núcleo de fuego |

### Señal roja y violeta narrativo (6)

| Hex | Rol |
|---|---|
| #56222a | mancha / sangre vieja |
| #723029 | señal roja oscura |
| #a0372a | rojo de alerta |
| #c24e4d | rojo de Ana / luna (piso 5) |
| #60374e | violeta de sombra de Ana |
| #89536c | violeta de Ana iluminado |

### Daniel: piel y ropa (5)

| Hex | Rol |
|---|---|
| #26180f | pelo y contorno |
| #4b321e | chaqueta sombra |
| #7c481d | chaqueta |
| #9a6e38 | piel en sombra / mochila |
| #d7b171 | piel iluminada |

Total: 10 + 9 + 8 + 6 + 6 + 5 + 6 + 5 = 55. Los colores de piel de Daniel proceden de un cuantizado grueso de `daniel.png` (retrato y sprite del piso 1a); el brillo anaranjado de borde (#e08b28) no se incluye porque es artefacto de la ilustración.

## 4. Índice de recortes

Los recortes están en `artifacts/refs/<piso>/` con los nombres `nivel`, `paleta`, `materiales`, `tileset`, `daniel`, `animaciones`, `amenaza` (en el piso 5, "Presencia - Ana"), `props` y `momentos` (extensión `.png`). Cajas en píxeles de la lámina original: x, y, ancho, alto. `nivel.png` excluye la etiqueta "Vista del nivel" que tapa la esquina inferior izquierda, por lo que pierde unas 35 px de franja inferior del mapa. Verificados visualmente: `piso-5/nivel`, `piso-4/paleta`, `piso-3/momentos`, `piso-5/props`, `piso-1a/daniel`, `piso-4/animaciones`, `piso-5/tileset`, `piso-3/materiales`.

| Recorte | 1a y 1b | 3 | 4 | 5 |
|---|---|---|---|---|
| nivel | 328,60,868,440 | 335,62,835,438 | 333,62,862,438 | 328,58,862,450 |
| paleta | 12,285,298,130 | 12,285,298,130 | 12,285,298,145 | 12,280,298,148 |
| materiales | 12,422,298,118 | 12,422,298,112 | 12,432,298,105 | 12,428,298,110 |
| tileset | 12,548,600,165 | 12,545,590,155 | 12,545,590,158 | 12,552,585,140 |
| daniel | 612,548,255,165 | 600,545,240,155 | 605,545,245,158 | 607,552,268,140 |
| animaciones | 877,548,355,165 | 850,545,372,155 | 848,545,372,158 | 880,552,328,140 |
| amenaza | 1240,548,292,165 | 1232,545,300,155 | 1230,545,302,158 | 1218,552,315,140 |
| props | 12,725,502,255 | 12,710,502,278 | 12,716,492,260 | 12,705,468,278 |
| momentos | 522,725,690,250 | 514,710,690,280 | 514,716,680,260 | 485,705,705,278 |

Las muestras de paleta se midieron con estos puntos dentro de `paleta.png`: columnas en x = 156, 184, 212, 240, 269 (piso 4: 157, 185, 213, 242, 270; piso 5: 160, 188, 216, 244, 274) y filas en y = 40, 65, 89, 112 (piso 3: 40, 64, 88, 112; piso 4: 40, 62, 84, 106, 128; piso 5: 36, 59, 80, 102, 124); media de 9x9 px por muestra.

## 5. Contenido de las láminas que contradice al GDD

Sólo se anota lo observado en títulos y rótulos; no se resuelve nada aquí y el texto antiguo no se adopta.

- Cabecera de las cinco láminas: bloque con el título antiguo del juego ("DONDE MUEREN LAS LUCES") junto al logotipo "UMBRAL". Además, el nombre de archivo de una de las láminas del piso 1 incluye ese título antiguo.
- Rótulo en el mapa del piso 1 y en el recorte de momentos: "UMBRAL RESIDENCIAL" y "UMBRAL RESIDENCIAL PISO 1" sobre el mostrador y el suelo del vestíbulo.
- Ascensor dibujado y numerado en los pisos 1, 3, 4 y 5, con rótulos de conexión ("Ascensor (conexión a pisos 2-5)") y escaleras con "Sube / Baja Piso N".
- Momento clave "Hablar (Recepción)" con una tecla "E" dibujada en el botón (prompt en duro) en las dos láminas del piso 1; la lámina del piso 4 repite "E Recoger extintor".
- Tabla "Guía visual v1.0" idéntica en las cinco: Resolución 1280 x 720 (16:9), Tile base 32 x 32 px, Cámara "Cenital / 3/4 - Seguimiento por sala", Género "Survival horror 2D".
- Amenaza llamada "Vigía" en 1, 3 y 4 (en 4 "patrulla con fuego", en 3 "patrulla en corredor"); en el piso 5 la sección es "Presencia - Ana (narrativa)".
- Pistas de palabra por piso: "NO" (piso 1), "A" (piso 3), "CERRAR" (piso 4) y un tablero de piso 5 con "NO / VUELVAS / A / CERRAR / LA PUERTA" más un objetivo de "Ordenar" las cinco palabras.
- Piso 5: "Decisión final" con botones "Transmitir" y "Destruir registro", y un objetivo "Salir por la azotea (final)".
- Objetos y acciones listados: llave de mantenimiento (1), tabla para cruzar el hueco y válvulas (3), extintor, "Cubrirse", "Empujar" (4), antena de transmisión (5); animaciones "Mover (8 direcciones)", "Usar lámpara", "Girar válvula", "Cruzar hueco".
- Plano del piso 1 con distribución distinta en las dos láminas del mismo piso (la 1a sitúa Recepción en el centro y Seguridad a la izquierda; la 1b pone la Recepción abajo a la izquierda y añade "Sala de juntas (pista narrativa NO)").
- Objetivos tipo lista de comprobación (MVP) en cada lámina, incluida "Acceder al ascensor o escaleras (Piso N)".
