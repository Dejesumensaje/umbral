# Informe — Estilo — Ronda 3
**Veredicto:** aprobado con hallazgos
**Build / commit:** render `8681388` (`feat/R-03-camara-luz`; `metricas.json › info.sha` = `8681388`; `dist/` lleva `Umbral build 8681388`).   **Comparado con:** ronda 2 (`ronda-2/estilo.md`, `artifacts/ronda-2/`)

Se cierra el bloqueante ES-103: con la cámara en fracción, la imagen sale nítida a ×2, DPR 3 y DPR 2,625. La luz de lectura ya es un charco con caída en bandas (ES-101) y el suelo lejano conserva la baldosa (ES-102). Aparece un problema nuevo de dirección de arte, ES-201 (mayor): la línea de contacto clara alrededor de los muebles y bajo el muro norte no se integra en el estilo de las referencias. Se lee como contorno de interfaz, con la misma luminancia y la misma construcción que el anillo de selección.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| E1 | Contorno | 6 | −2 |
| E2 | Paleta | 7 | 0 |
| E3 | Materiales | 7 | 0 |
| E4 | Luz: color y calidez | 7 | 0 |
| E5 | Proporción de oscuridad | 8 | +2 |
| E6 | Densidad de detalle | 7 | 0 |
| E7 | Integridad de la rejilla de píxel | 8 | +2 |
| E8 | Coherencia sprites–tiles | 7 | −1 |

Las coordenadas `x,y,w,h` están en la `.interno.png` (640×360), salvo cuando digo otra cosa.

**Por qué no hay más 8:**
- E1 baja por ES-201.
- E2 sigue en 7 porque ES-4 (Vigía) sigue abierto.
- E3, por ES-7 (parcial) y ES-11.
- E4, por ES-106 (parcial), ES-203 y ES-204.
- E6, por ES-202.
- E8, por ES-201 y ES-203; ES-105 sigue abierto.

## Métodos
- **Luminancia:** relativa WCAG (sRGB linealizado).
  - Oscuridad: proporción de píxeles con L < 0,05.
  - Sombra: RGB medio de esos píxeles.
  - Píxel cálido: R − B > 40 y L > 0,08.
- **ΔE76:** CIELAB con D65, media por píxel entre las `.interno.png` de `grade-piso-1…5`.
- **Obstáculos:** franja interior de 2 px frente a franja de suelo de 2 px, lado a lado. No usé `metricas.json › lectura`.
- **Rejilla (M2):** bloques k×k con igualdad exacta de color sobre el rectángulo presentado de la captura de página. Probé **todas las fases** (k² desplazamientos), porque con la cámara en fracción el arte se desplaza un número entero de píxeles físicos. Lo hice en las capturas del repo y en capturas mías, en página nueva y tras 30, 120 y 600 pasos, a 1280×720@1 (k = 2), 844×390@3 (k = 3) y 915×412@2,625 (k = 3).
- **Retención de detalle en el cono:** capas `final` y `albedo` sacadas con `__capture.pixels()`. Para pares de píxeles vecinos dentro del cono (cálidos), es el cociente log(razón en `final`) / log(razón en `albedo`): 1 conserva el contraste del arte y 0 lo borra.
- **Kit:** conteo por celda sobre los 4 atlas, frente a `assets/palette.json`.
- **Scripts y montajes:** en `/private/tmp/claude-501/critica-r3-estilo/` (montajes en `out/`). Serví `dist/` con un servidor estático propio en `127.0.0.1:4793`.
- **M4 recalibrada (78–88 %): discrepo en parte.** Repetí la medida de la referencia:
  - el suelo de la sala de `lobby-luz.jpg` (región `430,290,650,400`) da **81,2 %** y L > 0,1 en el 7,1 %;
  - el interior completo del edificio (`320,20,790,680`, con muros y cuartos) da **86,6 %** y L > 0,1 en el 5,7 %.

  La referencia tiene una lámpara encendida y la escena más oscura no. Por eso propongo dos varas:
  - **escenas con lámpara frente a 81 ± 5 %;**
  - **escena más oscura frente al interior completo, 86,6 ± 5 % (82–92 %)**, con L > 0,1 en ≤ 8 %.

  Abajo doy las dos cifras.
- **Brillo al 50 %:** no lo usé para ninguna nota.

