# Informe — Diseño y lectura — Ronda 2
**Veredicto:** rechazado
**Build / commit:** `0f5dc4c` (capturas de `artifacts/ronda-2/`, idénticas píxel a píxel a las que regeneré desde `dist/` en las 21 escenas)   **Comparado con:** ronda 1 (`e32aaa1`)

Los dos bloqueantes de la ronda 1 quedan corregidos: los obstáculos medidos entonces pasan de 1,00–1,44 a 4,24–4,60, y el marco de la señal de salida da 4,08–6,34 frente al muro. Quedan dos bloqueantes nuevos:
- **D2:** el lado oeste del sillón sobre la alfombra se queda en 1,70–1,90 en las cinco escenas `grade-piso-N`.
- **AC-10:** en escala de grises los pisos 1 y 4 son indistinguibles y el 3 y el 5 sólo se separan por la lluvia.

La luz de lectura fría arregla la lectura, pero se come la tensión. El cuadro pasa de un 92–99 % de oscuridad a un 72–77 %, frente al 93 % de la referencia, y el parpadeo de emergencia deja de percibirse cerca de Daniel.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| D1 | Daniel siempre distinguible | 8 | = (8) |
| D2 | Colisiones próximas | 7 | +2 (5) |
| D3 | Interactuable seleccionado | 8 | = (8) |
| D4 | Salida | 8 | +2 (6) |
| D5 | Composición y focos | 6 | −1 (7) |
| D6 | Identidad por piso | 5 | n/a (sin nota en la ronda 1) |
| D7 | Inquietud en lo cotidiano | 5 | −2 (7) |
| D8 | Áreas seguras de UI | sin nota (ninguna captura lleva controles táctiles) | = |

## Hallazgos
Las regiones van en `x,y,w,h` sobre la `.interno.png` de la escena citada (`artifacts/ronda-2/fotos/`). Las razones son WCAG, medidas por mí; entre paréntesis, con brillo al 50 % simulado. El método está al final.

