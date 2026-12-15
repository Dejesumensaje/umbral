# Informe — Estilo — Ronda 1
**Veredicto:** aprobado con hallazgos
**Build / commit:** render `6c243ae` (umbral-render); kit `9ec3ff9` + `assets/atlas/amenazas.*` sin confirmar (12:39)   **Comparado con:** ronda 0 (no hay informe de Estilo ni `metricas.json` previos)

Sin bloqueantes según §1 (ninguno rompe AGENTS/GDD ni un AC medido). Hay 9 mayores. Cinco criterios quedan por debajo de 8. Por §9 la ronda no pasa sin seguimiento aceptado.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| E1 | Contorno | 7 | — |
| E2 | Paleta | 6 | — |
| E3 | Materiales | 6 | — |
| E4 | Luz: color y calidez | 5 | — |
| E5 | Proporción de oscuridad | 6 | — |
| E6 | Densidad de detalle | 6 | — |
| E7 | Integridad de la rejilla | 8 | — |
| E8 | Coherencia sprites–tiles | 6 | — |

Coordenadas: `x,y,w,h` en píxeles de la imagen citada. Las capturas `.png` son a 640×360 nativos; las `.x2.png`, a 1280×720.

## Métricas (leídas, no recalculadas salvo donde se indica)
| ID | Valor | Objetivo | Fuente / nota |
|---|---|---|---|
| M1 | 100 % | 100 % | `metricas.json › estilo.paleta`; `artifacts/kit/check.json`, 0 fuera de paleta. Se cumple, pero la paleta tiene 56 colores con rampas de todos los pisos: ver ES-5 y ES-6 |
| M2 | 100 % en las 17 capturas | ≥ 99 % | `evidencia.json › rejilla1280x720`; cámara entera (`fracX/Y = 0`) |
| M3 | `null` | por calibrar | No se calcula. Ver «Lo que no pude verificar» |
| M4 | 94,2 % (worst-case-dark) | 55–80 % (propuesto) | Fuera de objetivo. Medí `lobby-luz.jpg` con la misma definición (luminancia relativa < 0,05): **93,0 %**. La referencia fijada incumple el mismo objetivo. Hay que recalibrar M4, no oscurecer o aclarar el render (ES-16) |

`metricas.json` salió de SwiftShader y `evidencia.json` de Apple M5 (ANGLE Metal). Las dos traen el mismo sha.

## Hallazgos

### Kit (assets)

