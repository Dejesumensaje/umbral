# Informe — Diseño y lectura — Ronda 1
**Veredicto:** rechazado
**Build / commit:** `e32aaa1`   **Comparado con:** n/a (primera ronda)

Dos invariantes quedan por debajo de 8: colisiones próximas (D2) y salida (D4). Daniel y el interactuable seleccionado pasan. Faltan dos escenas pedidas y toda la evidencia de controles táctiles.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| D1 | Daniel siempre distinguible | 8 | n/a (primera ronda) |
| D2 | Colisiones próximas | 5 | n/a (primera ronda) |
| D3 | Interactuable seleccionado | 8 | n/a (primera ronda) |
| D4 | Salida | 6 | n/a (primera ronda) |
| D5 | Composición y focos | 7 | n/a (primera ronda) |
| D6 | Identidad por piso | sin nota (sólo hay piso 1) | n/a (primera ronda) |
| D7 | Inquietud en lo cotidiano | 7 | n/a (primera ronda) |
| D8 | Áreas seguras de UI | sin nota (capturas sin controles) | n/a (primera ronda) |

## Hallazgos
Regiones en `x,y,w,h` sobre la `.interno.png` de la escena citada (carpeta `artifacts/ronda-1/fotos/`). Razones WCAG medidas por mí; método al final.