| ID | Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|---|
| DL-101 | D2, AC-01, invariante «peor obstáculo a ≤ 3 tiles ≥ 3:1» | `bloqueante` | En `grade-piso-1`…`grade-piso-5`, el sillón (`187,247,42,50`, sólido en la celda 6,11) tiene el lado oeste a 77 px de los pies de Daniel. Ese lado da 1,82 / 1,84 / 1,78 / 1,70 / 1,90 (1,37–1,48) frente a la alfombra contigua (`179,247,6,30`, luminancia 0,044–0,061). Muestreo directo: contorno `N0` 0,006, brazo 0,106, alfombra 0,057. Lo que separa el sillón de la alfombra es casi sólo el tono (rosa frente a azul): en gris, 1,5–1,9 (recorte en gris revisado). El hueco de 1 tile entre sofá y sillón es transitable. La luz de lectura no lo arregla porque la alfombra tiene albedo oscuro aunque esté a plena baliza. Los lados norte y este del mismo sillón dan 4,12–4,69. | Línea de contacto doble, como el doble anillo del interactuable. Junto a la `N0` actual, añadir 1 px `N7` del lado del suelo en props y muros cuando el suelo contiguo, ya iluminado, tenga luminancia < 0,112. Así uno de los dos lados llega a 3:1 sobre cualquier suelo. Las medidas, en `content/balance/light.json` (`contactLine`). |
| DL-102 | D2 (mobiliario bloqueante distinguible del suelo transitable) | `mayor` | La colisión del mostrador ocupa las celdas (2..5, 5..6). Dentro de la U del mostrador queda una franja sólida dibujada como baldosa: `92,160,72,22` en `worst-case-dark`, `worst-case-dark-piso-1`, `high-contrast`, `high-contrast-pulso-bajo` y `salida-en-cono` (borde norte 1,16 frente al suelo). Además, `165,160,27,64` en las mismas escenas da 1,83–1,85, y `165,72,27,64` en `grade-piso-N` da 1,08. Daniel choca 22 px antes de ningún borde visible, justo delante de la llave. Pasa lo mismo, más pequeño, con la celda del carro y la fregona: `327,260,20,32` en `halo` (1,04) y `263,232,20,32` en `lamp-cone-W` (1,03). | En `content/levels/sala-prueba.json`, dejar transitables las celdas (3,5) y (4,5), o rellenar el hueco de la U con arte del mostrador (estante interior) para que la colisión coincida con lo que se ve. |
| DL-103 | D1, oclusión (`visual-style.md` §3) | `menor` | En `oclusion-columna`, la regla se cumple: la parte tapada se dibuja con contorno `N7` (`#B9B2A4`). Pero sobre la tapa iluminada de la columna (`289,130,30,26`, luminancia 0,314) ese contorno (0,448) sólo da 1,37:1. La parte visible de Daniel sí da 5,15 (3,35). | Contorno de oclusión doble: `N7` por fuera y `N0` por dentro, 1 px cada uno, para que uno de los dos llegue a 3:1 sobre un oclusor claro u oscuro. |
| DL-104 | D2 / D4, margen con brillo al 50 % (AC-01) | `menor` | Todo el sistema de lectura queda justo en 3:1 al 100 % y por debajo al 50 %. Peor obstáculo real a ≤ 96 px: 4,24–4,60 (2,73–2,91) en todas las escenas oscuras. Marco de la señal frente al muro: `lamp-cone-N` `180,9,24,16` 4,48 (2,81); `lamp-cone-E` 4,68 (2,91); `worst-case-dark-piso-1` `244,9,24,16` 4,81 (2,98); `oclusion-columna` 4,78 (2,96). Con suelo y muro a luminancia 0,19–0,21, una línea `N0` no puede pasar de 2,9 al 50 %. | Lo resuelve el fix de DL-101 (línea `N7` contigua a la `N0`) sin subir la luz. Si no se adopta, la prueba humana de AC-01 en el Primario tiene que medir expresamente el mostrador, las columnas y la señal. |
| DL-105 | D7 (tensión) | `mayor` | La luz de lectura de Daniel tiene una meseta plena de 116 px de radio (7 tiles de diámetro) y cae a cero a 176 px. Píxeles con L > 0,1: 18,6–27,4 % del cuadro, frente a 0,9–7,0 % en las escenas oscuras de la ronda 1 y 2,9 % en `identidad/lobby-luz.jpg`. Oscuridad (L < 0,05): 72,2 % en `ambient-only`, 76,6 % en `worst-case-dark` y 65,6–69,5 % en `grade-piso-N`, frente a 98,8 / 94,2 % en la ronda 1 y 93 % en la referencia. A ≤ 116 px del centro de la luz sólo queda oscuro el 3–14 %. El parpadeo de emergencia no llega cerca de Daniel: en 20 s de `emergency-flicker`, el suelo a 24–96 px de Daniel varía 0,194–0,199 (2,5 %) y la pared bajo la lámpara (`296,4,48,56`) 0,179–0,204 (1,10:1), porque la baliza rellena la caída. Ejemplo: `worst-case-dark-piso-1`, disco `124,2,232,232`. | Quitar la meseta de `playerBeacon`: caída continua desde los pies y suelo de destino en luminancia ≈ 0,06 a 96 px (en vez de ≥ 0,16). La legibilidad de los bordes pasa a la línea doble de DL-101. Objetivo comprobable: la escena más oscura con ≥ 85 % de L < 0,05 y ≤ 8 % de L > 0,1. |
| DL-106 | D5 (un foco, sin competencia) | `mayor` | En todas las escenas, el foco dominante es el disco frío centrado en Daniel. No guía hacia el objetivo y compite con las fuentes cálidas: cuadro frío con L > 0,1 de 17,8–19,6 % frente a 3,2–9,2 % cálido en `lamp-cone-N/E/W`, `salida-en-cono` e `interactuable-en-cono`; 16,4–16,6 % frente a 8,4–9,5 % en `grade-piso-1/3/5`. En la referencia el único foco es la lámpara cálida (3,5 % cálido, 0,05 % frío). La baliza de salida añade un segundo disco frío en el muro, separado del de Daniel: `lamp-cone-N` `150,0,80,60`, `lamp-cone-E` `182,0,80,60`, `emergency-flicker` `150,0,80,60`. | Hacer que la superficie fría con L > 0,1 no supere a la cálida en las escenas con lámpara, cono o emergencia. Para eso, la baliza no suma luz en los píxeles donde una fuente cálida ya da la luminancia mínima (que hoy sólo «añade lo que falta» en valor, pero en color frío), y el `exitBeacon` se limita al marco de la señal (radio ≤ 16 px) en vez de iluminar el muro. |
| DL-107 | D6, AC-10 | `bloqueante` (rompe un AC de la spec) | Las cinco `grade-piso-N` son la misma sala del piso 1, con la misma cámara, los mismos props y las mismas fuentes. En color se distinguen (ΔE76 medio por píxel entre pares de 11,8 a 25,3). En escala de grises (`.interno.png` en gris, hoja revisada), **1 y 4** difieren \|ΔL\*\| 1,0 de media y sólo el 0,3 % de los píxeles más de 5 L\*, todos en `0,0,640,10`. **3 y 5** difieren 0,8 y 1,9 %: sólo la lluvia del 5. El 2 se separa porque levanta la sombra (L\* p50 21,1 frente a 6,0–15,6). No se ven partículas propias de los pisos 1–4 (polvo, estática, vapor, brasas) en ninguna foto. | Una sala de muestra por piso con el mini-kit de ese piso (suelo, muro, tres props) y su fuente propia (televisor, apliques, fuego, luna), como dice LOCK «Diferencias entre pisos que no dependen del color». Capturarlas con las partículas visibles en el fotograma. |
| DL-108 | M2, AC-09 (evidencia) | `menor` | `metricas.json › estilo.rejilla` baja de 100 a 17,15. Es sólo `interactuable-en-cono`: `describe().camera` da `y = 18,4` (`fracY 0,4`), o sea, la cámara aún no está en reposo cuando se toma la foto de 1280×720. Las otras 20 escenas dan 100. | En `content/capture/escenarios.json`, `interactuable-en-cono`: subir `warmupSteps` hasta que `fracX` y `fracY` sean 0, o hacer que la captura de fotos espere a esa condición. Lo ligo con MV-6. |

