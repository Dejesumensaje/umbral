# Informe — Diseño y lectura — Ronda 3
**Veredicto:** rechazado
**Build / commit:** `8681388` (capturas de `artifacts/ronda-3/`; las regeneré desde `dist/` y las 24 escenas coinciden píxel a píxel con las `.interno.png` publicadas)   **Comparado con:** ronda 2 (`0f5dc4c`)

El único bloqueante abierto es **DL-107 (AC-10)**. Está pendiente de decisión humana y sigue igual. No hay bloqueantes nuevos. Sin DL-107, el veredicto de esta área sería «aprobado con hallazgos».

Lo que mejora:
- El sillón sobre la alfombra pasa de 1,70–1,90 a 5,51–6,34. La línea de contacto clara cierra DL-101 también en gris.
- El hueco de la U del mostrador ya es transitable.
- La oclusión tiene contorno doble.
- Vuelve la oscuridad: 89,9–90,1 % de L < 0,05 en las escenas más oscuras. La sombra queda al nivel de la referencia: mediana 0,016 frente a 0,016.
- El parpadeo de emergencia se ve a 2 tiles de Daniel: la pared varía 1,98:1 (antes 1,10:1).

Lo que empeora:
- **Margen:** todo pasa a brillo pleno (peor obstáculo 3,17; peor parte de la señal 3,36; Daniel 3,90), pero con menos holgura que en la ronda 2. M5 baja de 5,48 a 4,78.
- **Contornos claros:** las líneas de contacto claras rodean el mobiliario cercano con el mismo valor que el anillo de selección.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| D1 | Daniel siempre distinguible | 8 | = (8) |
| D2 | Colisiones próximas | 8 | +1 (7) |
| D3 | Interactuable seleccionado | 8 | = (8) |
| D4 | Salida | 8 | = (8) |
| D5 | Composición y focos | 7 | +1 (6) |
| D6 | Identidad por piso | 5 | = (5); DL-107, pendiente de decisión humana, sigue igual |
| D7 | Inquietud en lo cotidiano | 7 | +2 (5) |
| D8 | Áreas seguras de UI | sin nota (ninguna captura lleva controles táctiles) | = |

## Hallazgos
Las regiones van en `x,y,w,h` sobre la `.interno.png` de la escena citada (`artifacts/ronda-3/fotos/`). Las razones son WCAG y las medí yo; entre paréntesis, con brillo al 50 % simulado. El método está al final.

| ID | Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|---|
| DL-201 | D3 / D7 (lenguaje de selección; contorno que parece interfaz) | `menor` | `contactLine.light` (`N7`) dibuja 1 px claro del lado del suelo en muros y props a ≤ 112 px de Daniel. En el suelo del charco frío alcanza luminancia 0,61–0,68, el mismo valor que el anillo `W4` (0,683). Por cuadro salen 580–660 px de contorno claro (L media 0,48–0,58), unas ocho veces los píxeles del anillo. En gris no se distinguen del anillo; en color, sólo por el tono (beige pálido frente a amarillo pálido). Ejemplos en `worst-case-dark-piso-1`: columna `287,129,34,66`, contorno claro por los cuatro lados; base del muro norte `140,64,100,2`. En `grade-piso-1`: sofá, sillón, columna y fregona perfilados. Daniel lleva consigo un «resaltado» del mobiliario que se lee como contorno de selección o como shader de contorno, no como luz. El seleccionado sigue identificable por los corchetes (forma), así que no rompe D3. | `content/balance/light.json › legibility.contactLine.light.maxLuminance` de 0,7 a 0,45. Calculado: el cruce entre línea `N0` y línea clara queda en 3,04:1 a brillo pleno sobre cualquier suelo, y entre línea clara y `W4` queda 1,47:1 de separación. |
| DL-202 | D1 / M5, margen al 50 % (AC-01) | `menor` | La silueta de Daniel (L 0,015–0,016) frente a la banda de 2–6 px da al 50 %: `ambient-only` 2,65, `halo` 2,72, `oclusion-columna` 2,92 y `camara-fraccion` 2,92 (a brillo pleno 3,90 / 4,03 / 4,39 / 4,41). Región: `304,134,32,48` en `ambient-only` y `halo`. La banda está a 0,207–0,237. Para 3:1 al 50 % con silueta oscura hace falta ≥ 0,25. Sin halo (`ambient-only`), el suelo pegado a Daniel sólo lo pone `playerCoreBeacon`. M5 en la escena más oscura: 5,48 → 4,78. | `light.json › legibility.playerCoreBeacon.minLight` de 1,15 a 1,4, para que la banda de 2–6 px llegue a ≥ 0,25 también con el halo apagado (radio 40 px, sin cambio). |

