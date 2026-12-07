# Hallazgos de los críticos

Severidad: `bloqueante` (rompe un invariante del GDD o un AC), `mayor`, `menor`. Estado: `abierto`, `corregido`, `no se corrige` (con motivo), `regresión`.

La evidencia completa (archivo, región y fix propuesto) está en el informe de cada crítico; aquí va el puntero. «Destino» es el seguimiento que pide la [rúbrica §9](RUBRICA.md): quién lo lleva y en qué ronda. `personas` = espera una decisión de William o Mario y no se resuelve en código. El reparto de la ronda 2 está razonado en [ronda-1/diagnostico.md](ronda-1/diagnostico.md).

Un hallazgo pasa a `corregido` cuando un crítico que no lo construyó lo comprueba en la ronda siguiente, no cuando el constructor lo entrega.

## Ronda 1

Informes: [estilo](ronda-1/estilo.md), [movimiento](ronda-1/movimiento.md), [rendimiento](ronda-1/rendimiento.md), [accesibilidad y código](ronda-1/accesibilidad-codigo.md), [diseño y lectura](ronda-1/diseno-lectura.md).

### Estilo

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| ES-1 | 1 | Estilo | E8, proyección: `cajas` y `fregona` en isométrico | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | 70fa518 |
| ES-2 | 1 | Estilo | LOCK (Sombra): `sombra_retroceso` con púas | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | 70fa518 |
| ES-3 | 1 | Estilo | LOCK (Ana) / D7: `ana_frente_cabizbaja` se lee como amenaza | mayor (posible bloqueante) | estilo.md › Kit | abierto | personas (William y Mario) | — |
| ES-4 | 1 | Estilo | E2: abrigo del Vigía demasiado oscuro y con estrías | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-5 | 1 | Estilo | E2, luz plana: `fregona` con `W3` pintado | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | 70fa518 |
| ES-6 | 1 | Estilo | E2 / E8: Daniel con ~25 colores por celda y franja naranja al sur | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | a613de5 |
| ES-7 | 1 | Estilo | E3: `columna` se lee hueca | mayor | estilo.md › Kit | parcial: cara/suelo 1,30, 1,51 y 1,02 bajo luz | Kit, ronda 2 | 207281d |
| ES-8 | 1 | Estilo | E6: `muro_tapa` plana, el remate no cierra la sala | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | 70fa518 |
| ES-9 | 1 | Estilo | E3 / E6: moqueta plana y madera que parece pizarra | mayor | estilo.md › Kit | corregido (ronda 2) | Kit, ronda 2 | 70fa518 |
| ES-10 | 1 | Estilo | E1: contorno mezcla `X-negro` y `N0` | menor | estilo.md › Kit | abierto: 54 celdas con `X-negro`; Daniel ya sólo `N0` | Kit, ronda 3 | — |
| ES-11 | 1 | Estilo | E3: `muro_n_escalera` se lee como escalera de mano | menor | estilo.md › Kit | abierto | Kit, ronda 3 | — |
| ES-12 | 1 | Estilo | E6: `nota` y `nota_leida` casi iguales, sin renglones | menor | estilo.md › Kit | abierto | Kit, ronda 3 | — |
| ES-13 | 1 | Estilo | E2: extintor granate (`R2` reservado) | menor | estilo.md › Kit | abierto | Kit, ronda 3 (anotar en LOCK) | — |
| ES-14 | 1 | Estilo | Proceso: hojas de contacto anteriores al atlas y a escala no uniforme | menor | estilo.md › Kit | parcial: falta la hoja completa del kit a 1:1 y ×2 | Kit, ronda 2 (hojas ×4 uniformes) | — |
| ES-15 | 1 | Estilo | E4: el núcleo del cono satura a casi blanco | mayor | estilo.md › Render | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| ES-16 | 1 | Estilo | E4 / E5: sombra ambiente gris lavanda y levantada | mayor | estilo.md › Render | corregido en el tono (ronda 2); el valor sigue en ES-102 | Render, ronda 2 (con el suelo de legibilidad de D1–D4) | 0f5dc4c |
| ES-17 | 1 | Estilo | E5 / D5: 27 % de cuadro cálido y cuatro focos que compiten | mayor | estilo.md › Render | corregido (ronda 2; el piso 2 sigue en ES-106) | Render, ronda 2 | 0f5dc4c |
| ES-18 | 1 | Estilo | E4 / D6: gradaciones de los pisos 2 y 5 casi iguales | mayor | estilo.md › Render | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| ES-19 | 1 | Estilo | E5: `worst-case-dark` usa la gradación del piso 4 sobre el kit del piso 1 | menor | estilo.md › Render | corregido (ronda 2) | Render, ronda 2 (escenario nuevo) | 0f5dc4c |

### Movimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| MV-1 | 1 | Movimiento | V2 / M10: el pie patina 2,4 px al este | mayor | movimiento.md › Hallazgos | no se corrige: el patinaje se acepta como estilización a 4 tiles/s (Mario); M10 pasa a informativa | — | `63caf6f` |
| MV-2 | 1 | Movimiento | V2 / M10 / V1: ~6 px de deslizamiento al norte y al sur | mayor | movimiento.md › Hallazgos | no se corrige: el patinaje se acepta como estilización a 4 tiles/s (Mario); M10 pasa a informativa | — | `63caf6f` |
| MV-3 | 1 | Movimiento | Cadencia 1,7–2,6 veces más rápida que el clip (80 px/s) | mayor | movimiento.md › Hallazgos | cerrado por decisión: 4 tiles/s en `player.json`; cadencia derivada (2 pasos/s provisional) | personas (William: ajustar la cadencia por sensación) | `63caf6f` |
| MV-4 | 1 | Movimiento | Falta caminar con lámpara | mayor | movimiento.md › Hallazgos | corregido (ronda 2) | Kit (celdas) y Render (datos), ronda 2 | a613de5 |
| MV-5 | 1 | Movimiento | El reposo lateral reutiliza una celda de paso | menor | movimiento.md › Hallazgos | corregido (ronda 2) | Kit (`daniel_reposo_e`) y Render, ronda 2 | 0f5dc4c |
| MV-6 | 1 | Movimiento | Cámara con posición fraccionaria en el 28 % de los pasos | menor | movimiento.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 (falta captura con fracción ≠ 0) | 455073d |
| MV-7 | 1 | Movimiento | Bamboleo de 1 px y retroceso de la cámara al girar | menor | movimiento.md › Hallazgos | abierto: Daniel oscila 2 px físicos a 20 Hz | Render, ronda 3 | — |
| MV-8 | 1 | Movimiento | El parpadeo se lee como un corte de luz (`slotS` 1,1) | menor | movimiento.md › Hallazgos | abierto | personas: qué cuenta como «destello» (GDD) | — |
| MV-9 | 1 | Movimiento | `Reducir parpadeo` dura 3 s, por encima del tope de 2 s | menor | movimiento.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 (`durationS` 2,0, `depth` 0,2) | 0f5dc4c |
| MV-10 | 1 | Movimiento | La medida de parpadeo del arnés es poco fiable | menor | movimiento.md › Hallazgos | parcial: ve el modo normal; el reducido no | Herramientas, ronda 3 | — |
| MV-11 | 1 | Movimiento | «Nunca en transición» no se verifica | menor | movimiento.md › Hallazgos | corregido en la escena de veto; queda MV-106 | Render, ronda 2 (con AC-3) | 0f5dc4c |

### Rendimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| RD-1 | 1 | Rendimiento | P1 / M12: las cifras son el periodo del vsync, no el coste | mayor | rendimiento.md › Hallazgos | corregido (ronda 3) | Medición, ronda 2 | d0b658f |
| RD-2 | 1 | Rendimiento | P1, P2: la escena medida no es el peor caso | mayor | rendimiento.md › Hallazgos | corregido (ronda 3) | Medición, ronda 2 | 455073d |
| RD-3 | 1 | Rendimiento | P2 / AC-06: nada de lo medido vale para el móvil | mayor | rendimiento.md › §8 | abierto | personas (Mario): Primario P-04 y prueba con `medicion.html` | — |
| RD-4 | 1 | Rendimiento | P1: visibilidad recalculada cada fotograma | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-5 | 1 | Rendimiento | P7: `bayer4` con índice dinámico y bucle de balizas | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 (medir antes en el Primario) | — |
| RD-6 | 1 | Rendimiento | P6: carga serial de atlas con `readPixels` síncrono | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-7 | 1 | Rendimiento | P7: el nivel `baja` sólo ahorra un 12–14 % | mayor | rendimiento.md › §7 | parcial y peor: −4 % a 14 % con canvas de móvil (ver RD-203) | Render, ronda 2 | — |
| RD-8 | 1 | Rendimiento | P3 / M14: cuatro cifras distintas de draw calls | menor | rendimiento.md › Hallazgos | corregido (ronda 2) | Medición, ronda 2 | 4b80cb9 |
| RD-9 | 1 | Rendimiento | P3: una textura por celda para silueta y contorno | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-10 | 1 | Rendimiento | P4: M15 no cuenta el búfer del canvas | menor | rendimiento.md › Hallazgos | corregido (ronda 2) | Medición, ronda 2 | 4b80cb9 |
| RD-11 | 1 | Rendimiento | P1: asignaciones por fotograma en `RoomView` y las pasadas | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |

### Accesibilidad y código