### Hallazgos de la ronda 1 de mi área
| ID | Estado | Cifra |
|---|---|---|
| DL-1 | **corregido** en las escenas que lo mostraban | Peor lado real a ≤ 96 px: `worst-case-dark` 4,24 (mostrador, norte); `ambient-only` 4,30; `halo` 4,32; `emergency-flicker` 4,39; `lamp-cone-*` 4,41–4,60; antes 1,00–1,44. Los lados inferiores de las columnas dan 4,42–4,61. El mismo invariante falla en un caso nuevo (DL-101) y por colisión sin arte (DL-102). |
| DL-2 | **corregido** | Señal de 24 × 16, marco `N0` de 2 px, panel `G2` y flecha `N0`. Marco frente a muro 4,08–6,34; panel frente a marco 8,30; flecha frente a panel 8,30. En gris: 4,03–6,00 / 6,17 / 6,17. Antes, panel frente a muro 1,38. |
| DL-3 | **sigue abierto** (pendiente de decisión humana; no lo puntúo como nuevo) | La salida queda fuera de cuadro en 8 de 21 escenas (`ambient-only`, `halo`, `lamp-cone-W`, `grade-piso-1…5`) y a medias en `interactuable-en-cono`: `exit.y = −9`, se ven 7 de 16 filas. |
| DL-4 | **corregido** | Con contraste reforzado el anillo `W4` ya no baja: 0,683 en los dos modos. Anillo frente a fondo local: 4,07 normal y 4,18 reforzado (3,47); frente a sus líneas `N0` contiguas, 14,66. En la fase baja del pulso el anillo se mantiene igual y sólo bajan los corchetes (3,26 → 2,08). M6 reforzado ≥ 4,5 frente al fondo no se alcanza (4,18), pero `W4` no puede dar más frente a un suelo de 0,126. Lo dejo como límite de la métrica, no como defecto. |
| DL-5 | **corregido** | Contorno de Daniel con razón < 1,5: 0 % en las 21 escenas (antes 10 % en `ambient-only` y 16 % en `lamp-cone-S`). |
| DL-6 | **corregido** | Suelo dentro del cono: p95 de luminancia 0,45–0,55 (antes 0,95). Por encima del anillo `W4` (0,683) sólo quedan píxeles sueltos de `lamp-cone-S` (máx. 0,72, < 0,1 % del cuadro). |
| DL-7 | **sigue** (pendiente de decisión humana) | La mancha radial sigue y ahora se ve más, sobre el suelo iluminado: `ambient-only` `262,165,48,32`, pegada a Daniel; `emergency-flicker` `265,205,55,35`. |
| DL-8 | **corregido** | Existe `worst-case-dark-piso-1` con la gradación del piso 1. `worst-case-dark` declara `floorGrade 4` en su escenario. |
| DL-9 | **parcial** | `metricas.json › lectura` añade `danielSilueta` (5,48), pero `interactuable` (1,00), `salida` (1,39) y `murosA3Tiles` (1,15) siguen siendo medias de rectángulo y contradicen las razones reales (4,07 / 4,81 / 4,24). |