### Hallazgos abiertos de las rondas 1 y 2 en mi área
| ID | Estado | Cifra |
|---|---|---|
| DL-1 | **corregido** (se mantiene) | Peor lado real a ≤ 96 px, a brillo pleno: 3,17–4,50 en las 23 escenas con luz (gris 3,12–4,59). Antes 1,00–1,44. |
| DL-2 | **corregido** (se mantiene; cambia el modo de lectura) | La señal ya no es oscura sobre muro iluminado. Ahora es panel claro sobre muro oscuro, más un aro de 16 px (`exitBeacon`) que separa el marco. Peor parte por escena: 3,36–6,65 (gris 3,30–6,39). Peor escena: `lamp-cone-S` (`244,9,24,16`): marco/aro 3,36, panel/muro 3,12. Flecha/panel 8,30 (gris 6,17). |
| DL-3 | **sigue igual** (pendiente de decisión humana) | La salida queda fuera de cuadro en `ambient-only`, `halo`, `lamp-cone-W`, `grade-piso-1…5`, `camara-fraccion`, `perf-peor-caso` y `albedo-plano`. En `interactuable-en-cono` sale a medias (`exit.y` −9). |
| DL-4 | **corregido** (mejora) | Reforzado: `W4`/fondo **8,00 (5,53)**, antes 4,18. M6 reforzado ≥ 4,5 ya se cumple. `W4` frente a sus `N0` 14,66. |
| DL-5 | **corregido** | Contorno de Daniel con razón < 1,5: 0 % en las 23 escenas con luz. En `oclusion-columna`, 3 %: es la parte tapada, que ya lleva contorno. |
| DL-6 | **corregido** | Suelo cálido del cono: p95 0,50–0,60. Por encima de `W4` (0,683): 155–232 px por cuadro (≤ 0,1 %), máximo 0,83 en `lamp-cone-S`. |
| DL-7 | **sigue igual** (pendiente de decisión humana) | La mancha radial sigue: `lamp-cone-N` `270,205,50,40`, dentro del charco frío; `worst-case-dark-piso-1` `332,205,48,35`. En gris se lee igual. |
| DL-8 | **corregido** | Sin cambios. |
| DL-9 | **parcial** | `metricas.json › lectura` sigue dando medias de rectángulo: `interactuable` 1,06, `salida` 2,72, `murosA3Tiles` 1,02. Las medidas reales son 7,99 / 3,15–4,12 / 4,03. `danielSilueta` (4,78) sí coincide con la mía. |
| DL-101 | **corregido** | Lado oeste del sillón en `grade-piso-1…5`: **6,24 / 6,30 / 5,51 / 6,34 / 6,09** (3,71–4,03), gris 5,52–6,45. Lo lleva la línea clara a 1 px fuera (`l@-1`). Antes 1,70–1,90. Los lados norte y este: 3,70–4,79. |
| DL-102 | **parcial** | **Mostrador corregido:** las celdas (3,5) y (4,5) son transitables (`footprint` en `content/rooms/muestra-lobby.json`). Con `pose` coloqué a Daniel en el fondo de la U y se lee detrás del mostrador, con contorno de oclusión. Queda un hueco de 3–4 px entre la colisión y el dibujo en el interior de las alas, y una mediana de 5–6 px en las esquinas redondeadas del frente: `grade-piso-1` `165,72,27,64`, lado S 1,25. **Carro y fregona, sin cambios:** la celda (11,10) es sólida entera, pero el dibujo del lado norte deja 11 px de baldosa (mediana) entre el palo y el carro. `halo` `327,260,20,32`: 1,41 frente al suelo (antes 1,04). Con `pose` en el borde de la celda, Daniel se queda 11 px por encima del carro. En ¾ casi pasa por «detrás del carro», así que la dejo en `menor`. |
| DL-103 | **corregido** | El contorno de oclusión es doble: `N7` por fuera y `N0` por dentro. Sobre la tapa de la columna (L 0,305), `N0` da 6,57 (3,89). |
| DL-104 | **parcial** | A brillo pleno todo pasa. Al 50 %, el peor obstáculo queda < 3 en 11 de 23 escenas: mínimo **2,16** en `grade-piso-5` y `perf-peor-caso`, columna `288,202,32,64` lado N; `lamp-cone-S`, muro norte, 2,26. En la ronda 2 quedaban < 3 las 21 escenas, con mínimo 2,73. La señal en `lamp-cone-S`, al 50 %: marco/aro 2,23, panel/muro 2,58. El cruce está en el suelo de luminancia 0,10–0,16 del charco frío, donde ni `N0` ni la línea clara llegan a 3 al 50 %. |
| DL-105 | **corregido** | Oscuridad (L < 0,05) **90,1 %** en `worst-case-dark` y **89,9 %** en `worst-case-dark-piso-1`; L > 0,1 en 3,7 / 6,6 % (antes 76,6 % / 18,9 %). Mediana de la sombra 0,0164, con RGB medio 24,32,44 en el piso 1; la sala principal de `lobby-luz.jpg` da 0,0162 y 25,35,41. Sin meseta: el suelo cae de 0,29 en los pies a 0,11 a 64 px y 0,03 a 96 px (antes 0,20 plano hasta 112 px). **Parpadeo** en 20 s de `emergency-flicker`: pared bajo la lámpara 0,056–0,160 (1,98:1; antes 1,10:1); suelo a 24–96 px de Daniel 0,107–0,118 (10 %; antes 2,5 %), con viraje de frío a cálido visible a 1–2 tiles. |
| DL-106 | **parcial** | El `exitBeacon` queda en 16 px: ya no hay un segundo disco en el muro. Superficie fría con L > 0,1 frente a cálida: ya no la supera en 11 de 16 escenas con lámpara, cono o emergencia (`lamp-cone-E/S/W`, `interactuable-en-cono`, `grade-piso-1…5`, `camara-fraccion`, `perf-peor-caso`). Aún la supera en **`lamp-cone-N` 6,2 % frente a 4,6 %**, **`salida-en-cono` 5,6 % frente a 3,8 %** y en las tres de emergencia: 6,9 / 5,9 / 5,8 % frente a 0,0 / 0,2 / 0,5 %. Antes: 16,4–19,6 % frente a 3,2–9,5 %. Por brillo, el cono domina en todas (suelo 0,45–0,53 frente a 0,10–0,29 del charco). Lo que queda es el área del charco: disco con borde en `lamp-cone-N` `224,83,192,192`. Ver D5. |
| DL-107 | **sigue igual** (pendiente de decisión humana) | Las cinco `grade-piso-N` siguen siendo la misma sala del piso 1. Cambia qué pares se confunden: en gris ahora coinciden **1 y 5** (\|ΔL\*\| 0,9; 0,7 % de píxeles > 5) y **2 y 4** (0,9; 0,2 %). |
| DL-108 | **corregido** | M2 (`estilo.rejilla`) da 100 en las 24 escenas, incluidas `interactuable-en-cono` (aún con `fracY` 0,4) y `camara-fraccion` (−0,4 / 0,48). La fracción ya no interpola. |