## Métricas
| ID | Ronda 2 | Ronda 3 | Objetivo | Nota |
|---|---|---|---|---|
| M1 | 100 % | 100 % | 100 % | `estilo.paleta` = 100. Con mi script sobre los 4 atlas: 0 px fuera de `palette.json` |
| M2 | 17,15 % (mín.) | **100 %** con la mejor fase, en las 23 escenas y los 3 viewports (`metricas.json`) | ≥ 99 % | Mis capturas: `interactuable-en-cono` a DPR 3 y `camara-fraccion` a ×2 dan 100 % a 30, 120 y 600 pasos. A 915×412@2,625, en página nueva, obtengo 98,5–98,6 % en todas las escenas, también con la cámara entera. Ver ES-104 y «Lo que no pude verificar» |
| M3 (sustituta) | sombra del piso 1 (16,20,27); cálidos ≤ 11,3 %; ΔE76 mín. 11,8 | sombra del piso 1 **(24,32,44)**; cálidos ≤ **10,1 %** (`grade-piso-3`); ΔE76 mín. **11,01** (1–2) | R ≤ G < B y cerca de `#0F1019`; ≤ 10 %; ≥ 11 | Sombra a ΔE 8,0 de `#0F1019` y a 5,0 de la referencia (25,36,42): cumple R ≤ G < B, y para mí manda la referencia. Cálidos: falla `grade-piso-3` por 0,1 pt. ΔE: cumple por 0,01 |
| M4 | 76,1 % (`worst-case-dark-piso-1`) | **89,9 %** (`worst-case-dark-piso-1`), con L > 0,1 en el 6,6 %. `metricas.json › luz.oscuridad` = 90,06 (`worst-case-dark`, gradación del piso 4) | 78–88 % (propuesta); 82–92 % (mi vara para la escena más oscura) | Falla la propuesta por 1,9 pt y cumple la mía. Escenas con lámpara: `grade-piso-1` 80,3 %, `lamp-cone-*` 80,8–85,1 %, frente al 81,2 % de la referencia |

ΔE76 entre pisos (entre paréntesis, |ΔL\*|):

| Par | Ronda 3 | Ronda 2 |
|---|---|---|
| 1–2 | **11,0** (5,7) | 15,5 |
| 1–3 | 14,5 (4,7) | |
| 1–4 | 16,4 (6,2) | |
| 1–5 | 13,0 (0,9) | |
| 2–3 | 14,4 (10,4) | |
| 2–4 | 14,5 (0,9) | |
| 2–5 | 21,4 (6,3) | |
| 3–4 | 14,3 (10,8) | |
| 3–5 | 26,3 (4,4) | |
| 4–5 | 26,0 (6,7) | |

Sombra de cada piso frente a su referencia:

| Piso | Motor: RGB (L\*/a\*/b\*) | Referencia: RGB (L\*/a\*/b\*) | ΔE76 |
|---|---|---|---|
| 1 | (24,32,44) (12,0/0,3/−9,2) | `lobby-luz`, sala: (25,36,42) (13,4/−2,9/−5,5) | 5,0 |
| 2 | (12,22,21) (6,4/−4,0/−0,7) | `piso-2-pasillo`: (16,25,31) (8,2/−2,1/−5,5) | 5,5 |
| 2 | (12,22,21) (6,4/−4,0/−0,7) | `piso-2-interior`: (15,27,35) (9,0/−2,5/−7,2) | 7,2 |
| 3 | (44,42,34) (17,0/−0,8/5,6) | (29,28,24) (10,2/−0,5/2,9) | 7,3 |
| 4 | (31,14,10) (5,7/7,4/4,5) | (21,18,16) (5,7/0,9/1,5) | 7,2 |
| 5 | (23,33,62) (13,3/6,0/−20,0) | (26,33,48) (12,7/1,6/−10,9) | 10,0 |

## Juicios pedidos

**Rejilla con la cámara en fracción (ES-103, ES-104).** Queda corregida.
- `camara-fraccion` (`fracX` −0,4, `fracY` 0,48) da 100 % en la fase (1,1) a ×2 y en la (1,2) a DPR 3. En las demás fases, entre 0,7 y 14,7 %: es un desplazamiento entero del cuadro completo, no una mezcla.
- `interactuable-en-cono` (`fracY` 0,4) da 100 % en la fase (0,1) a ×2 y en la (0,2) a DPR 3, en las capturas del repo y en las mías a 30, 120 y 600 pasos (antes, 17,15 %).
- Una única fase da el 100 %: Daniel, mundo y marcas comparten fase, y no hay tamaños de píxel mezclados.
- El canvas lleva `image-rendering: pixelated`, y `albedo-plano` a DPR 2,625 conserva sus 35 colores (antes, 6345).