## Contrastes medidos por escena
Brillo al 100 %; entre paréntesis, al 50 % simulado. «—» significa fuera de cuadro.

| Escena | Daniel: silueta / banda 2–6 px | Daniel: contorno, mediana | Daniel: % contorno ≥ 3 | Anillo `W4` / fondo | Línea `N0` / fondo | Corchetes / fondo | Salida: marco / muro | Peor obstáculo real a ≤ 96 px (lado) |
|---|---|---|---|---|---|---|---|---|
| `ambient-only` | 4,56 (3,03) | 6,13 (3,66) | 99 (96) | 12,66 (7,26) | 1,07 | 9,33 (5,47) | — | 4,30 (2,75) |
| `halo` | 4,51 (3,00) | 5,09 (3,13) | 92 (54) | 12,51 (7,21) | 1,08 | 9,22 (5,44) | — | 4,32 (2,76) |
| `worst-case-dark` | 5,48 (3,54) | 7,03 (4,11) | 100 (96) | 4,18 (3,47) | 3,25 (2,17) | 3,30 (2,79) | 5,49 (3,33) | 4,24 (2,73) mostrador N |
| `worst-case-dark-piso-1` | 5,18 (3,38) | 6,58 (3,89) | 100 (94) | 4,07 (3,40) | 3,33 (2,21) | 3,23 (2,74) | 4,81 (2,98) | 4,44 (2,85) mostrador N |
| `high-contrast` | 5,19 (3,38) | 6,57 (3,89) | 100 (96) | 4,18 (3,47); frente a `N0` 14,66 | 3,25 (2,17) | 3,26 (2,76) | 4,81 (2,98) | 4,44 (2,85) |
| `high-contrast-pulso-bajo` | 5,18 (3,38) | 6,58 (3,89) | 100 (96) | 4,17 (3,47); frente a `N0` 14,66 | 3,25 (2,17) | 2,08 (1,84) | 4,81 (2,98) | 4,45 (2,85) |
| `emergency-flicker` | 5,51 (3,51) | 6,80 (4,00) | 100 (99) | 12,64 (7,25) | 1,07 | 9,32 (5,47) | 4,48 (2,81) | 4,39 (2,79) |
| `emergency-flicker-reduced` | 5,86 (3,70) | 6,94 (4,07) | 100 (99) | 12,64 (7,25) | 1,07 | 9,31 (5,47) | 4,48 (2,81) | 4,39 (2,79) |
| `emergency-flicker-veto` | 5,96 (3,76) | 6,96 (4,08) | 100 (99) | 12,64 (7,25) | 1,07 | 9,32 (5,47) | 4,48 (2,81) | 4,39 (2,79) |
| `oclusion-columna` | 5,15 (3,35) parte visible; oculta 1,37 | 7,58 (4,41) | 93 (82) | 10,74 (6,62) | 1,26 | 7,95 (5,01) | 4,78 (2,96) | 3,22 (2,54) columna N |
| `lamp-cone-N` | 6,11 (3,85) | 6,68 (3,94) | 97 (96) | 12,63 (7,25) | 1,07 | 9,31 (5,46) | 4,48 (2,81) | 4,41 (2,81) |
| `lamp-cone-E` | 5,38 (3,46) | 6,58 (3,89) | 99 (95) | 12,46 (7,20) | 1,09 | 9,19 (5,43) | 4,68 (2,91) | 4,48 (2,86) |
| `lamp-cone-S` | 4,71 (3,12) | 4,95 (3,05) | 89 (53) | 12,31 (7,15) | 1,10 | 9,08 (5,39) | 4,89 (3,02) | 4,60 (2,91) |
| `lamp-cone-W` | 5,42 (3,50) | 6,62 (3,92) | 99 (98) | 12,87 (7,32) | 1,05 | 9,48 (5,51) | — | 4,42 (2,81) |
| `salida-en-cono` | 6,16 (3,88) | 6,86 (4,04) | 98 (94) | 4,10 (3,42) | 3,31 (2,20) | 3,25 (2,76) | 6,34 (3,77) | 4,44 (2,85) |
| `interactuable-en-cono` | 5,13 (3,34) | 6,63 (3,92) | 97 (91) | 2,24 (2,08) | 6,05 (3,62) | 1,86 (1,74) | 4,08 (2,60), parcial | 4,49 (2,86) |
| `grade-piso-1` | 6,00 (3,80) | 6,82 (4,02) | 98 (94) | 5,58 (4,32) | 2,43 | 4,30 (3,39) | — | **1,82 (1,43) sillón O** |
| `grade-piso-2` | 6,15 (4,01) | 7,49 (4,48) | 98 (96) | 4,49 (3,67) | 3,02 | 3,52 (2,93) | — | **1,84 (1,46)** |
| `grade-piso-3` | 6,09 (3,90) | 6,53 (3,90) | 98 (95) | 5,22 (4,11) | 2,60 | 4,04 (3,24) | — | **1,78 (1,44)** |
| `grade-piso-4` | 6,16 (3,87) | 7,08 (4,14) | 99 (95) | 5,52 (4,28) | 2,46 | 4,26 (3,37) | — | **1,70 (1,37)** |
| `grade-piso-5` | 5,53 (3,58) | 6,16 (3,72) | 96 (93) | 5,11 (4,05) | 2,66 | 3,96 (3,20) | — | **1,90 (1,48)** |