## Contrastes medidos por escena
Brillo al 100 %; entre paréntesis, al 50 % simulado. «—» significa fuera de cuadro. Salida: «marco/aro» es el marco `N0` frente a los píxeles a 1–2 px; «panel/muro» es el panel `G2` frente al muro a 3–7 px. `albedo-plano` es una escena de diagnóstico sin luz: no cuenta para los invariantes.

| Escena | Daniel: silueta / banda 2–6 px | Daniel: contorno, mediana | Daniel: % contorno ≥ 3 | Anillo `W4` / fondo; `N0` / fondo | Corchetes / fondo | Salida: marco/aro / panel/muro; gris | Peor obstáculo real a ≤ 96 px (región, lado); gris |
|---|---|---|---|---|---|---|---|
| `ambient-only` | 3,90 (2,65) | 5,99 (3,59) | 99 (83) | 11,66 (6,94); `N0` 1,16 (1,09) | 8,61 (5,24) | — | 4,47 (3,42) 300,269,21,41 E; gris 4,55 |
| `halo` | 4,03 (2,72) | 4,76 (2,95) | 95 (47) | 11,45 (6,87); `N0` 1,19 (1,10) | 8,46 (5,19) | — | 4,37 (3,53) 318,249,13,44 N; gris 4,47 |
| `lamp-cone-N` | 5,81 (3,69) | 6,54 (3,86) | 97 (88) | 11,62 (6,92); `N0` 1,17 (1,09) | 8,59 (5,23) | 2,95 (2,01) / 4,73 (3,44); gris 2,91 / 3,55 | 4,30 (3,54) 224,130,32,64 E; gris 4,39 |
| `lamp-cone-E` | 4,92 (3,21) | 6,37 (3,79) | 97 (78) | 11,37 (6,84); `N0` 1,19 (1,10) | 8,41 (5,17) | 3,06 (2,07) / 4,62 (3,39); gris 3,01 / 3,47 | 3,83 (2,49) 256,130,32,64 E; gris 3,75 |
| `lamp-cone-S` | 5,40 (3,51) | 5,87 (3,52) | 97 (71) | 11,23 (6,79); `N0` 1,21 (1,11) | 8,31 (5,14) | 3,36 (2,23) / 3,12 (2,58); gris 3,30 / 2,36 | 3,42 (2,26) 32,0,608,64 S; gris 3,38 |
| `lamp-cone-W` | 4,87 (3,18) | 6,20 (3,71) | 97 (81) | 11,99 (7,04); `N0` 1,13 (1,07) | 8,85 (5,32) | — | 3,54 (3,00) 268,225,21,41 S; gris 3,63 |
| `emergency-flicker` | 4,83 (3,13) | 6,67 (3,94) | 99 (87) | 11,63 (6,93); `N0` 1,17 (1,09) | 8,59 (5,23) | 2,95 (2,01) / 4,73 (3,44); gris 2,90 / 3,55 | 4,50 (3,65) 224,130,32,64 E; gris 4,59 |
| `emergency-flicker-reduced` | 5,54 (3,52) | 6,75 (3,98) | 100 (99) | 11,63 (6,93); `N0` 1,17 (1,09) | 8,59 (5,23) | 2,95 (2,01) / 4,73 (3,44); gris 2,90 / 3,55 | 3,41 (2,87) 0,0,640,64 S; gris 3,42 |
| `emergency-flicker-veto` | 5,87 (3,71) | 6,77 (3,99) | 100 (99) | 11,63 (6,93); `N0` 1,17 (1,09) | 8,59 (5,23) | 2,95 (2,01) / 4,73 (3,44); gris 2,90 / 3,55 | 3,73 (2,43) 0,0,640,64 S; gris 3,72 |
| `worst-case-dark` | 4,78 (3,14) | 6,95 (4,07) | 97 (84) | 8,34 (5,68); `N0` 1,63 (1,33) | 6,21 (4,32) | 3,32 (2,20) / 4,42 (3,29); gris 3,33 / 3,27 | 4,29 (3,50) 65,157,126,68 N; gris 4,27 |
| `worst-case-dark-piso-1` | 4,62 (3,06) | 6,37 (3,79) | 100 (86) | 7,99 (5,53); `N0` 1,70 (1,36) | 5,96 (4,21) | 3,15 (2,12) / 4,12 (3,14); gris 3,10 / 3,11 | 4,03 (3,36) 65,157,126,68 N; gris 4,11 |
| `high-contrast` | 4,62 (3,06) | 6,37 (3,78) | 100 (86) | 8,00 (5,53); `N0` 1,70 (1,36); `W4`/`N0` 14,66 | 5,96 (4,21) | 3,15 (2,11) / 4,12 (3,14); gris 3,09 / 3,11 | 3,97 (3,31) 65,157,126,68 N; gris 4,05 |
| `high-contrast-pulso-bajo` | 4,61 (3,06) | 6,36 (3,78) | 100 (86) | 7,99 (5,53); `N0` 1,70 (1,36); `W4`/`N0` 14,66 | 2,99 (2,29) | 3,14 (2,11) / 4,12 (3,14); gris 3,09 / 3,11 | 3,98 (3,31) 65,157,126,68 N; gris 4,05 |
| `grade-piso-1` | 5,75 (3,66) | 6,65 (3,94) | 98 (89) | 5,71 (4,39); `N0` 2,37 (1,71) | 4,39 (3,44) | — | 3,27 (2,19) 288,202,32,64 O; gris 3,27 (sillón O 6,24) |
| `grade-piso-2` | 5,71 (3,62) | 6,83 (4,01) | 99 (89) | 7,28 (5,20); `N0` 1,86 (1,45) | 5,51 (4,01) | — | 4,12 (3,36) 187,247,42,50 N; gris 4,20 (sillón O 6,30) |
| `grade-piso-3` | 6,28 (4,00) | 7,74 (4,52) | 98 (91) | 4,84 (3,88); `N0` 2,81 (1,94) | 3,77 (3,08) | — | 3,52 (2,38) 288,202,32,64 O; gris 3,47 (sillón O 5,51) |
| `grade-piso-4` | 5,74 (3,64) | 7,05 (4,13) | 97 (89) | 6,83 (4,98); `N0` 1,99 (1,51) | 5,19 (3,85) | — | 4,13 (3,36) 187,247,42,50 N; gris 4,10 (sillón O 6,34) |
| `grade-piso-5` | 5,32 (3,46) | 6,13 (3,71) | 96 (87) | 5,85 (4,47); `N0` 2,32 (1,69) | 4,48 (3,49) | — | 3,18 (2,16) 288,202,32,64 N; gris 3,23 (sillón O 6,09) |
| `oclusion-columna` | 4,39 (2,92) parte visible; `N0` oculta 6,57 | 4,15 (2,65) | 83 (31) | 11,23 (6,79); `N0` 1,21 (1,11) | 8,31 (5,14) | 3,11 (2,10) / 4,50 (3,33); gris 3,06 / 3,39 | 3,17 (2,49) 288,130,32,64 N; gris 3,12 |
| `salida-en-cono` | 5,86 (3,72) | 6,72 (3,96) | 98 (90) | 8,73 (5,85); `N0` 1,55 (1,29) | 6,51 (4,45) | 6,65 (3,93) / 1,15 (1,14); gris 6,39 / 1,12 | 3,83 (2,50) 288,130,32,64 O; gris 3,75 |
| `interactuable-en-cono` | 4,74 (3,11) | 6,43 (3,82) | 97 (82) | 2,08 (1,95); `N0` **6,52 (3,86)** | 1,74 (1,65) | 3,41 (2,25) / 4,88 (3,51); gris 3,36 / 3,66; parcial | 4,32 (2,77) 288,112,32,64 O; gris 4,23 |
| `camara-fraccion` | 4,41 (2,92) | 4,88 (3,01) | 94 (50) | 11,51 (6,89); `N0` 1,18 (1,09) | 8,51 (5,21) | — | 4,42 (3,55) 308,253,13,44 N; gris 4,51 |
| `perf-peor-caso` | 5,40 (3,50) | 6,02 (3,65) | 98 (86) | 5,85 (4,47); `N0` 2,32 (1,68) | 4,49 (3,49) | — | 3,18 (2,16) 288,202,32,64 N; gris 3,23 |
| `albedo-plano` (diagnóstico) | 2,37 (1,97) | 4,34 (2,73) | 64 (35) | 1,03; `N0` 1,14 | 1,01 | — | 1,89 sillón O |