| ID | Criterio | Severidad | Evidencia | Qué cambiar |
|---|---|---|---|---|
| ES-1 | E8 / proyección | mayor | `cajas` (atlas `kit-piso-1`, 34×44) y el cubo de `fregona` (36×46) están en isométrico u oblicuo: la tapa es un rombo y se ven dos caras laterales. También en `hoja-props-x3.png`, celdas CAJAS (940,90,110,130) y FREGONA (1730,85,110,135). El resto de props es ortogonal ¾ (escritorio, archivador, buzones, mostrador) | Redibujar las dos piezas en ¾ ortogonal: tapa rectangular arriba y una sola cara frontal, sin aristas diagonales. Mismo encuadre que `archivador` |
| ES-2 | LOCK (Sombra) | mayor | `sombra_retroceso` (atlas `amenazas`, 48×32): estrías en punta hacia la izquierda, como la 4.ª pose de `sombra-hoja.jpg`, que LOCK descarta por las púas. `hoja-amenazas-x3.png`, última celda de la fila 2 (≈1270,355,130,60) | Borde de retroceso con lóbulos redondeados, como la 2.ª pose de la referencia (estirada). Nada de vértices agudos |
| ES-3 | LOCK (Ana) / D7 | mayor | `ana_frente_cabizbaja`: pelo negro largo que tapa toda la cara, vestido pálido y cabeza baja. Es el arquetipo del fantasma de J-horror y se lee como amenaza. LOCK: «nunca con rasgos de enemiga»; AGENTS: Ana es ambigua hasta el piso 4. `hoja-amenazas-x3.png` (40,325,90,120). La referencia sólo fija a Ana de espaldas | Retirar el frame frontal o enseñar parte de la cara: frente o mejilla en piel, flequillo que no pase de los ojos. Lo valida Diseño o Narrativa. Puede subir a bloqueante si Diseño lo confirma como rasgo de enemiga |
| ES-4 | E2 / fidelidad (Vigía) | mayor | El abrigo del Vigía es `K1 #3C4650` (luma media 43–50 sobre 255). En `vigia-hoja.jpg` el abrigo es gris verdoso medio-claro con pliegues limpios. En el kit el abrigo es casi del tono del ambiente y su textura son estrías verticales de 1 px, no pliegues. `hoja-amenazas-x3.png`, fila 1, celdas 1–6 | Rampa propia de 3–4 tonos gris verdoso (aprox. `#4F6262`→`#7D9191`), con contorno `N0` continuo y pliegues en bloques de 2–3 px. Quitar el ruido vertical |
| ES-5 | E2 / regla «luz plana» | mayor | La `fregona` usa `W3 #E0A24A` (luz cálida, reservado a apliques y lente) en 43 px: es un ribete ámbar pintado alrededor del cubo. visual-style §3: «un asset con brillo ámbar pintado se rechaza». En la captura `albedo-plano.x2.png` (700,440,70,90) se lee como una mancha naranja y azul, no como un cubo | Sustituir `W3` por `N5`/`C1` (plástico gris) o por un amarillo de cubo no semántico fuera de la rampa de luz. Resuelve también ES-1 |
| ES-6 | E2 / E8 (Daniel) | mayor | Cada frame de Daniel usa unos 25 colores de paleta, entre ellos la rampa de fuego `F2`/`F3`, `W3`, `T*` (tapicería), `P*` (planta), `K1` y `R1`. En los frames S (`caminar_s_*`, `reposo_s`, `lampara_s`) eso da una franja naranja vertical en el pecho que la referencia no tiene: allí la camiseta es verde oscuro. `hoja-daniel-x3.png`, fila 2, celdas 4–6 (≈350,250,200,130). La piel usa `D5` («piel en luz») en 17–37 px de los frames E y S, frente a 1–5 px en los N | Recuantizar Daniel contra una sub-paleta cerrada: `D1`–`D6`, `N0`–`N3`, `W1` (mochila) y `N6`/`W3` sólo en la lámpara. Camiseta en `D1`/`N3`. Piel base `D3`, con `D5` sólo como 1–2 px de brillo. Máximo 4–5 tonos por material (visual-style §3) |
| ES-7 | E3 / arquitectura | mayor | `columna` (32×64): la cara es `N6`/`C2`, el mismo valor que la baldosa. En `grade-piso-1.x2.png` (576,85,64,130) y en `albedo-plano.x2.png` (576,84,64,128) la columna se lee como un rectángulo hueco con dos líneas oscuras, no como un volumen. Al lado izquierdo le falta contorno | Cara frontal un escalón más oscura que el suelo (`C1`/`N5`), tapa en `C3`/`C4` y contorno `N0` de 1 px en los cuatro lados de la tapa y en los laterales de la cara. Línea de contacto `N0` con el suelo |
| ES-8 | E6 / arquitectura (tapas) | mayor | `muro_tapa` (32×32): el 96 % es `N6` (986/1024 px, 3 colores), sin juntas ni borde. En `lobby-luz.jpg` el remate es una cadena de bloques claros con contorno oscuro que rodea toda la sala (laterales y sur incluidos). En `albedo-plano.x2.png` (1088,0,62,335) la tapa lateral apenas se separa del suelo | Redibujar la tapa con bloques de 8 o 16 px: junta `N2`, cara superior `C3`, bisel `C4` y línea `N0` en los dos cantos largos. Que continúe el remate de 7 px del muro norte para que la sala quede cerrada por la misma pieza |
| ES-9 | E3 / E6 (suelos) | mayor | `suelo_moqueta`: 4089/4096 px en `K1`, una superficie plana (`albedo-plano.x2.png` 128,464,256,192). `suelo_madera`: domina `N4` (1666 px) frente a `B1` (1590), con vetas azul grisáceas de 1 px repartidas por igual. Se lee como pizarra violácea, no como madera (`albedo-plano.x2.png` 1150,0,130,656) | Moqueta: trama de 2 tonos `K1`/`N3` cada 2–4 px y desgaste en los bordes. Madera: rampa `M1`–`M4` como base, juntas de tabla `D4`/`N1` y vetas largas en lugar de ruido. Sin `N4` como color dominante |
| ES-10 | E1 | menor | El contorno mezcla `X-negro #060507` (la mayoría de los píxeles de contorno) con `N0 #0B0D12`. `palette.json` dice que el contorno es `N0`. La diferencia no se ve, pero la regla dice un solo tono | Unificar el contorno en `N0` o cambiar la regla de `palette.json`. Una de las dos |
| ES-11 | E3 / fidelidad (escalera) | menor | `muro_n_escalera`: peldaños como travesaños horizontales dentro de la cara. Se lee como escalera de mano (`worst-case-dark.x2.png` 481,18,64,107). En `interactuables/hoja.jpg` el acceso tiene peldaños en profundidad y jambas de hormigón | Peldaños que se estrechan y oscurecen hacia arriba, con una tabica de 1 px en `N2` por peldaño y jambas `C1` |
| ES-12 | E6 (interactuables) | menor | `nota` y `nota_leida` son manchas beis casi iguales y sin líneas de texto. La referencia trae renglones (`hoja-interactuables-x4.png` 40,270,330,110) | Renglones de 1 px en `N6` y un estado leído que se distinga por la forma: esquina doblada o pliegue |
| ES-13 | E2 (extintor) | menor | El extintor es granate oxidado porque `R2` está reservado. La referencia lo pinta rojo vivo. Es coherente con la paleta, pero cuesta más reconocerlo | Dejarlo como está y reforzar la silueta: manguera y boquilla de 2 px en `N0`, etiqueta `C4`. Anotarlo en LOCK como desvío consciente |
| ES-14 | Proceso | menor | `hoja-props-x3.png` y `hoja-tiles-x3.png` (11:37) son anteriores al atlas `kit-piso-1` (11:52): los sofás salen naranjas en la hoja y burdeos en el atlas, y las juntas naranjas siguen en la hoja. Además, la hoja de props escala cada pieza a su celda (la radio de 20 px sale a ×8), así que no sirve para comparar tamaños de píxel. Evalué el atlas directamente | Regenerar las hojas desde el atlas a escala 1:1 y ×2 uniforme (rúbrica §2) |