Lectura por criterio:
- **D1:** la silueta frente a la banda nunca baja de 4,51 (3,00 al 50 %) y ningún tramo del contorno queda por debajo de 1,5. Al 50 %, el porcentaje de contorno ≥ 3 cae al 53–54 % en `halo` y `lamp-cone-S`, con mediana 3,05–3,13: hay margen, pero poco.
- **D3:** se cumple siempre la regla del doble anillo: una de las dos líneas (`W4` o `N0`) da ≥ 3:1, también al 50 %. Dentro del cono el anillo `W4` pierde protagonismo (2,24; corchetes 1,86) y la selección la sostiene la línea `N0` (6,05). Lo dejo en la tabla, sin hallazgo propio.
- **D4:** dentro de cuadro y en escala de grises, la señal se identifica por forma: rectángulo oscuro, panel claro y flecha oscura (marco/muro 4,03–6,00; panel/marco 6,17; flecha/panel 6,17). La media de la señal completa frente al muro da 1,01–1,28 porque la señal es de dos tonos que se compensan. Esa media no mide lectura; por eso uso el marco como línea, según el método acordado. El panel `G2` frente al muro iluminado da 1,31–2,04: la señal no depende del verde, depende del marco.

### Métricas de mi área (rúbrica §7 y reglas comunes)
- **M5** (≥ 3, propuesta): 5,48 (3,54) en `worst-case-dark`, la escena más oscura de la ronda (76,6 % de L < 0,05). Pasa. En la ronda 1, 3,33 en la más oscura.
- **M6** (≥ 3 normal, ≥ 4,5 reforzado, propuestas): normal, mínimo 4,07 con `W4` y 2,24 dentro del cono, donde `N0` da 6,05. Reforzado: 4,18 frente al fondo y 14,66 frente a sus `N0`. Ver DL-4.
- **M7:** no hay texto de UI en ninguna captura. Sin medida.
- **M2:** 17,15 por `interactuable-en-cono` (DL-108); 100 en las otras 20 escenas.
- **Invariante de obstáculos** (peor obstáculo a ≤ 3 tiles ≥ 3:1): pasa en 16 de 21 escenas; falla en las 5 `grade-piso-N` (DL-101). Contando las celdas sólidas sin arte (DL-102), falla también en otras 7 escenas.
- **Invariante de salida** (señal completa ≥ 3:1 frente al muro, también en gris): pasa en las 13 escenas con la señal en cuadro (4,08–6,34; gris 4,03–6,00).
- **Sólo color:** ningún invariante depende sólo del color salvo el lado oeste del sillón sobre la alfombra (DL-101). El panel verde de la salida no es necesario para identificarla.