Lectura por criterio:
- **D1 (8):** la silueta frente a la banda da 3,90–6,28 a brillo pleno. Ningún tramo del contorno baja de 1,5, salvo la parte tapada en `oclusion-columna`, que lleva su contorno doble. Cumple en todas, pero con menos margen que en la ronda 2 (4,51–6,16): ver DL-202.
- **D2 (8):** el invariante (peor obstáculo a ≤ 3 tiles ≥ 3:1) pasa en las 23 escenas, también en gris (3,12–4,59). Ningún lado depende del color. Quedan DL-102 (carro y fregona) y DL-104 (50 %), los dos `menor`.
- **D3 (8):** la regla del doble anillo se cumple siempre. Fuera del cono, `W4` da 4,84–11,99. Dentro, `N0` da 6,52. Con el reforzado, 8,00 frente al fondo. En la fase baja del pulso el anillo no cambia (7,99) y sólo bajan los corchetes (5,96 → 2,99). DL-201 diluye el significado del contorno claro, pero los corchetes mantienen la forma propia del seleccionado.
- **D4 (8):** en cuadro, una de las dos partes de la señal da ≥ 3:1 en todas las escenas (3,36–6,65), también en gris (3,30–6,39). La forma (rectángulo, panel claro y flecha) se lee igual en gris. La media de la señal entera frente al muro sigue sin servir como prueba: 1,46 en `salida-en-cono` y 2,06 en `lamp-cone-S`, porque los dos tonos se compensan.

