# Informe — Estilo — Ronda 2
**Veredicto:** rechazado
**Build / commit:** render `0f5dc4c` (`feat/R-03-camara-luz`). `metricas.json` dice `sha a1e60b1`, pero rehíce cinco escenas con el `dist/` de `0f5dc4c` (lleva `Umbral build 0f5dc4c`) y salen idénticas píxel a píxel (`worst-case-dark-piso-1`, `grade-piso-1…3`, `lamp-cone-S`: 0 de 921 600 px distintos).   **Comparado con:** ronda 1 (`docs/qa/rondas/ronda-1/estilo.md`, `artifacts/ronda-1/metricas.json`)

Hay un bloqueante, ES-103: con la cámara parada en posición fraccionaria, la imagen final sale interpolada, lo que rompe AC-09. El kit ha mejorado mucho y la luz cálida ya es sodio sobre azul marino. Queda un problema nuevo de dirección de arte: la luz de lectura fría es un disco plano de 4 tiles que no aparece en ninguna referencia.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| E1 | Contorno | 8 | +1 |
| E2 | Paleta | 7 | +1 |
| E3 | Materiales | 7 | +1 |
| E4 | Luz: color y calidez | 7 | +2 |
| E5 | Proporción de oscuridad | 6 | 0 |
| E6 | Densidad de detalle | 7 | +1 |
| E7 | Integridad de la rejilla de píxel | 6 | −2 |
| E8 | Coherencia sprites–tiles | 8 | +2 |

Las coordenadas `x,y,w,h` están en la `.interno.png` (640×360), salvo cuando digo otra cosa.

**Por qué no hay más 8:** E2 tiene un mayor abierto, ES-4 (Vigía). E3 queda en 7 por ES-7 (parcial) y ES-11. E4, por ES-106. E5, por ES-101. E6, por ES-102. E7, por ES-103.

## Métodos (los acordados; discrepo de uno)
- **Luminancia:** relativa WCAG (sRGB linealizado). La oscuridad es la proporción de píxeles con L < 0,05. La sombra es el RGB medio de esos píxeles. Un píxel cuenta como cálido si R − B > 40 y L > 0,08. Un píxel cuenta como «luz fría» si B > R + 8 y L > 0,05.
- **ΔE76:** CIELAB con D65, de media por píxel entre las `.interno.png` de cada par de pisos.
- **Contraste de obstáculos:** franja interior de 2 px frente a franja de suelo de 2 px, lado a lado. No usé `metricas.json › lectura`.
- **Rejilla:** bloques k×k anclados al origen del área de juego, con igualdad exacta de color, en las capturas de la página: k = 2 en `1280x720@1` y k = 3 en `844x390@3` (área de 1920×1080 en (306,45)) y en `915x412@2.625`.
- **Hoja de contacto propia a ×4 uniforme** desde los atlas: `/private/tmp/claude-501/critica-estilo/out/hoja-props.png` y `/private/tmp/claude-501/critica-estilo/out/hoja-amenazas.png`. Los scripts están en `/private/tmp/claude-501/critica-estilo/`.
- **Discrepo de la M4 recalibrada (85–95 %).** El 93,0 % de `lobby-luz.jpg` incluye el vacío exterior al edificio: el 48,0 % del cuadro tiene L < 0,002. Si mido sólo el suelo de la sala (región `430,290,650,400` de la referencia), la oscuridad es del **81,2 %** y la sombra media es **(25,36,42)**. Nuestras cámaras siempre encuadran el interior de una sala. Propongo una M4 de **75–85 %** para cuadros de interior. Abajo doy las dos cifras.