Los IDs `AC-n` de esta tabla son hallazgos del crítico; no confundir con los criterios de aceptación `AC-01`…`AC-11` de la spec (con dos cifras).

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| AC-1 | 1 | Accesibilidad y código | A2: los ajustes no persisten | mayor | accesibilidad-codigo.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| AC-2 | 1 | Accesibilidad y código | A2: ajustes inalcanzables fuera de `?debug` | mayor | accesibilidad-codigo.md › Hallazgos | abierto | personas: el control visible es interfaz (VS-15, sin decidir); no se dan AC-04 y AC-05 por cerrados | — |
| AC-3 | 1 | Accesibilidad y código | A1: sin veto al parpadeo en transición ni con input crítico | mayor | accesibilidad-codigo.md › Hallazgos | corregido (ronda 2); queda AC-106 | Render, ronda 2 | 0f5dc4c |
| AC-4 | 1 | Accesibilidad y código | A8: tests de parpadeo con 5 semillas y parámetros fijos | menor | accesibilidad-codigo.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 (junto a AC-3) | 0f5dc4c |
| AC-5 | 1 | Accesibilidad y código | A8: sin test de AC-01, AC-05 ni AC-11 | mayor | accesibilidad-codigo.md › Hallazgos | corregido en la lógica (ronda 2) | Render, ronda 2 (balizas y aviso sin WebGL) | 0f5dc4c |
| AC-6 | 1 | Accesibilidad y código | A8: `npm test` no ejecuta `assets:check`; no hay CI | mayor | accesibilidad-codigo.md › Hallazgos | parcial: manifiesto en `npm test`; sin CI | Render, ronda 2 (test del manifiesto); la CI llega al rebasar sobre R-01 (Mario) | 0f5dc4c |
| AC-7 | 1 | Accesibilidad y código | A6: medidas del anillo y del glifo de salida en el código | mayor | accesibilidad-codigo.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| AC-8 | 1 | Accesibilidad y código | A6: colores fuera de la paleta en código y HTML | menor | accesibilidad-codigo.md › Hallazgos | abierto; crece con `medicion.html` | Render, ronda 3 | — |
| AC-9 | 1 | Accesibilidad y código | A6: textos visibles en duro | menor | accesibilidad-codigo.md › Hallazgos | corregido (ronda 3) | Render, ronda 2 | 455073d |
| AC-10 | 1 | Accesibilidad y código | A6: número de pisos fijo en el validador | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-11 | 1 | Accesibilidad y código | Sólo 4 balizas de salida; la quinta se descarta sin aviso | menor | accesibilidad-codigo.md › Hallazgos | parcial: una segunda salida se descarta sin aviso (`RoomView.ts:237`) | Render, ronda 3 | — |
| AC-12 | 1 | Accesibilidad y código | A5: detector de fronteras incompleto | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-13 | 1 | Accesibilidad y código | A7: ADR-002 sin aceptar; `ffmpeg` y `msedge` fuera de ADR | menor | accesibilidad-codigo.md › Hallazgos | abierto (ADR-002 fusionado en `main` con la PR #8; falta rebasar y quitar `msedge`) | Render, ronda 3 | — |
| AC-14 | 1 | Accesibilidad y código | Scripts con fallos silenciosos | menor | accesibilidad-codigo.md › Hallazgos | abierto | Herramientas, ronda 3 | — |
| AC-15 | 1 | Accesibilidad y código | A6 / A9: `debug` dentro del bundle de producción | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-16 | 1 | Accesibilidad y código | A9: referencias de `assets/source/refs` fuera del manifiesto | menor | accesibilidad-codigo.md › Hallazgos | abierto | Kit, ronda 3 | — |

### Diseño y lectura

Veredicto del crítico: **rechazado** (dos bloqueantes). La ronda 1 no pasa (rúbrica §9.1).

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| DL-1 | 1 | Diseño y lectura | D2 / AC-01: ningún obstáculo a ≤ 3 tiles llega a 3:1 en las escenas oscuras (1,00–1,44) | bloqueante | diseno-lectura.md › Hallazgos | corregido (ronda 2): 4,24–4,60 a brillo pleno | Render (luz mínima de lectura) y Kit (línea de contacto), ronda 2 | 0f5dc4c |
| DL-2 | 1 | Diseño y lectura | D4 / AC-01: el panel de la señal de salida no se separa del muro por valor (1,38); depende del verde | bloqueante | diseno-lectura.md › Hallazgos | corregido (ronda 2): 4,08–6,34 | Render, ronda 2 (señal ≥ 24 × 16, medidas en `ui.json`) | 0f5dc4c |
| DL-3 | 1 | Diseño y lectura | La salida queda fuera de cuadro sin indicador en tres escenas | mayor | diseno-lectura.md › Hallazgos | abierto | personas: marca de borde o acotar AC-01 a «en cuadro» (spec) | — |
| DL-4 | 1 | Diseño y lectura | D3 / M6: con contraste reforzado el anillo baja de 8,12 a 4,10 | menor | diseno-lectura.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| DL-5 | 1 | Diseño y lectura | D1: la cabeza de Daniel se funde con el suelo en `ambient-only` | menor | diseno-lectura.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 | 0f5dc4c |
| DL-6 | 1 | Diseño y lectura | D5: el suelo dentro del cono supera al anillo de selección | menor | diseno-lectura.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 (con ES-15) | 0f5dc4c |
| DL-7 | 1 | Diseño y lectura | D7: la mancha radial del suelo se lee como sangre | menor | diseno-lectura.md › Hallazgos | abierto | Kit, ronda 3 | — |
| DL-8 | 1 | Diseño y lectura | D6: `worst-case-dark` y `high-contrast` con gradación sepia sobre el piso 1 | menor | diseno-lectura.md › Hallazgos | corregido (ronda 2) | Render, ronda 2 (con ES-19) | 0f5dc4c |
| DL-9 | 1 | Diseño y lectura | `metricas.json › lectura` mide medias de rectángulo; no vale para M5 ni M6 | menor | diseno-lectura.md › Hallazgos | parcial: silueta de Daniel sí; interactuable, salida y muros no | Herramientas, ronda 2 o 3; fijar el método en la rúbrica §10 | 0f5dc4c |

## Ronda 2

Informes: [estilo](ronda-2/estilo.md), [diseño y lectura](ronda-2/diseno-lectura.md), [movimiento](ronda-2/movimiento.md), [rendimiento](ronda-2/rendimiento.md), [accesibilidad y código](ronda-2/accesibilidad-codigo.md). Diagnóstico: [ronda-2/diagnostico.md](ronda-2/diagnostico.md). Build evaluado: render `0f5dc4c`.

### Estilo

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| ES-101 | 2 | Estilo | E5 / E4: la luz de lectura es un disco plano (L ≈ 0,20 hasta 127 px, 21,7 % del cuadro) | mayor | ronda-2/estilo.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 (forma de la luz de lectura) | 455073d |
| ES-102 | 2 | Estilo | E6: fuera del disco el suelo queda casi negro plano (L 0,005–0,007; referencia ≈ 0,016) | menor | ronda-2/estilo.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 | 455073d |
| ES-103 | 2 | Estilo | E7 / AC-09 / M2: con la cámara en fracción de píxel la imagen final sale interpolada (17,15 %) | bloqueante | ronda-2/estilo.md › Hallazgos | corregido (ronda 3): M2 100 % | Render, ronda 3 (presentación y captura) | 455073d |
| ES-104 | 2 | Estilo | E7: a DPR 2,625 el canvas se reescala con `image-rendering: auto` | menor | ronda-2/estilo.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 | 455073d |
| ES-105 | 2 | Estilo | E8: la señal de salida de 24 × 16 se lee como pegatina de interfaz | menor | ronda-2/estilo.md › Hallazgos | abierto (personas) | Kit o Render, ronda 3 (decide Visual) | — |
| ES-106 | 2 | Estilo | E4 / M3: pisos 2 y 3 con la temperatura contraria a su referencia; piso 2 con 11,3 % cálido | menor | ronda-2/estilo.md › Hallazgos | parcial: temperatura bien orientada; piso 2 verde azulado, piso 3 más claro y 10,1 % cálido | Render, ronda 3 | 455073d |

### Diseño y lectura

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| DL-101 | 2 | Diseño y lectura | D2: el lado oeste del sillón frente a la alfombra oscura da 1,70–1,90 | bloqueante | ronda-2/diseno-lectura.md › Hallazgos | corregido (ronda 3): 5,51–6,34 | Render, ronda 3 (línea de contacto doble) | 455073d |
| DL-102 | 2 | Diseño y lectura | D2: la colisión del mostrador cubre el hueco de la U, dibujado como baldosa (1,16); también carro y fregona | mayor | ronda-2/diseno-lectura.md › Hallazgos | parcial: la U es transitable; carro y fregona no (1,41) | Render, ronda 3 (datos de la sala) | 455073d |
| DL-103 | 2 | Diseño y lectura | D2: contorno de oclusión `N7` sobre la tapa iluminada de la columna, 1,37 | menor | ronda-2/diseno-lectura.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 | 455073d |
| DL-104 | 2 | Diseño y lectura | AC-01: al 50 % simulado obstáculos (2,73–2,91) y marco de salida (2,60–2,98) bajo 3:1 | menor | ronda-2/diseno-lectura.md › Hallazgos | parcial: al 50 %, 11 de 23 escenas bajo 3:1 (mín. 2,16) | Render, ronda 3 (con DL-101); prueba humana de AC-01 | 455073d |
| DL-105 | 2 | Diseño y lectura | D7 / D5: la luz de lectura se come la tensión (72–77 % de oscuridad; parpadeo casi invisible) | mayor | ronda-2/diseno-lectura.md › Hallazgos | corregido (ronda 3): 89,9–90,1 % de oscuridad; parpadeo visible | Render, ronda 3 (con ES-101) | 455073d |
| DL-106 | 2 | Diseño y lectura | D5: el disco frío domina sobre lo cálido y la baliza de salida añade otro | mayor | ronda-2/diseno-lectura.md › Hallazgos | parcial: el frío aún domina en 5 escenas | Render, ronda 3 | 455073d |
| DL-107 | 2 | Diseño y lectura | AC-10: en gris los pisos 1 y 4 son indistinguibles; 3 y 5 sólo por la lluvia | bloqueante | ronda-2/diseno-lectura.md › Hallazgos | propuesta en la PR #10 (una sola sala, el lobby; salas por piso a R-06/R-07), pendiente de William | personas (William) | PR #10 |
| DL-108 | 2 | Diseño y lectura | M2: la captura deja la cámara en `fracY` 0,4 | menor | ronda-2/diseno-lectura.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 (con ES-103) | 455073d |

### Movimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| MV-101 | 2 | Movimiento | V2 / M10: caminar con lámpara patina 1,8–2,2 px al N y al S | mayor | ronda-2/movimiento.md › Hallazgos | no se corrige: el patinaje se acepta como estilización a 4 tiles/s (Mario); M10 pasa a informativa | — | `63caf6f` |
| MV-102 | 2 | Movimiento | V1: reposo con lámpara en pose de zancada; `lampara_o` sin lente | menor | ronda-2/movimiento.md › Hallazgos | corregido (ronda 3) | Kit, ronda 3 | 207281d |
| MV-103 | 2 | Movimiento | V1: pop de pies al arrancar | menor | ronda-2/movimiento.md › Hallazgos | parcial: E/O corregidos; N/S con salto de piernas | Render, ronda 3 (`startCell`) | 455073d |
| MV-104 | 2 | Movimiento | V1: el cono no sale de la lámpara | menor | ronda-2/movimiento.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 (`cone.originOffsetPx`) | 455073d |
| MV-105 | 2 | Movimiento | V1 / D7: lente que salta de mano al S y `W3` en ojos y nariz | menor | ronda-2/movimiento.md › Hallazgos | corregido (ronda 3) | Kit, ronda 3 | 207281d |
| MV-106 | 2 | Movimiento | V4: con `Reducir parpadeo` el veto tarda hasta 2 s | menor | ronda-2/movimiento.md › Hallazgos | corregido (ronda 3); la rampa queda en el umbral (MV-201) | Render, ronda 3 (con AC-106) | 455073d |

### Rendimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| RD-101 | 2 | Rendimiento | P1: el reparto de GPU por pasada no vale (coste fijo de cada consulta) | menor | ronda-2/rendimiento.md › Hallazgos | parcial: sigue en RD-201 | Medición, ronda 3 | d0b658f |
| RD-102 | 2 | Rendimiento | P1: la cifra sin vsync está dominada por la sincronización | menor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3) | Medición, ronda 3 | d0b658f |
| RD-103 | 2 | Rendimiento | P2 / M13: el % de fotogramas largos cuenta el temblor del vsync | mayor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3): 0 largos y 0 perdidos a 60 fps | Medición, ronda 3 | d0b658f |
| RD-104 | 2 | Rendimiento | P1: en `perf-peor-caso` los pisos 3 y 4 no dibujan partículas | mayor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 | 455073d |
| RD-105 | 2 | Rendimiento | Avisos de «sin partículas» desfasados en JSON y página | menor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3) | Medición, ronda 3 | d0b658f |
| RD-106 | 2 | Rendimiento | P6: primer fotograma 2,21 s con 1,6 Mbps y caché fría | menor | ronda-2/rendimiento.md › Hallazgos | abierto | Render, ronda 4 | — |
| RD-107 | 2 | Rendimiento | P7: con canvas de móvil la presentación es la mitad del coste y `baja` no la toca | mayor | ronda-2/rendimiento.md › Hallazgos | abierto y peor: presentación ≈ mitad del coste con canvas de móvil | Render, ronda 3 o tras medir en el Primario | — |
| RD-108 | 2 | Rendimiento | P1: mallas de cono y halo reescritas cada fotograma | menor | ronda-2/rendimiento.md › Hallazgos | abierto: el halo domina el lote de alta | Render, ronda 4 | — |
| RD-109 | 2 | Rendimiento | P7: en bucle sin límite `baja` sale más lenta que `alta` | menor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3): explicado por la traza del proceso GPU | Medición, ronda 3 | d0b658f |
| RD-110 | 2 | Rendimiento | `medicion.html` en el móvil: tabla bajo el pliegue, sin pantalla completa, pierde medidas al recargar | menor | ronda-2/rendimiento.md › Hallazgos | corregido (ronda 3); queda RD-204 | Medición, ronda 3 (antes de la prueba de Mario) | d0b658f |
| RD-111 | 2 | Rendimiento | P1: `ParticlePass` crea 14 arrays por partícula y fotograma | menor | ronda-2/rendimiento.md › Hallazgos | abierto | Render, ronda 4 | — |