### Métricas de mi área
- **M5** (≥ 3, propuesta): **4,78 (3,14)** en `worst-case-dark`, la escena más oscura (90,1 % de L < 0,05). Pasa. Baja 0,70 frente a la ronda 2 (5,48): fuera del margen de −0,3 (ver «Regresiones»).
- **M6** (≥ 3 normal, ≥ 4,5 reforzado, propuestas): normal, mínimo 4,84 con `W4`; en el cono, `N0` 6,52. Reforzado: **8,00**. Pasan las dos (en la ronda 2, el reforzado daba 4,18).
- **M7:** no hay texto de UI en ninguna captura. Sin medida.
- **M2:** 100 en las 24 escenas (`metricas.json › estilo.rejilla` y `fotos.*.rejilla`, también a 844×390@3 y 915×412@2,625).
- **Invariante de obstáculos:** pasa en 23 de 23 escenas con luz: 3,17–4,50, gris 3,12–4,59. En la ronda 2 fallaba en 5.
- **Invariante de salida:** pasa en las 13 escenas con la señal en cuadro (contando la parcial). Peor parte 3,36–6,65; gris 3,30–6,39.
- **M4** (del crítico de Estilo; la cito para D7): 90,1 %. No coincido del todo con el rango propuesto (78–88 % frente a un interior de referencia ≈ 81 %). La cifra de la referencia depende del recorte: la sala principal de `lobby-luz.jpg` (`335,290,750,400`) da 79,1 %, y el interior completo con los cuartos laterales (`40,20,1060,680`) da 89,8 %. Las escenas del piso 1 están al nivel de la referencia en lo que importa: mediana de sombra 0,015–0,018 frente a 0,016, y L > 0,1 en 6,6 % frente a 4,3–8,9 %. Propongo fijar el recorte en la rúbrica y usar como rango 78–92 %, o medir la mediana de sombra (0,012–0,020).