| ID | Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|---|
| DL-1 | D2, AC-01 | `bloqueante` | Ningún obstáculo a ≤ 3 tiles llega a 3:1 en las escenas oscuras. `ambient-only`: las cuatro columnas (`225,85,31,66`, `385,85,31,66`, `225,245,31,66`, `385,245,31,66`) dan cara 1,00 y línea 1,24. `halo`: columna `257,229,31,66` a 59 px, mejor lado 2,39 y los otros tres ≤ 1,5. `worst-case-dark`: muro norte (borde en `144,56,192,12`) 1,44; buzones `290,54,61,43` 1,91; mostrador `165,158,26,40` 2,23; columna `289,129,31,66` 2,92. El lado inferior de las columnas no tiene línea de contacto (1,00–1,05 en todas las escenas oscuras). Causa medible: el suelo sólo supera luminancia 0,112 hasta unos 48–56 px de Daniel en horizontal y unos 40 px en vertical; a 96 px vale 0,03. | En `content/balance/light.json`, ampliar el halo hasta que el suelo tenga luminancia ≥ 0,112 a 96 px de Daniel en las cuatro direcciones (es el mínimo que `visual-style.md` §7.2 fija para que la línea `N0` llegue a 3:1). En el kit, cerrar la línea de contacto `N0` de 1 px en los cuatro lados de columna y muro, incluido el inferior. |
| DL-2 | D4, AC-01 | `bloqueante` | Señal de salida `249,9,14,10` en `worst-case-dark` (misma región desplazada en las demás): panel frente a muro 1,38; señal completa frente a muro 1,79; contorno 1,83. Sólo la flecha (5 × 6 px) pasa: 4,54 frente al muro y 3,28 frente al panel, que bajan a 3,35 y 2,67 con brillo 50 %. En `lamp-cone-S`, con el muro iluminado, señal frente a muro 1,03 y flecha frente a muro 2,62: en gris el panel se funde con la pared y queda sólo el contorno (3,17). | Señal de 24 × 16 px como mínimo, marco `N0` de 2 px, panel `G2` pleno y pictograma `N0` (invertir el esquema actual). Así `G2` da ≥ 3:1 contra muro oscuro y el marco `N0` da ≥ 3:1 contra muro iluminado, igual que el doble anillo del interactuable. |
| DL-3 | D4, AC-01 («en todo momento») | `mayor` (spec ambigua: se devuelve) | En `ambient-only`, `halo` y `lamp-cone-W` la salida queda fuera de cuadro y no hay ningún indicador: 3 de 10 escenas. La spec no dice si «en todo momento» incluye la salida fuera de pantalla. | Decidirlo en la spec R-03 antes de la ronda 2: o marca de borde (`G2` con flecha, fuera de la zona central protegida) cuando la salida no está en cuadro, o AC-01 se acota a «cuando está en cuadro». No lo resuelvo yo. |
| DL-4 | D3, M6, AC-05 | `menor` | `high-contrast`, marca en `132,167,30,30`: el anillo `W4` baja de luminancia 0,683 a 0,333 respecto a `worst-case-dark` (misma cámara). Anillo frente a fondo local: 8,12 → 4,10 (3,02 con brillo 50 %), por debajo del 4,5 propuesto en M6. Frente a su línea `N0` contigua da 5,60. Los corchetes mantienen 8,81. El modo «reforzado» deja el anillo principal con menos contraste que el modo normal en el fotograma capturado. | El anillo `W4` del triple anillo va a valor pleno (alfa 1). Si la bajada es la fase baja del pulso, el pulso no debe bajar de 0,85 del valor pleno o debe animar el tamaño de los corchetes en vez del brillo. Capturar el pulso en dos fases en la ronda 2. |
| DL-5 | D1, M5 | `menor` | `ambient-only`, cabeza de Daniel `312,136,16,8`: el pelo cae fuera del círculo de luz y se funde con el suelo (10 % del contorno por debajo de 1,5:1; 13 % con brillo 50 %). `lamp-cone-S`, `292,59,24,20`: la cabeza se superpone a los buzones y el 16 % del contorno queda por debajo de 1,5:1. | Centrar la luz mínima de Daniel 8 px más arriba o darle radio ≥ 40 px para cubrir la celda de 32 × 48. Aplicar el contorno `N7` de `visual-style.md` §3 cuando el fondo contiguo tenga luminancia < 0,05 o sea mobiliario. |
| DL-6 | D5 | `menor` | El núcleo del cono se quema. `lamp-cone-S`, columna `289,129,31,66`: luminancia 0,95, sin separación entre tapa y cara, y es lo más brillante del cuadro. `lamp-cone-W`, cubo y fregona `256,221,32,42`: el prop queda reducido a un contorno discontinuo. El suelo dentro del cono (0,77–0,96) supera al anillo `W4` (0,683), así que la marca emisiva deja de ser lo más claro. | Limitar la intensidad del cono en `light.json` para que el suelo iluminado no pase de luminancia 0,55 y no se pierdan tapa, cara ni props. |
| DL-7 | D7 | `menor` | Mancha del suelo con forma de salpicadura radial: `lamp-cone-S` `330,205,48,36` (naranja-marrón con luz), `worst-case-dark` misma región (casi negra), `halo` `290,150,64,40` bajo Daniel. En penumbra se lee como salpicadura de sangre, que es uno de los clichés excluidos. | Sustituirla por una mancha de humedad de borde irregular o un rastro de fregona, sin puntas radiales. |
| DL-8 | D6, referencia `pisos/piso-1-lobby.jpg` | `menor` (a confirmar) | `worst-case-dark` y `high-contrast` tienen una gradación sepia en todo el cuadro (RGB medio 49,31,25) mientras el resto de escenas del mismo piso son azul marino (`ambient-only` 28,28,40). La referencia del piso 1 es penumbra azul marino y `visual-style.md` §6 pide sombra que tienda al azul. | Confirmar qué preajuste usa la escena de AC-01. Si es el piso 1, usar su gradación; si es otro piso, nombrarlo en la escena y aportar su referencia. |
| DL-9 | Evidencia de la ronda | `menor` | `metricas.json › lectura` mide medias de rectángulo (Daniel 2,00; interactuable 1,30; reforzado 1,00; salida 1,50): el rectángulo mezcla figura y fondo, y en el interactuable es casi todo objeto oscuro. No sirve para M5 ni M6. | Sustituir por máscara de silueta frente a anillo contiguo y por línea frente a píxeles adyacentes, y fijar el método en la rúbrica §10. |