**Luz de lectura (ES-101) y suelo lejano (ES-102).** Perfil radial de la mediana de L en `worst-case-dark-piso-1`, centrado en (240,120), comparado con la ronda 2:

| r (px) | 16–31 | 32–63 | 64–79 | 80–95 | 96–111 | ≥ 112 |
|---|---|---|---|---|---|---|
| Ronda 3 | 0,22 (cuerpo de Daniel) | 0,13 | 0,071 | 0,048 | 0,022 | 0,018 |
| Ronda 2 | — | 0,20 | 0,20 | 0,20 | 0,20 | 0,19 hasta r = 127 |

En `halo`, a lo largo de un radio, los escalones son 0,31 → 0,13 → 0,105 → 0,07 → 0,04 → 0,019, con tramado ordenado: son las 4–5 bandas de visual-style §6, y el radio exterior queda en unos 100 px. Ya no es un foco de seguimiento, sino un charco con caída en bandas, coherente con la caída bajo las lámparas de las referencias.

El suelo lejano da L 0,017–0,018, con RGB (27,37,52) en `380,230,60,40`. La referencia da 0,016 y (25,36,42). La baldosa se lee en toda la sala. El tono queda algo más azul que la referencia (b\* −11,2 frente a −5,5); lo recojo en ES-204.

**Línea de contacto clara (muebles y muro norte).** No se integra: se lee como contorno de interfaz (ES-201).
- **Construcción:** es 1 px **del lado del suelo**, pegado por fuera al contorno `N0`. Visual-style §6 reserva justo esa construcción, «anillo `W4` de 1 px pegado al contorno `N0`», para el interactuable seleccionado.
- **Color y valor:** en su punto más claro es `#E2D9C8`, L 0,70, el tono de `N8` (texto de UI). El anillo `W4` (`#F2D58A`) da L 0,68, así que en escala de grises son el mismo trazo.
- **Forma:** cierra un rectángulo completo alrededor de la columna (`worst-case-dark-piso-1` `286,128,36,70`; `oclusion-columna` `287,128,35,68`) y del sillón (`grade-piso-2` `184,244,46,64`). Bajo el muro norte traza una raya horizontal (`worst-case-dark-piso-1` `140,64,150,2`). Donde el tramado de la puerta la corta, termina en puntos sueltos, como una selección de «hormigas» (`140,64,8,2` y `350,80,4,14`).
- **Referencias:** ninguna tiene algo así. En `lobby-luz.jpg` y `lobby-albedo-plano.jpg` la base de los muebles y del muro es oscura (sombra de contacto). Lo claro está **en el objeto**: tapa del mostrador, remate de bloques, cantos del cubo de fregona.
- **Montaje:** en `/private/tmp/claude-501/critica-r3-estilo/out/hc-gris.png` (`high-contrast` `60,40,300,180` ×3, en grises), la columna y el mostrador parecen tan «seleccionados» como la llave.

**Temperatura de los pisos 2 y 3 (ES-106).** El sentido ya es el correcto: el piso 2 es frío y el 3, neutro-cálido. Quedan dos desvíos:
- El piso 2 sale verde azulado, con G > B en la sombra (12,22,21), mientras que las dos referencias son azules (b\* −5,5 y −7,2). Además, `grade-piso-2` `0,0,640,360` se lee como verde de pantano, no como el «doméstico y frío» de §5.2.
- El piso 3 sale más claro que su referencia (L\* 17 frente a 10) y su cuadro cálido es del 10,1 %.

**Columna recoloreada (ES-7).** La cara pasa de `C1` a `N5`, con rampa `N5`/`N4`/`N3`. Ya se lee como pilar, con tapa clara y cara oscura, como los muros. Razón cara/suelo en `worst-case-dark-piso-1`:
- sur, `290,189,26,2` frente a `290,196,26,2`: 1,30;
- este, `316,160,2,30` frente a `321,160,2,30`: 1,51;
- oeste, `289,160,2,30` frente a `284,160,2,30`: **1,02**. El canto de luz izquierdo de 2 px es `N6`, el mismo color que el suelo contiguo (`albedo-plano` `287,70,6,30`).