## Métricas
| ID | Ronda 1 | Ronda 2 | Objetivo | Nota |
|---|---|---|---|---|
| M1 | 100 % | 100 % | 100 % | `estilo.paleta`. Con mi script sobre los 4 atlas: 0 píxeles fuera de `palette.json` |
| M2 | 100 % | **17,15 %** | ≥ 99 % | Es el mínimo, de `interactuable-en-cono`. Las otras 22 escenas dan 100 % a ×2 y a ×3 (DPR 3). Ver ES-103 |
| M3 (sustituta) | — | sombra del piso 1 (16,20,27); cálidos ≤ 9,2 % en el piso 1 y 11,3 % en `grade-piso-2`; ΔE76 mínimo 11,8 | R ≤ G < B y cerca de `#0F1019`; ≤ 10 %; ≥ 11 | Sombra: ΔE 2,0 a `#0F1019`. Cálidos: falla `grade-piso-2` (ES-106). ΔE: cumple |
| M4 | 94,2 % | 76,6 % (`worst-case-dark`), 76,1 % (`worst-case-dark-piso-1`) | 85–95 % (propuesto); 55–80 % (rúbrica); 75–85 % (mi recalibración) | Falla la propuesta y cumple las otras dos. `metricas.json › luz.oscuridad` sigue leyendo `worst-case-dark` (gradación del piso 4), no la escena del piso 1 |

ΔE76 entre pisos (media por píxel; entre paréntesis, |ΔL*|, que es la parte que queda en escala de grises): 1–2: 15,5 (8,3) · 1–3: 11,9 (4,9) · 1–4: 12,3 (1,0) · 1–5: 15,0 (4,9) · 2–3: 14,7 (3,7) · 2–4: 11,8 (9,2) · 2–5: 24,6 (3,7) · 3–4: 18,8 (5,8) · 3–5: 19,6 (0,8) · 4–5: 25,3 (5,8).

## Juicio pedido

**Luz de lectura fría alrededor de Daniel.** Del color, la mitad se integra. Su tono coincide con la penumbra de `lobby-luz.jpg`: el suelo iluminado da L\* 51, a\* −3,1 y b\* −8,5, y el suelo de la referencia da L\* 23, a\* −4,3 y b\* −5,0. La forma, en cambio, no se integra: se lee como un foco artificial, un cañón de seguimiento visto desde arriba. Perfil radial en `worst-case-dark-piso-1`, centrado en (240,120):
- la mediana de L es **0,20–0,21, plana de r = 32 a r = 127 px** (4 tiles);
- cae a 0,076 en r = 128–143 y a 0,007 a partir de r = 160.

Es una meseta con un anillo tramado en el borde. Ninguna referencia (`lobby-luz` ni los pisos 2–5) tiene un disco así. En ellas el suelo junto a Daniel está a L 0,01–0,04: regiones `980,470,100,80`, `1060,560,30,100` y `700,420,150,120` de `lobby-luz.jpg`. La luz sólo sube en charcos con caída en bandas bajo una fuente. El disco ocupa el **21,7 %** del cuadro en la escena más oscura y es la superficie iluminada más grande de todas las escenas. En los pisos 2 y 4 se vuelve beis o rosado, y en el 3, verde menta (`grade-piso-2…4`). Bajar su intensidad no arregla la proporción: a ×0,5, la oscuridad pasa sólo de 76,1 a 79,3 %. Lo que sobra es el radio. Además, esa meseta no da contraste de obstáculos. La columna frente al suelo contiguo queda en 1,13–1,67:1 con la luz actual y en 1,10–1,50:1 a ×0,5. Lo que separa la columna es el albedo y el contorno, no el disco (ES-101, ES-7).