### D5 y D7, en detalle
**Oscuridad y tensión (DL-105).** Corregido. La sala ya no es un foco cenital sobre negro: es una penumbra azul marino en la que se adivina todo, como en `lobby-luz.jpg`. El charco frío de Daniel ya no tiene meseta: cae de 0,29 a 0,03 en 96 px. En `worst-case-dark-piso-1` y `emergency-flicker`, el espacio cotidiano mal iluminado vuelve a tener peso.

**Parpadeo.** Se percibe junto a Daniel. En `emergency-flicker`, con Daniel a 2,2 tiles del muro, la pared bajo la lámpara pasa de 0,056 a 0,160 y el suelo de su alrededor vira de frío a cálido. Comparé las fases baja (`emergency-flicker`) y base (`emergency-flicker-veto`), recorte `200,0,240,190`.

**Por qué D7 se queda en 7.** Por DL-201: el contorno claro que acompaña a Daniel perfila columnas, buzones, mostrador y base del muro como si estuvieran resaltados. Además, el charco frío conserva un borde reconocible a 80–96 px (de 0,08 a 0,03). La mancha (DL-7) sigue, pendiente de decisión.

**Por qué D5 se queda en 7.** Por brillo, el cono o la lámpara cálida dominan en todas las escenas con fuente cálida. En `grade-piso-1`, la lámpara de recepción enmarca la llave. Pero en `lamp-cone-N`, `salida-en-cono` y las tres escenas de emergencia la superficie fría iluminada sigue siendo mayor que la cálida (DL-106). Fix, uno: con la lámpara encendida, `legibility.playerBeacon.radiusPx` de 100 a 64. El cono ya ilumina delante, y la línea de contacto cubre los bordes hasta 112 px; sobre suelo oscuro, además, la línea clara rinde mejor al 50 %, así que también ayuda a DL-104. Objetivo comprobable: superficie fría con L > 0,1 ≤ cálida en todas las escenas con lámpara o cono.