### D5 y D7, en detalle
La luz de lectura resuelve D1–D4 iluminando de forma pareja una zona de 7 tiles de diámetro alrededor de Daniel, con un azul frío (`#9DB4D6` en el piso 1). Se lee como un foco cenital que sigue al jugador. La referencia `identidad/lobby-luz.jpg` hace lo contrario: penumbra general baja, una única fuente cálida y Daniel sin foco propio. Lo que se pierde:
1. **Oscuridad:** ver la tabla de DL-105.
2. **El cálido como foco:** en las escenas con cono, la superficie fría iluminada dobla a la cálida (DL-106).
3. **El parpadeo:** a ≤ 3 tiles de Daniel el episodio varía el suelo un 2,5 %. La baliza «sólo añade lo que falta» y por eso rellena justo la caída que debía inquietar.

Lejos del disco la sala sigue negra y conserva algo de tensión (por eso no bajo de 5). La mancha del suelo (DL-7) queda ahora en el centro de la zona más iluminada.

### D6 y AC-10: qué limita la prueba
Las cinco escenas usan la misma sala del piso 1, la misma cámara (0,88) y la misma posición de Daniel. Por construcción, los criterios de AC-10 «materiales» y «silueta de props» son idénticos en los cinco, y «luz» también (lámpara de recepción y cono iguales). Sólo pueden diferir la gradación y las partículas. De las partículas, en una foto fija sólo se ve la lluvia del piso 5. Así que la prueba sólo mide si la gradación sobrevive al gris, y para 1–4 y 3–5 no sobrevive. Tampoco se puede juzgar la lectura propia de cada piso (pasillo, agua, hueco en el forjado, horizonte) que pide LOCK.

## Regresiones
- **M2** (`estilo.rejilla`): 100 → 17,15 (margen −0,5 pt). Causa: cámara en `fracY 0,4` en `interactuable-en-cono` (DL-108).
- **M4** (`luz.oscuridad`, escena `worst-case-dark`): 94,2 → 76,6 % (margen ±5 pt). Por la escena más oscura de cada ronda: 98,8 → 76,6 %. Queda dentro del 55–80 original, pero fuera del 85–95 de la recalibración propuesta y lejos del 93 % de la referencia. La M4 es del crítico de Estilo; la cito como prueba de D7.
- **D5:** 7 → 6. **D7:** 7 → 5.
- `metricas.json › lectura.murosA3Tiles` 1,15 y `lectura.interactuable` 1,00 siguen siendo medias de rectángulo, no regresiones de lectura (ver DL-9).