## Contrastes medidos por escena
Brillo 100 %. Entre paréntesis, brillo 50 % simulado.

| Escena | Daniel: silueta / anillo contiguo | Daniel: contorno, mediana | Daniel: % contorno ≥ 3:1 | Interactuable: anillo / fondo local | Salida: flecha / muro | Salida: panel / muro | Obstáculo peor a ≤ 3 tiles (mejor lado) |
|---|---|---|---|---|---|---|---|
| `ambient-only` | 3,33 (2,38) | 5,76 (3,47) | 80 (69) | 8,58 (5,78) | fuera de cuadro | fuera de cuadro | columnas 1,24 (1,12) |
| `halo` | 5,18 (3,48) | 5,61 (3,44) | 92 (63) | 8,44 (5,72) | fuera de cuadro | fuera de cuadro | columna sur 2,39 (1,72) |
| `worst-case-dark` | 5,43 (3,54) | 7,98 (4,59) | 96 (77) | 8,12 (5,58) | 4,54 (3,35) | 1,38 (1,25) | muro norte 1,44 (1,23) |
| `high-contrast` | 5,43 (3,54) | 7,98 (4,59) | 96 (77) | 4,10 (3,02); corchetes 8,81 (5,88) | 4,54 (3,35) | 1,38 (1,25) | muro norte 1,44 (1,23) |
| `emergency-flicker` | 7,19 (4,56) | 10,13 (5,75) | 97 (80) | 8,56 (5,77) | 5,22 (3,67) | 1,59 (1,37) | muro norte 2,00 (1,56) |
| `emergency-flicker-reduced` | 9,46 (5,86) | 12,06 (6,73) | 97 (95) | 8,56 (5,77) | 5,23 (3,67) | 1,59 (1,37) | columnas 2,68 (1,88) |
| `lamp-cone-N` | 4,18 (3,37) | 9,41 (5,69) | 72 (69) | 8,56 (5,77) | 5,23 (3,67) | 1,59 (1,37) | columna oeste 2,90 (2,06) |
| `lamp-cone-E` | 5,49 (3,88) | 10,42 (5,96) | 90 (81) | 8,40 (5,70) | 5,12 (3,62) | 1,56 (1,36) | buzones 6,48 (3,85) |
| `lamp-cone-S` | 5,46 (4,11) | 6,24 (3,95) | 71 (65) | 8,31 (5,66) | 2,62 (2,25) | 1,26 (1,19) | muro norte 4,23 (3,11) |
| `lamp-cone-W` | 7,08 (4,55) | 10,41 (5,86) | 99 (80) | 6,55 (4,84) | fuera de cuadro | fuera de cuadro | columna este 6,96 (4,50) |

Lectura de las métricas de §7:
- **M5** (≥ 3, propuesto): 3,33 en `ambient-only`, que es la escena con más oscuridad (98,8 %), y 5,43 en `worst-case-dark`. Pasa al 100 %. Con brillo 50 % simulado, `ambient-only` baja a 2,38.
- **M6** (≥ 3 normal, ≥ 4,5 reforzado, propuesto): normal 8,12, pasa. Reforzado 4,10 contra fondo local, no llega; 5,60 contra su línea `N0`.
- **M7**: no hay texto de UI en las capturas.
- **M2**: 100 % según `metricas.json`; no la recalculo.

Sobre las dos mediciones previas: las medias de rectángulo de `metricas.json` (2,0 / 1,3 / 1,5 / 1,03) subestiman a Daniel y al interactuable porque promedian figura y fondo dentro del mismo rectángulo. La medición de silueta de 3,5–6,4 es coherente con la mía para Daniel (3,3–9,5). El 1,03 de muros sí se confirma en `ambient-only` (1,00–1,24).