### D6 y AC-10
Sin cambios de método ni de causa: las cinco `grade-piso-N` comparten sala, cámara y props. DL-107 sigue igual y está pendiente de decisión humana. No lo vuelvo a argumentar.

## Regresiones
- **M5** (`lectura.danielSilueta`, `worst-case-dark`): 5,48 → 4,78 (margen −0,3). Causa: la banda de suelo junto a Daniel baja de 0,31 a 0,26. Por escenas, el mínimo pasa de 4,51 a 3,90 (`ambient-only`). Ver DL-202.
- **Margen del peor obstáculo a brillo pleno** (sin métrica oficial): de 4,24–4,60 (ronda 2, sin el sillón) a 3,17–4,50. Al 50 %, el mínimo pasa de 2,73 a 2,16, aunque ahora 12 de 23 escenas llegan a 3 (antes ninguna). Ver DL-104.
- **Salida en `lamp-cone-S`:** de 4,89 (marco/muro) a 3,36 (mejor parte). El cono ilumina el muro hasta 0,08–0,09 y deja a medio camino el marco oscuro y el panel claro.
- **M4** (de Estilo): 76,6 → 90,1 %. Fuera de 55–80 y 2 pt por encima de 78–88; es la corrección pedida en DL-105, no una regresión de lectura.
- Notas: ninguna baja. D2 +1, D5 +1, D7 +2.