**Señal de salida nueva (24×16).** Por valor se lee: el marco `N0` frente al muro da 5,2–6,9:1. Por estilo no se parece a la referencia de interactuables (ES-105).

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **ES-101** · E5 / E4: la luz de lectura es un disco plano de unos 4 tiles que no está en las referencias y compite como foco | mayor | `worst-case-dark-piso-1.interno.png` `90,0,300,270`: meseta L ≈ 0,20 (RGB ≈ 108,124,136) hasta r = 127 px y borde a r ≈ 150. Ocupa el 21,7 % del cuadro; oscuridad 76,1 %. En `ambient-only` y `halo` (`90,0,300,270`) la oscuridad baja del 98,8 y 94,0 % al 72,4 y 72,2 %. Referencia: L 0,01–0,04 junto a Daniel en `lobby-luz.jpg` | Convertir el disco en un charco: meseta sólo hasta 48 px, caída en 4–5 bandas de tramado ordenado y **radio exterior ≤ 100 px** (3 tiles + 4 px, lo que pide visual-style §6), en lugar de ~150. Calculo un ~85 % de oscuridad en `worst-case-dark-piso-1`. Diseño comprueba D1–D4 con su método |
| **ES-102** · E6 / GDD §4.4: fuera del disco la sala es casi negro plano y los muebles pierden el material | menor | `worst-case-dark-piso-1.interno.png` `380,230,60,40` → L 0,0074 (15,21,30); `470,250,60,40` → 0,0070; `30,300,60,40` → 0,0048 (11,15,22). Suelo de sala de `lobby-luz.jpg` (`430,290,650,400`): sombra media (25,36,42), L ≈ 0,016, con baldosa y muebles legibles | Subir la luz ambiente del piso 1 hasta que el suelo fuera de la luz de lectura dé RGB ≈ (25,36,42), L ≈ 0,016. Sigue por debajo de 0,05, así que no cambia M4, y conserva R < G < B. Corrige en parte mi cifra de la ronda 1 (ver ES-16) |
| **ES-103** · E7 / AC-09 / M2: con la cámara en reposo en posición fraccionaria, la imagen final sale interpolada en vertical | **bloqueante** | `interactuable-en-cono.844x390@3.png` y `.1280x720@1.png`: 17,15 % de bloques uniformes, frente al 100 % de las otras 22 escenas. 100 % uniformes en horizontal y 17,2 % en vertical, con tramos de 1–2 px físicos. Colores únicos: 8516 en la `.interno.png`, 18 466 en la captura de la página, es decir, interpolación. Lo reproduje con el `dist/` de `0f5dc4c` tras 30, 120 y 600 pasos: la cámara está quieta en `{y: 18.4, fracY: 0.4}` y da 17,15 %, 17,04 % y 17,13 %. Zoom en `/private/tmp/claude-501/critica-estilo/out/iec-dpr3-zoom.png`. Las `.x4.png` salen del búfer interno y no lo muestran | Muestrear el pase de presentación con `NEAREST` y cuantizar el desplazamiento subpíxel de la cámara a píxeles físicos enteros (`round(frac·k)/k`), de modo que con la cámara en reposo nunca se mezclen filas. Hay que añadir una escena fija con `fracX` y `fracY` distintos de 0 a la comprobación de M2 (relacionado con MV-6) |
| **ES-104** · E7: con DPR 2,625 el compositor reescala el canvas y difumina toda la imagen | menor | Las 23 escenas en `*.915x412@2.625.png` dan 7,6–62,1 % de bloques uniformes a ×3. `albedo-plano` pasa de 35 colores en la `.interno.png` a 6345 en la captura de la página. El canvas mide 2402×1082 para 915×412 CSS × 2,625 = 2401,875×1081,5, con `image-rendering: auto`. Puede ser un artefacto de la emulación (en un dispositivo real los píxeles físicos son enteros). Ya pasaba en la ronda 1: 8,7–61,7 % | Poner `image-rendering: pixelated` al canvas del juego, para que cualquier reescalado del compositor sea por vecino más próximo |
| **ES-105** · E8 / fidelidad: la señal de salida del motor no se parece a la de la referencia ni a la del kit | menor | `worst-case-dark-piso-1.interno.png` `244,9,24,16`: panel `G2` lleno con flecha `N0`, sin marco metálico ni figura. Se lee como una pegatina de interfaz. En `interactuables/hoja.jpg` la señal tiene marco gris, panel verde y figura con flecha claras. El sprite del kit `senal_salida` (32×16) lleva panel `G1` y pictograma `G2`. Con la luz de lectura, el panel frente al muro da 1,07–1,41:1: la señal se separa sólo por el marco `N0`. Montaje en `/private/tmp/claude-501/critica-estilo/out/salida.png` | Dibujar la señal a 24×16 como el sprite del kit: marco de 1 px en `N6` por fuera del `N0`, panel `G1` y flecha en `G2` (3,2:1 entre `G2` y `G1`). Diseño confirma ≥ 3:1 frente al muro en grises |
| **ES-106** · E4 / M3: las gradaciones de los pisos 2 y 3 tienen la temperatura contraria a su referencia | menor | Sombra de `grade-piso-2`: (47,42,35), cálida. `piso-2-pasillo.jpg` da (16,25,31) y `piso-2-interior.jpg`, (15,27,35), frías; visual-style §5.2 dice «doméstico y frío». Además, `grade-piso-2` tiene un 11,3 % de cuadro cálido (> 10 %). Sombra de `grade-piso-3`: (15,37,41), turquesa en todo el cuadro, con la luz de lectura en verde menta (`0,0,640,360`). `piso-3-servicio.jpg` da (29,28,24), neutra y cálida, con el turquesa sólo en el agua. **El fix del piso 2 que propuse en la ronda 1 («tibia y desaturada») era erróneo, porque contradecía LOCK y §5.2; lo retiro** | Piso 2: gris azulado desaturado con sombra ≈ (16,26,33) y `#6F8FB0` sólo como luz local de televisor. Piso 3: sombra neutra y cálida ≈ (29,28,24), con el turquesa sólo en el agua. Después hay que volver a comprobar ΔE76 ≥ 11, sobre todo en los pares 1–2 y 3–4 |