En la ronda 2 la razón era 1,13–1,17.

**Celdas de Daniel con lámpara.** Hay 55 celdas, todas con contorno `N0` (86 % del borde), sin `X-negro` y con 12–13 colores; son coherentes con el resto de Daniel.
- Perfil E/O: el cuerpo de la linterna es `N0`, de 3 px, con la lente `W3` de 1 × 3 px. Se lee como linterna.
- Cara: `D3` con barba `D4` y ojo `N0`, legible en S y en E.
- S en reposo: la lente es **1 px** de `W3` (`daniel_lampara_s`).
- En el motor la lente no es emisiva: se ilumina como cualquier superficie y queda más oscura que el suelo que alumbra (ES-203).

**Contorno mezclado `N0`/`X-negro` (ES-10).** Sigue igual en el kit de escenario.

| Atlas | Celdas con `X-negro` | Celdas con los dos | Borde (`X-negro` / `N0`) |
|---|---|---|---|
| `kit-piso-1` | 24 | 20 | 21,1 % / 12,1 % |
| `amenazas` | 18 | — | 46,6 % / 23,3 % |
| `interactuables` | 12 | — | 48,1 % / — |
| `daniel` | 0 | — | — |

En total, 54 celdas, como en la ronda 2. Los atlas `amenazas` e `interactuables` son idénticos byte a byte a los de `0f5dc4c`.

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **ES-201** · E1 / E8: la línea de contacto clara es un halo claro con forma de contorno de interfaz (E1 pide «sin halos claros») | mayor | `worst-case-dark-piso-1` `286,128,36,70`: rectángulo cerrado alrededor de la columna. `140,64,150,2`: raya bajo el muro norte. `grade-piso-2` `184,244,46,64`: sillón contorneado. Entre 480 y 609 px de línea por cuadro (0 en la ronda 2), con L de 0,32 a 0,70 (p5–p95); el valor más claro, `#E2D9C8` (L 0,70), iguala al anillo `W4` (L 0,68). Remates punteados en `140,64,8,2`. Montaje en grises: `/private/tmp/claude-501/critica-r3-estilo/out/hc-gris.png`. Ninguna referencia pone luz en el suelo junto a un obstáculo. Afecta también a D3/AC-05 (Diseño) | Pasar el píxel claro **al interior** del contorno `N0`, como luz de canto del objeto en el lado que mira a Daniel. Debe usar el color más claro de la rampa de su material (`C3`/`C4` hormigón, `M5` madera, `T4` tapicería; en el muro norte, la fila inferior de su cara), nunca `N8` y nunca sobre el suelo. Así el obstáculo sigue separado por `N0` frente al suelo y el halo claro queda sólo para la selección. Diseño vuelve a medir ≥ 3:1 con su método |
| **ES-202** · E6 / E3: el cono satura el canal R en el albedo claro y borra el material (las tapas de columna salen como bloques naranjas planos) | menor | `lamp-cone-E` `418,132,28,20`: el 100 % de los píxeles tiene R ≥ 245 y la retención del detalle es −0,01; el albedo tiene 3 colores (`C3`, `N6`, `C4`, L 0,24–0,60) y en el cuadro quedan 21 tonos casi iguales a `#FAAA4F`. `camara-fraccion` `406,74,30,60`: R ≥ 245 en el 47,7 % y retención 0,02. Papeles del mostrador en `interactuable-en-cono` `64,130,130,70`: retención −0,02 en los pares claros. Ya pasaba en la ronda 2 (`lamp-cone-E`, tapa a `#FAA23F`). En `lobby-luz.jpg`, bajo la lámpara (`330,430,120,120`), se siguen viendo las juntas y la madera | En el compuesto, antes de la gradación, aplicar un hombro por canal en lugar del recorte: si c > 0,8, c′ = 0,8 + 0,2·(1 − e^(−(c − 0,8)/0,2)). Objetivo: retención ≥ 0,5 en los pares claros del cono, con `C3` frente a `N6` ≥ 1,15:1 dentro del cono |
| **ES-203** · E4 / E8: la lente de la lámpara no es emisiva; el cono nace de un píxel pardo | menor | `lamp-cone-S` `312,89,1,1` = `#654D2C` (L 0,08), frente al suelo del cono justo debajo, `296,108,20,12`, con L media de 0,59. `camara-fraccion` `334,158,1,3` = `#644C2B`, con albedo `W3` `#E0A24A`. En S la lente mide 1 px (`daniel_lampara_s`: `W3` = 1 px). En `daniel-vistas.jpg` la lente es el punto más claro de la figura, y visual-style §6 la cuenta entre los tres puntos claros de Daniel | Con `lampOn`, dibujar los píxeles `W3` de la lente en la capa emisiva, a valor pleno (`L2` `#FADF9E` en el centro y `W3` alrededor), y ensanchar la lente de las celdas S a 2 px |
| **ES-204** · E4: las sombras de las gradaciones de los pisos 4 y 5 (y en menor medida la del 1) están más saturadas que su referencia | menor | Piso 5, `grade-piso-5`: (23,33,62) con b\* −20,0, frente a (26,33,48) con b\* −10,9 en `piso-5-azotea.jpg`; ΔE 10,0. Piso 4: (31,14,10) con a\* 7,4, frente a (21,18,16) con a\* 0,9; ΔE 7,2. Piso 1: b\* −9,2 frente a −5,5; ΔE 5,0. En el suelo lejano del piso 1, (27,37,52) frente a (25,36,42). La del piso 5 ya era así en la ronda 2 y no la señalé | Llevar el tinte de sombra de `content/atmosphere/piso-4.json` y `piso-5.json` hacia (21,18,16) y (26,33,48), y el del piso 1 hacia (25,36,42), conservando la luminancia. Después hay que volver a medir ΔE76 ≥ 11, sobre todo en los pares 1–5 (ahora 13,0) y 1–2 |