### Render (motor, shader, `light.json`)

| ID | Criterio | Severidad | Evidencia | Qué cambiar |
|---|---|---|---|---|
| ES-15 | E4 | mayor | El núcleo del cono satura a blanco amarillento. En `lamp-cone-S.png` hay 254 px con todos los canales > 235 (zona 289,54,61,95), y el 1 % más brillante da RGB medio (255,255,188). En `lamp-cone-E` sale (255,255,173) y en `grade-piso-1`, (255,255,162). Con R y G a 255 el tono es limón o crema, no sodio. LOCK descarta el haz blanco. La referencia de lámpara es `#f3a11c`, con núcleo `#fadf9e` | Limitar el núcleo del cono a `#FADF9E` como máximo (clamp por canal antes de la gradación) y bajar la intensidad del cono o la exposición hasta que G no sature. Los tonos del cono: `#dc701d`→`#f3a11c`→`#fadf9e` |
| ES-16 | E4 / E5 | mayor | La sombra ambiente es gris lavanda y está levantada. RGB medio de los píxeles con L < 0,05: (30,29,41) en `grade-piso-1`, `halo` y `lamp-cone-*`, frente a (10,15,17) en `lobby-luz.jpg`. visual-style §6 pide sombra azulada `#0f1019`. Se ve en `halo.x2.png` (0,0,1280,720): todo el suelo fuera del halo es violeta grisáceo, no azul marino | Ambiente del piso 1 hacia `#0F1019`–`#141C24`: R ≤ G < B y valor cercano a la mitad del actual. Hay que mantener la luz ambiente mínima de GDD §4.4, así que la coordinan Diseño y Accesibilidad |
| ES-17 | E5 / D5 | mayor | Demasiada superficie cálida y demasiados focos. Píxeles cálidos (R−B > 40 y L > 0,08): 26,9 % en `grade-piso-1` y 22,0 % en `lamp-cone-S`, frente a 3,5 % en `lobby-luz.jpg` y el 10 % que pide visual-style §6. En `grade-piso-1.x2.png` compiten cuatro charcos cálidos: lámpara de recepción (40,40,560,420), lámpara norte (600,0,420,110), cono y halo | Bajar radio e intensidad de la lámpara de recepción y de la norte para que juntas no pasen del 10 % del cuadro. Que el cono sea la única luz cálida intensa cuando Daniel la usa |
| ES-18 | E4 / D6 (pisos 2–5) | mayor | Las gradaciones 2 y 5 casi no se distinguen: ΔE76 medio por píxel de 5,6, frente a 11,5–25,4 en los demás pares. L < 0,05 da 72,0 % en ambas y la luminancia media, 0,089 en ambas (medido con script). Las dos son azules: sombra (24,28,47) en el 2 y (23,31,58) en el 5. En las dos el cono se vuelve blanco frío (`grades2345`: cuadrantes superior izquierdo e inferior derecho). Por piso: el 3 sale verde azulado y el 4 sepia, ambos distintos | Piso 2: gradación tibia y desaturada (papel pintado `#8A7A62`, TV `#6F8FB0` sólo como luz local), no azul general. Piso 5: azul nocturno saturado (`#1C2740`). El cono queda ámbar en todos los pisos (visual-style §6: «tinte W3») |
| ES-19 | E5 | menor | `worst-case-dark` usa `floorGrade: 4` (`content/capture/escenarios.json:125`) sobre el kit del piso 1. Sale sepia sin rastro de azul marino, así que no representa el peor caso del piso 1 | Añadir `worst-case-dark-piso-1` con `floorGrade: 1` y medir M4 y M5 sobre él |