## Lo que no pude verificar
- **D8 y M7:** ninguna captura (tampoco las de 844×390@3 y 915×412@2,625) lleva stick, botones ni texto de UI.
- **D3, «distinguible del resto»:** la sala sigue teniendo un solo interactuable. No puedo comparar el seleccionado con uno no seleccionado.
- **AC-01 en el móvil Primario con brillo real al 50 %:** mi simulación (×0,5 en luminancia lineal) es una aproximación. En un móvil, el 50 % del control suele dar menos luz, así que DL-104 podría ser peor de lo medido.
- **Partículas de los pisos 1–4 en movimiento:** sólo tengo fotos fijas. Una hoja de fotogramas por piso podría mostrar polvo, estática, vapor o brasas que no salen en la foto.
- **Que el sillón y la U del mostrador bloqueen de verdad durante el juego:** lo deduzco de `describe().solid` y de la base de objetos. No moví a Daniel contra ellos (la escena del puente no tiene R-02).
- **Fase alta del parpadeo de emergencia en foto:** el escenario sólo admite `low`. La medí con una serie de 20 s (1 lectura cada 3 pasos), no con una foto.

### Método
- **Evidencia:** las `.interno.png` de `artifacts/ronda-2/fotos/`. Para tener máscaras exactas regeneré las 21 escenas desde `dist/` con `window.__capture` (`load`, `step 30`, `pixels('final' | 'base')`, `describe()`). Script en `/private/tmp/claude-501/critica-diseno-lectura/`. Todas las `final` coinciden píxel a píxel con las `.interno.png` publicadas.
- **Contraste:** luminancia relativa WCAG por píxel; razón = (L mayor + 0,05) / (L menor + 0,05). Brillo al 50 %: L × 0,5 manteniendo el término 0,05. Gris: Y′ Rec. 601 sobre sRGB, linealizada y con la misma fórmula.
- **Daniel:** silueta exacta tomada de la capa `base` (el id de Daniel; en la oclusión, sólo la parte visible). Silueta frente a la banda de 2–6 px fuera (distancia de Chebyshev). Contorno: cada píxel de borde frente a la media de los píxeles exteriores a ≤ 2 px; doy mediana, % ≥ 3 y % < 1,5.
- **Interactuable:** rectángulos de `describe().marca`. Cada anillo como línea de 1 px. `W4` frente a sus vecinos a 1 px fuera de los anillos y frente al fondo local a 3–6 px del anillo exterior, sin el perímetro de los corchetes. Corchetes: esquinas de 4 px del perímetro de `corchetes`.
- **Salida:** rectángulos de `describe().senalSalida`. Marco (el `marco` sin `panel`), panel (sin pictograma) y pictograma, frente al muro a 3–7 px del marco. Escala de grises para los mismos pares.
- **Obstáculos:** objetos = componentes de la capa `base` que pisan una celda sólida de `describe().solid`, más las celdas sólidas sin objeto. Estas se separan en muros (dentro de `describe().muros`) y «huellas sin arte» (DL-102). Por cada lado (N, S, E, O), sólo los píxeles de borde a ≤ 96 px de los pies de Daniel y con 1–8 px de suelo transitable delante. Cara = franja de 3–8 px dentro frente a franja de 3–8 px de suelo. Línea = la mejor de las filas −2…+4 respecto al borde frente a esa misma franja de suelo. Valor del lado = el mayor de los dos; se da el peor lado. También comprobé tramos de 32 px; no cambia ningún veredicto.
- **Focos y oscuridad:** % de píxeles con L < 0,05, con L > 0,1 (frío si B ≥ R) y cálidos (R − B > 40 y L > 0,08); la misma medida sobre `identidad/lobby-luz.jpg`. Parpadeo: luminancia media del suelo a 24–96 px de los pies y de la pared bajo la lámpara, en una serie de 20 s de `emergency-flicker`.
- **Pisos:** ΔE76 medio por píxel entre pares de `grade-piso-N`, \|ΔL\*\| medio y % de píxeles con \|ΔL\*\| > 5. Hoja de las cinco en gris revisada a ojo.