### Hallazgos abiertos de mi área (rondas 1 y 2)
| ID | Estado | Cifra |
|---|---|---|
| ES-101 | **corregido** | Meseta de 0,13 hasta r ≈ 63 y caída en 4–5 bandas tramadas hasta r ≈ 100–110. Ronda 2: L 0,20 plana hasta r = 127 |
| ES-102 | **corregido** (valor) | Suelo lejano a L 0,017–0,018, frente a 0,016 de la referencia (antes, 0,005–0,007). El tono algo más azul pasa a ES-204 |
| ES-103 | **corregido** | M2 al 100 % con la mejor fase en `camara-fraccion` y en `interactuable-en-cono`, a ×2 y DPR 3, en las capturas del repo y en las mías (30, 120 y 600 pasos). Antes, 17,15 % |
| ES-104 | **corregido** en lo pedido (`image-rendering: pixelated`, canvas a `devicePixelContentBoxSize`) | Capturas del repo: 100 %. Las mías, en página nueva a 915×412@2,625: 98,5–98,6 % en todas las escenas, por una banda de filas de 2 y 4 px físicos en y ≈ 1056–1069. El canvas mide 1082 px para 1081,5 px físicos: lo atribuyo a la emulación, ver abajo |
| ES-105 | **sigue abierto** | La señal no ha cambiado: panel `G2`, flecha `N0`, sin marco metálico ni figura clara. Montaje en `/private/tmp/claude-501/critica-r3-estilo/out/salida-r2-r3.png`. La baliza nueva es un disco de L 0,28 con un borde de 2 escalones (0,13 y 0,06) en 2–3 px, en `236,0,40,30`; se lee también como pegatina, no como la caída en bandas de §6 |
| ES-106 | **parcial** | El sentido de la temperatura ya es correcto. Piso 2: sombra (12,22,21), verde azulada, con G > B; ΔE 5,5 y 7,2 a sus referencias. Piso 3: (44,42,34), con L\* 17 frente a 10 y cálidos al 10,1 %. El cálido del piso 2 baja a 6,9 % (antes, 11,3 %). Fix: sombra del piso 2 ≈ (16,26,33), azul, separándolo del piso 1 por la luz (lectura cian y cono beis, como ahora) y por la luminancia; piso 3 con L\* ≈ 10. Después, volver a medir el par 1–2, ahora a 11,01 |
| ES-3 | sigue abierto (lo deciden personas) | `amenazas.png` sin cambios |
| ES-4 | **sigue abierto** | `amenazas.png` es idéntico byte a byte al de `0f5dc4c` |
| ES-7 | **parcial** (casi) | Cara/suelo: 1,30 (S), 1,51 (E) y 1,02 (O); antes, 1,13–1,17. Se lee como pilar. Fix: canto de luz izquierdo de 1 px en `C3`, no de 2 px en `N6` (`C3` frente a `N6` da 1,45:1 con luz plana) |
| ES-10 | **sigue abierto** | 54 celdas con `X-negro`; en el borde de `kit-piso-1`, 21,1 % `X-negro` frente a 12,1 % `N0`. Daniel está limpio |
| ES-11, ES-12, ES-13 | **siguen abiertos** | `interactuables.png` sin cambios. `muro_n_escalera` no ha cambiado (en el atlas `kit-piso-1` sólo cambió `columna`) y en el motor sigue leyéndose como escalera de mano (`worst-case-dark-piso-1` `236,0,40,60`) |
| ES-14 | **parcial** | En `artifacts/ronda-3/kit/` hay hojas ×4 de Daniel y de la columna. Sigue faltando la hoja completa del kit a 1:1 y ×2 |
| ES-15, ES-17 | siguen corregidos | 0 px con los tres canales > 235; el 1 % más brillante llega como mucho a (246,191,111). Cuadro cálido ≤ 10,1 %: `grade-piso-3` roza el límite (ES-106) |
| ES-18, ES-19 | siguen corregidos | ΔE 2–5 = 21,4. `worst-case-dark-piso-1` usa `floorGrade: 1` |