### Accesibilidad y código

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| AC-101 | 2 | Accesibilidad y código | A8: ningún test une `reduceFlicker` y el veto con la luz en pantalla | mayor | ronda-2/accesibilidad-codigo.md › Hallazgos | corregido en lo esencial (ronda 3); quedan AC-202 y AC-203 | Render, ronda 3 | 455073d |
| AC-102 | 2 | Accesibilidad y código | A1: `metricas.json › parpadeo` no ve el parpadeo (0 episodios) | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | corregido (ronda 3); queda AC-203 | Herramientas, ronda 3 (con MV-10) | 455073d |
| AC-103 | 2 | Accesibilidad y código | A9: 7 piezas dibujadas por código declaran «Generación asistida» como autor | bloqueante | ronda-2/accesibilidad-codigo.md › Hallazgos | corregido (ronda 3) | Kit, ronda 3 | 207281d |
| AC-104 | 2 | Accesibilidad y código | A9: `source` de 15 assets apunta a `artifacts/tools/`, fuera de git | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | corregido (ronda 3); queda AC-204 | Kit, ronda 3 | 207281d |
| AC-105 | 2 | Accesibilidad y código | A7: rama sin rebasar sobre el ADR-002 aceptado en `main` | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | abierto | personas (Mario): rebase y enmienda de ADR-002 para `sharp` en `npm test` | — |
| AC-106 | 2 | Accesibilidad y código | A1: con `Reducir parpadeo` el veto deja terminar la caída en curso | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | parcial: rampa en el umbral (AC-201) | Render, ronda 3 (con MV-106) | 455073d |
| AC-107 | 2 | Accesibilidad y código | `medicion.html` y `particulas.html` en el build de producción; `__capture` sin `?debug` | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | abierto | personas: decidir si la preview las publica; Render después | — |
| AC-108 | 2 | Accesibilidad y código | `temblorLuz` (piso 2, 2,5 Hz) sin tope de episodio | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | abierto | personas: ¿cuenta como parpadeo? | — |
| AC-109 | 2 | Accesibilidad y código | `legibility.test.ts` etiqueta la salida como AC-06 | menor | ronda-2/accesibilidad-codigo.md › Hallazgos | corregido (ronda 3) | Render, ronda 3 | 455073d |