### Lo que cumple (con evidencia)
- Rejilla: 100 % en todas las capturas y cámara entera. No vi píxeles de tamaños mezclados entre assets. Todos van a 1 px nativo.
- Caída de luz en 4–5 bandas con tramado ordenado y charco bajo Daniel (`halo.x2.png` 380,140,520,420). La oclusión de las columnas da cuñas nítidas (`lamp-cone-S.x2.png` 480,380,240,340).
- Mostrador curvo, sofás burdeos, planta y tablón fieles a `lobby-albedo-plano.jpg`.
- Daniel tiene proporción estable (~2,5 cabezas, 48 px), mochila marrón visible de espaldas y de perfil y linterna, como en `daniel-vistas.jpg`.
- Vigía sin equipo táctico, cabeza lisa e inclinada, bajo roto. Sombra baja y ancha en `S1`/`S2`. Ana sin rojo. Señal de salida distinguible por forma: flecha o candado.

### Pregunta 3: remate del muro norte (8 + 56 frente a 16 + 48)
Gana **8 + 56**. Lo medí en `lobby-albedo-plano.jpg` tomando la puerta de 32×48 como escala (108×170 px, unos 3,45 px por píxel nativo): remate de unos 9 px y cara de unos 64. En `lobby-luz.jpg` el remate mide unos 10–12 px nativos. Ninguna referencia llega a 16. El kit mide filas 0–6 de remate claro (`C3`, `C4`, `N6`), fila 7 de contacto `X-negro` y cara desde la fila 8. Lo que falla no es la altura sino la continuidad: el remate no sigue por las tapas laterales y sur (ES-8).
Pido corregir visual-style §3 (dice 48 + 16, y cara `N3`). El kit pinta la cara en `N6`, como la referencia de albedo. La guía se corrige al kit, no al revés.

## Regresiones
Ninguna medible: no hay `metricas.json` ni informe de Estilo de la ronda 0.

## Lo que no pude verificar
- **M3 (histograma):** `estilo.histograma = null`. No inventé un método. Lo más cercano son mis medidas de sombra y de proporción cálida (ES-16, ES-17).
- **Nitidez con DPR 3:** sólo hay capturas ×2 (1280×720). E7 se queda en 8 por eso.
- **Visor `R2` del Vigía:** sólo `vigia_alerta_s` lleva rojo, y son dos píxeles en diagonal ((16,5) y (18,6)) que se leen como dos ojos, no como una ranura. `reposo_s`, `reposo_e` y `reposo_n` no llevan rojo. Si el visor va en una capa emisiva aparte, no está en las hojas. Lo comprueba Diseño cuando el Vigía entre en el motor.
- **Halo frío `A1` de Ana y emisivos en el motor:** Vigía, Sombra, Ana e interactuables no están todavía en el motor. Sólo los evalué en hojas y atlas.
- **Animación de Daniel y del Vigía:** no abrí `hoja-vigia-caminar-x4.png` ni las tiras `walk-*`. La consistencia entre celdas la miré en la hoja de Daniel y en la paleta frame a frame.
- **Puertas en el motor:** la cámara de las capturas no encuadra ninguna puerta del muro norte. Las valoré sólo en el atlas (`muro_n_puerta_*`), donde coinciden con `interactuables/hoja.jpg`.
- `hoja-daniel-x3.png` (11:37) es 3 min anterior al atlas `daniel` (11:40). Las cifras de color de ES-6 salen del atlas.