## Lo que no pude verificar
- **AC-01 en el móvil Primario con brillo real al 50 %:** mi ×0,5 es una aproximación. DL-104 y DL-202 podrían ser peores en el teléfono.
- **La línea de contacto en movimiento:** se enciende a ≤ 112 px de los pies, con 16 px de fundido tramado. Sólo tengo fotos fijas. No sé si al caminar se lee como un barrido que acompaña a Daniel, lo que agravaría DL-201.
- **Colisión real:** esta rama no tiene R-02. `stepDemo` no consulta `solid`, así que no pude empujar a Daniel contra el mostrador ni contra el carro. Con `__capture.pose` (sin colisión) lo coloqué en el límite de las celdas (3,5), (11,10) y (6,11) para ver el dibujo en ese punto.
- **D8 y M7:** ninguna captura, tampoco las de 844×390@3 y 915×412@2,625, lleva stick, botones ni texto.
- **D3, «distinguible del resto»:** la sala sigue con un solo interactuable; no puedo comparar seleccionado frente a no seleccionado.
- **Fase alta del parpadeo en foto:** el escenario sólo admite `low`. Usé la serie de 20 s (una lectura cada 3 pasos) y la escena con veto como intensidad base.

### Método
- **Evidencia:** las `.interno.png` de `artifacts/ronda-3/fotos/`. Para tener máscaras exactas regeneré las 24 escenas desde `dist/` con `window.__capture` (`load`, `step 30`, `pixels('final' | 'base')`, `describe()`). Todas las `final` coinciden píxel a píxel con las publicadas. Scripts en `/private/tmp/claude-501/critica-r3-diseno-lectura/`.
- **Contraste:** luminancia relativa WCAG por píxel; razón = (L mayor + 0,05) / (L menor + 0,05). Brillo al 50 %: L × 0,5, manteniendo el 0,05. Gris: Y′ Rec. 601 sobre sRGB, linealizada, con la misma fórmula.
- **Daniel:** silueta exacta de la capa `base` (en la oclusión, sólo la parte visible) frente a la banda a 2–6 px (Chebyshev). Contorno: cada píxel de borde frente a la media de los exteriores a ≤ 2 px.
- **Interactuable:** rectángulos de `describe().marca`. Cada anillo como línea de 1 px frente al fondo local a 3–6 px del anillo exterior, sin el perímetro de los corchetes. Corchetes: esquinas de 4 px.
- **Salida:** rectángulos de `describe().senalSalida`. Marco (sin panel ni pictograma) frente a los píxeles a 1–2 px; panel (sin pictograma) frente al muro a 3–7 px y a 10–20 px. Lo mismo en gris. Cambio frente a la ronda 2: añado «marco/aro» y «panel/muro», porque la señal pasó a leerse clara sobre oscuro. La cifra de la ronda 2 (marco frente al muro a 3–7 px) da ahora 1,70–2,66, salvo `salida-en-cono` (7,19), y ya no describe la lectura.
- **Obstáculos:** componentes de la capa `base` que pisan una celda sólida de `describe().solid`, más las celdas sólidas sin objeto. Por cada lado, sólo los píxeles de borde a ≤ 96 px de los pies, con suelo transitable delante. Cara (franja de 3–8 px dentro) y línea (la mejor de las filas −2…+4 respecto al borde; −1 es la línea de contacto clara), frente a la franja de suelo a 3–8 px. Gana la mayor de las dos y se da el peor lado.
- **Colisión frente al dibujo:** por celda sólida y por cada lado que da a suelo, distancia desde el borde de la celda hasta el primer píxel dibujado del objeto (capa `base`), más lo que el dibujo sobresale fuera de la celda.
- **Focos y oscuridad:** % de píxeles con L < 0,05, con L > 0,1 (frío si B ≥ R) y cálidos (R − B > 40 y L > 0,08); mediana y RGB medio de la sombra. La misma medida sobre `lobby-luz.jpg`, en los dos recortes citados. Perfil radial: luminancia media del suelo libre por anillos de 16 px desde los pies.
- **Parpadeo:** serie de 20 s de `emergency-flicker` y `emergency-flicker-reduced`. Suelo a 24–96 px de los pies (y > 64) y pared bajo la lámpara (`296,4,48,56`).
- **Pisos:** ΔE76 medio por píxel entre pares de `grade-piso-N`, \|ΔL\*\| medio y % de píxeles con \|ΔL\*\| > 5. Hoja de las cinco en gris revisada a ojo.