## Ronda 3

Informes: [estilo](ronda-3/estilo.md), [diseño y lectura](ronda-3/diseno-lectura.md), [movimiento](ronda-3/movimiento.md), [rendimiento](ronda-3/rendimiento.md), [accesibilidad y código](ronda-3/accesibilidad-codigo.md). Diagnóstico: [ronda-3/diagnostico.md](ronda-3/diagnostico.md). Build evaluado: render `8681388`.

### Estilo

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| ES-201 | 3 | Estilo | E1 / E8: la línea de contacto clara se lee como contorno de interfaz (mismo trazo que el anillo en gris) | mayor | ronda-3/estilo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): canto dentro del objeto, tope 0,46, 0 px de halo en el suelo; queda abierta la forma de rectángulo cerrado | G3 de R-03 (William o QA) | `2d2496e` |
| ES-202 | 3 | Estilo | E6 / E3: el cono satura el rojo en albedos claros (tapas de columna, papeles) | menor | ronda-3/estilo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): hombro por canal; retención 0,49–0,84 (0,49 en `camara-fraccion`, objetivo 0,5). Posible regresión de DL-6: el suelo cercano del cono supera a `W4` en 1.200–2.000 px | Estilo y Diseño (DL-6) | `9558788` |
| ES-203 | 3 | Estilo | E4 / E8: la lente de la lámpara no es emisiva | menor | ronda-3/estilo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): lente en la capa emisiva (L 0,08 → 0,42). Falta ensanchar a 2 px la lente de las celdas S | Kit (William): lente S | `2f29327` |
| ES-204 | 3 | Estilo | E4: sombras de los pisos 1, 4 y 5 más saturadas que sus referencias | menor | ronda-3/estilo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): parcial: piso 4 al 45 %, piso 5 al 20 %, piso 1 sin cambio; más rompe ΔE76 ≥ 11 entre pisos | personas (William): referencias 1 y 5 casi iguales | `1ed966d` |