### Hallazgos de la ronda 1 de mi área
| ID | Estado | Cifra |
|---|---|---|
| ES-1 | **corregido** | `cajas` es ortogonal ¾, con tapa rectangular y una sola cara (6 colores: `M4`, `M5`, `D6`, `W1`, `N0`, `C3`). `fregona` es un palo y un carro ortogonales |
| ES-2 | **corregido** | `sombra_retroceso` tiene lóbulos redondeados, sin vértices agudos (`S1` 424, `S2` 111, `N0` 100 px) |
| ES-3 | sigue abierto (decide personas) | `ana_frente_cabizbaja`: el atlas no ha cambiado |
| ES-4 | **sigue abierto** | Los píxeles del Vigía son idénticos a los de `6e19c53`. `vigia_reposo_s`: `K1` 300, `X-negro` 280, `N3` 152; mantiene las estrías verticales |
| ES-5 | **corregido** | 0 px de `W3` en `fregona` (antes 43) |
| ES-6 | **corregido** | 10–13 colores por celda (antes ~25). Subpaleta cerrada de 13 IDs (`D1`–`D6`, `N0`–`N3`, `N6`, `W1`, `W3`). `D5` ≤ 2 px por celda. En el pecho de los frames S sólo hay `D2`, `D6`, `D1`, `N0` y `N3`; no queda franja naranja |
| ES-7 | **parcial** | Contorno `N0` en los cuatro lados, tapa `C3` y cara `C1`: ya se lee como volumen. Pero la cara frente al suelo da sólo 1,13–1,17:1 (`worst-case-dark-piso-1` `290,166,2,24` frente a `285,166,2,24`) y la columna se lee como un armario. Fix: cara con `N5` como color dominante (≈ 1,7:1 con luz plana) |
| ES-8 | **corregido** | `muro_tapa` en bloques de 16 px con `C3`, `C4`, `N6` y juntas `N2`. Rodea la sala (`albedo-plano.interno.png` `0,0,32,360` y `0,328,640,32`) |
| ES-9 | **corregido** | Moqueta: `K1` 3117 y `N3` 951 px en trama. Madera: rampa `M1`–`M4` con juntas `D4`. Se lee como tablas |
| ES-10 | sigue abierto (ronda 3) | 54 celdas usan todavía `X-negro`. Las piezas nuevas usan `N0`, así que ahora hay mezcla dentro del mismo kit |
| ES-11, ES-12, ES-13 | siguen abiertos (ronda 3) | Ni `interactuables.png` ni `muro_n_escalera` han cambiado desde `9ec3ff9` |
| ES-14 | **parcial** | Hay hojas a ×4 uniforme para Daniel (`artifacts/ronda-2/kit-daniel/hoja-daniel-x4.png`) y para las piezas cambiadas (`kit-props/despues-x4.png`). Falta la hoja completa del kit a 1:1 y ×2. Con mi hoja a ×4, todos los assets salen a 1 px nativo: sin tamaños mezclados |
| ES-15 | **corregido** | 0 px con los tres canales > 235 (antes 254). El 1 % más brillante de `lamp-cone-S` da (248,180,88), entre `#F3A11C` y `#FADF9E` (antes (255,255,187)) |
| ES-16 | **corregido en el tono; el valor se pasó** | Sombra (16,20,27), a ΔE 2,0 de `#0F1019` (antes (30,29,40)). Mi objetivo de la ronda 1 («la mitad») salía de una media que incluía el vacío exterior de la referencia (48 % del cuadro). Ver ES-102 |
| ES-17 | **corregido** | Cuadro cálido: 8,4 % en `grade-piso-1` (antes 26,9) y como mucho 9,2 % en `lamp-cone-E`. Sólo compiten el cono y la lámpara de recepción. El disco frío es otro problema: ES-101 |
| ES-18 | **corregido** | ΔE76 entre los pisos 2 y 5: 24,6 (antes 5,6). Mínimo entre pares: 11,8. La temperatura de los pisos 2 y 3 queda en ES-106 |
| ES-19 | **corregido** | `worst-case-dark-piso-1` existe y usa `floorGrade: 1` |