### Lo que cumple
- El cono es ámbar en los cinco pisos, sin blanco.
- El ambiente es azul marino y deja leer la baldosa en toda la sala.
- Las escenas con lámpara tienen la misma proporción de oscuridad que la referencia (80–85 % frente a 81,2 %).
- La rejilla es nítida a ×2 y a DPR 3 con la cámara en fracción.
- Daniel con lámpara mantiene el diseño de la referencia y su contorno `N0`.
- M1 al 100 %.

## Regresiones
- **E1:** 8 → 6 (ES-201, elemento nuevo de esta ronda).
- **E8:** 8 → 7 (ES-201 y ES-203).
- **M4:** 76,1 % → 89,9 % (margen ±5 pt). Es un cambio intencionado, pedido por ES-101. Queda 1,9 pt por encima de la propuesta de 78–88 % y dentro de mi vara de 82–92 % para la escena más oscura.
- **M3 sustituta:**
  - Cálidos en `grade-piso-3`: 9,5 % → 10,1 %, por encima del 10 %.
  - ΔE76 del par 1–2: 15,5 → 11,0 (−4,5), a 0,01 del mínimo.
  - Distancia de la sombra del piso 1 a `#0F1019`: 2,0 → 8,0 (se acerca a la referencia: 7,9 → 5,0).

## Lo que no pude verificar
- **DPR 2,625 en un dispositivo real.** Con la emulación de Chromium headless y SwiftShader, el canvas mide 2402×1082 para 2401,875×1081,5 px físicos, y en mis capturas de página nueva aparece una banda de filas de 2 y 4 px. Las capturas del repo no la tienen. En un móvil real el tamaño físico es entero; no lo he podido comprobar.
- **Cámara en movimiento:** con `path.toggle`, la sala de `ambient-only` deja la cámara en el tope (`cam` fija en (0,88)), así que no capturé desplazamiento de cámara. M2 está medida sólo con la cámara quieta.
- **Origen del cono respecto a la lente en S** (en `lamp-cone-S` el cono parece nacer a la altura de los pies): es del crítico de Movimiento (MV-104).
- **Celdas N de caminar con lámpara:** en `daniel_caminar_lampara_n_0` las piernas parecen fundidas en una sola columna con el pie en `N0`. No lo puntúo, porque es de V1 (Movimiento).
- **Vigía, Sombra y Ana** siguen fuera del motor. E2/ES-4 se juzgan en el atlas.
- **Pisos 2–5:** las gradaciones van sobre el kit del piso 1, así que no se pueden juzgar los materiales propios de cada piso.
- **Brillo al 50 %:** no lo apliqué. Ninguna nota de Estilo depende de él.
- **Transparencia:** al leer la spec vi por descuido la sección «Seguimiento anotado por el render (ronda 3)». No la he usado como evidencia: todas las cifras de este informe son medidas mías.