### Diseño y lectura

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| DL-201 | 3 | Diseño y lectura | D3 / D7: la línea de contacto clara llega a la luminancia del anillo de selección | menor | ronda-3/diseno-lectura.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): canto a 1,43:1 de `W4` (1,40 en gris) | G3 de R-03 (William o QA) | `2d2496e` |
| DL-202 | 3 | Diseño y lectura | D1 / M5: al 50 %, Daniel bajo 3:1 en cuatro escenas (2,65–2,92) | menor | ronda-3/diseno-lectura.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): `playerCoreBeacon.minLight` 1,6 (1,4 no llegaba); al 50 % 3,04–3,20 | G3 de R-03 | `a419d6a` |

### Movimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| MV-201 | 3 | Movimiento | V4: la rampa del veto en modo reducido cae justo en el umbral de cambio brusco (44 %) | menor | ronda-3/movimiento.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): `vetoRampPerS` 0,3; el test pasa sin relajar el umbral | G3 de R-03 | `1908b68` |

### Rendimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| RD-201 | 3 | Rendimiento | P1: el reparto por pasada publica cifras mayores que el fotograma | menor | ronda-3/rendimiento.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): reparto por ablación; las pasadas incoherentes no se publican | G3 de R-03 | `1feb760`, `6bacd15` |
| RD-202 | 3 | Rendimiento | P2 / M13: «largos ≥ 1,5 × mediana» falla a 90/120 Hz | menor | ronda-3/rendimiento.md › Hallazgos | abierto | Medición, ronda 4; M13 en la rúbrica (William) | — |
| RD-203 | 3 | Rendimiento | P7: `baja` cuesta más que en la ronda 2; con canvas de móvil no ahorra en el piso 1 | menor | ronda-3/rendimiento.md › Hallazgos | abierto | Render, ronda 4 (salida temprana de la línea de contacto) | — |
| RD-204 | 3 | Rendimiento | `medicion.html` no puede continuar una medida cortada y «Repetir» borra sin confirmar | menor | ronda-3/rendimiento.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): «Seguir» una medida cortada y «Repetir» con confirmación | G3 de R-03 | `bd094c7` |

### Accesibilidad y código

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| AC-201 | 3 | Accesibilidad y código | A1: la rampa del veto (0,4/s) va en el umbral; el test sólo pasa relajándolo | menor | ronda-3/accesibilidad-codigo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): con MV-201 | G3 de R-03 | `1908b68` |
| AC-202 | 3 | Accesibilidad y código | A8: ningún test cubre el `reduceFlicker` que `App.step` pasa al veto | menor | ronda-3/accesibilidad-codigo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): test del `reduceFlicker` de `App.step` (mata la mutación M7) | G3 de R-03 | `579cd5a` |
| AC-203 | 3 | Accesibilidad y código | A8 / A1: la captura no tiene serie con veto y sale con código 0 si falla un veredicto | menor | ronda-3/accesibilidad-codigo.md › Hallazgos | entregado sin ronda de críticos (decisión de Mario): series con veto; código 1 si falla un veredicto | G3 de R-03 | `a868dad` |
| AC-204 | 3 | Accesibilidad y código | A9: `fuente` de cinco recortes de Daniel apunta fuera del repo | menor | ronda-3/accesibilidad-codigo.md › Hallazgos | abierto | Kit, ronda 4 | — |