### Método
- Luminancia relativa WCAG por píxel (sRGB linealizado; 0,2126 R + 0,7152 G + 0,0722 B). Razón = (L mayor + 0,05) / (L menor + 0,05). Script Node temporal con `sharp` en `/tmp/dl/`, sobre las `.interno.png`.
- **Daniel.** Máscara de silueta por segmentación: píxeles con luminancia < 0,3 × percentil 85 de su vecindad de 11 × 11 (el contorno oscuro), relleno del interior, apertura morfológica de 3 × 3 para quitar las juntas de baldosa y mayor componente conexa. Una máscara por pose (frente, espalda, perfil), alineada en cada escena. «Silueta / anillo» = media de la silueta frente a media de la banda de 2 a 6 px por fuera. «Contorno» = cada píxel de borde de la silueta frente a la media de los píxeles exteriores a ≤ 2 px (borde contra borde); doy mediana y porcentaje ≥ 3:1. Revisé las diez máscaras superpuestas a la imagen. La de `lamp-cone-N` conserva una franja de 2 px de fondo en el flanco derecho, así que su porcentaje ≥ 3:1 está subestimado.
- **Interactuable.** Píxeles del anillo y de los corchetes por color, y por geometría en el modo reforzado. Media de la línea frente a los píxeles a 1 px y frente al fondo local a 3–6 px.
- **Salida.** Píxeles verdes separados en flecha (`G2`) y panel. Cada parte frente a la banda de muro de 3 a 7 px por fuera; contorno = banda de 1 px.
- **Obstáculos.** Para columnas, buzones, extremo del mostrador y muro norte a ≤ 96 px de los pies de Daniel, por cada lado: franja de 3–8 px dentro del obstáculo frente a franja de 3–8 px de suelo (cara), y la línea más oscura de los 5 px del borde frente a esa franja de suelo (línea de contacto). La tabla da, del obstáculo peor, su mejor lado.
- **Brillo 50 %.** Luminancia de pantalla multiplicada por 0,5 en espacio lineal, manteniendo el término 0,05 de la fórmula, que representa la luz ambiente reflejada y no baja con el brillo. Es una aproximación: en un móvil real el 50 % del control suele dar menos de la mitad de la luminancia. Con factor 0,25, `worst-case-dark` queda en Daniel 2,37; anillo 3,67; flecha de salida 2,41; muro norte 1,12.
- **Escala de grises.** La razón WCAG ya ignora el tono. Además miré los recortes en gris: Daniel y la marca del interactuable se identifican por forma; la salida conserva flecha y contorno, pero su panel depende del verde (DL-2); los muros no dependen del color, simplemente no hay diferencia de valor (DL-1).

## Regresiones
n/a (primera ronda)

## Lo que no pude verificar
- **Escenas `oclusion-columna` y `grade-piso-1`:** no existen en `artifacts/ronda-1/fotos/` ni en `metricas.json`.
- **D8:** ninguna captura lleva controles táctiles superpuestos. En `844x390@3` el mundo ocupa 1920 px centrados con barras laterales de 306 px, pero no hay stick ni botones que evaluar.
- **D6 y AC-10:** sólo hay capturas del piso 1 y `hojas/` contiene una única hoja de 12 fotogramas de `ambient-only`, no una hoja por piso.
- **D3, «distinguible del resto»:** la sala tiene un solo interactuable. No se puede comparar seleccionado con no seleccionado, ni el anillo que el modo reforzado da a los no seleccionados dentro de rango.
- **Pulso del modo reforzado y su variante con `Reducir parpadeo`:** hay un único fotograma.
- **Interactuable y salida dentro del cono de la lámpara:** ninguna escena los ilumina con el cono, que es donde el suelo supera al anillo `W4` (ver DL-6).
- **Oclusión de Daniel tras un muro** (contorno `N7`): no hay escena.
- **M7 y texto de UI (anti-slop):** no hay texto visible en las capturas.
- **AC-01 en el dispositivo Primario con brillo real al 50 %:** mi simulación no lo sustituye.
- **Si cubo, plantas y papelera bloquean el paso:** no leí los datos del nivel; sólo medí columnas, buzones, mostrador y muro norte.