### Lo que cumple
- El cono es ámbar en los cinco pisos, sin núcleo blanco.
- El kit nuevo es ortogonal ¾ y respeta la luz plana.
- Daniel conserva la referencia: chaqueta oliva, mochila marrón, piel `D3`.
- Rejilla a DPR 3: 100 % en 22 de 23 escenas.

## Regresiones
- **M2:** 100 % → 17,15 % (margen −0,5 pt). La escena `interactuable-en-cono` es nueva: la cámara fraccionaria no se había capturado nunca (ES-103).
- **M4:** 94,2 % → 76,6 % (margen ±5 pt). Es un cambio intencionado (luz de lectura), pero queda por debajo de la propuesta de 85–95 %; con mi recalibración a 75–85 % cumpliría (ES-101).
- **E7:** nota 8 → 6.

## Lo que no pude verificar
- **DPR 2,625 en un dispositivo real** (ES-104): sólo tengo la emulación de Chromium headless con SwiftShader.
- **Movimiento:** no capturé secuencias de cámara en movimiento. ES-103 está medido sólo con la cámara quieta.
- **Assets que no salen en el motor:** `cajas` no aparece en ninguna escena; la evalué sólo en el atlas. Vigía, Sombra y Ana siguen fuera del motor, así que E8 y ES-4 se juzgan en el atlas.
- **El visor del Vigía** son 2–3 px de `T2`/`T3` (no `R2`) en `vigia_reposo_s`. Lo anoto, pero no lo puntúo: es del frente de Diseño cuando entre en el motor.
- **M3 por histograma:** sigue `null`. Usé las sustitutas acordadas.
- **Brillo al 50 %:** no lo apliqué. Ninguna nota de Estilo depende de él.
- **Pisos 2–5:** las gradaciones van sobre el kit del piso 1. Materiales y partículas propios de esos pisos no se pueden juzgar todavía.
