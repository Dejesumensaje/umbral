# Hallazgos de los críticos

Severidad: `bloqueante` (rompe un invariante del GDD o un AC), `mayor`, `menor`. Estado: `abierto`, `corregido`, `no se corrige` (con motivo), `regresión`.

La evidencia completa (archivo, región y fix propuesto) está en el informe de cada crítico; aquí va el puntero. «Destino» es el seguimiento que pide la [rúbrica §9](RUBRICA.md): quién lo lleva y en qué ronda. `personas` = espera una decisión de William o Mario y no se resuelve en código. El reparto de la ronda 2 está razonado en [ronda-1/diagnostico.md](ronda-1/diagnostico.md).

Un hallazgo pasa a `corregido` cuando un crítico que no lo construyó lo comprueba en la ronda siguiente, no cuando el constructor lo entrega.

## Ronda 1

Informes: [estilo](ronda-1/estilo.md), [movimiento](ronda-1/movimiento.md), [rendimiento](ronda-1/rendimiento.md), [accesibilidad y código](ronda-1/accesibilidad-codigo.md), [diseño y lectura](ronda-1/diseno-lectura.md).

### Estilo

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| ES-1 | 1 | Estilo | E8, proyección: `cajas` y `fregona` en isométrico | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-2 | 1 | Estilo | LOCK (Sombra): `sombra_retroceso` con púas | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-3 | 1 | Estilo | LOCK (Ana) / D7: `ana_frente_cabizbaja` se lee como amenaza | mayor (posible bloqueante) | estilo.md › Kit | abierto | personas (William y Mario) | — |
| ES-4 | 1 | Estilo | E2: abrigo del Vigía demasiado oscuro y con estrías | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-5 | 1 | Estilo | E2, luz plana: `fregona` con `W3` pintado | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-6 | 1 | Estilo | E2 / E8: Daniel con ~25 colores por celda y franja naranja al sur | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-7 | 1 | Estilo | E3: `columna` se lee hueca | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-8 | 1 | Estilo | E6: `muro_tapa` plana, el remate no cierra la sala | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-9 | 1 | Estilo | E3 / E6: moqueta plana y madera que parece pizarra | mayor | estilo.md › Kit | abierto | Kit, ronda 2 | — |
| ES-10 | 1 | Estilo | E1: contorno mezcla `X-negro` y `N0` | menor | estilo.md › Kit | abierto | Kit, ronda 3 | — |
| ES-11 | 1 | Estilo | E3: `muro_n_escalera` se lee como escalera de mano | menor | estilo.md › Kit | abierto | Kit, ronda 3 | — |
| ES-12 | 1 | Estilo | E6: `nota` y `nota_leida` casi iguales, sin renglones | menor | estilo.md › Kit | abierto | Kit, ronda 3 | — |
| ES-13 | 1 | Estilo | E2: extintor granate (`R2` reservado) | menor | estilo.md › Kit | abierto | Kit, ronda 3 (anotar en LOCK) | — |
| ES-14 | 1 | Estilo | Proceso: hojas de contacto anteriores al atlas y a escala no uniforme | menor | estilo.md › Kit | abierto | Kit, ronda 2 (hojas ×4 uniformes) | — |
| ES-15 | 1 | Estilo | E4: el núcleo del cono satura a casi blanco | mayor | estilo.md › Render | abierto | Render, ronda 2 | — |
| ES-16 | 1 | Estilo | E4 / E5: sombra ambiente gris lavanda y levantada | mayor | estilo.md › Render | abierto | Render, ronda 2 (con el suelo de legibilidad de D1–D4) | — |
| ES-17 | 1 | Estilo | E5 / D5: 27 % de cuadro cálido y cuatro focos que compiten | mayor | estilo.md › Render | abierto | Render, ronda 2 | — |
| ES-18 | 1 | Estilo | E4 / D6: gradaciones de los pisos 2 y 5 casi iguales | mayor | estilo.md › Render | abierto | Render, ronda 2 | — |
| ES-19 | 1 | Estilo | E5: `worst-case-dark` usa la gradación del piso 4 sobre el kit del piso 1 | menor | estilo.md › Render | abierto | Render, ronda 2 (escenario nuevo) | — |

### Movimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| MV-1 | 1 | Movimiento | V2 / M10: el pie patina 2,4 px al este | mayor | movimiento.md › Hallazgos | abierto | Kit (celdas v4), ronda 2 | — |
| MV-2 | 1 | Movimiento | V2 / M10 / V1: ~6 px de deslizamiento al norte y al sur | mayor | movimiento.md › Hallazgos | abierto | Kit (celdas v4), ronda 2 | — |
| MV-3 | 1 | Movimiento | Cadencia 1,7–2,6 veces más rápida que el clip (80 px/s) | mayor | movimiento.md › Hallazgos | abierto | personas (William y Mario): el GDD no fija la velocidad | — |
| MV-4 | 1 | Movimiento | Falta caminar con lámpara | mayor | movimiento.md › Hallazgos | abierto | Kit (celdas) y Render (datos), ronda 2 | — |
| MV-5 | 1 | Movimiento | El reposo lateral reutiliza una celda de paso | menor | movimiento.md › Hallazgos | abierto | Kit (`daniel_reposo_e`) y Render, ronda 2 | — |
| MV-6 | 1 | Movimiento | Cámara con posición fraccionaria en el 28 % de los pasos | menor | movimiento.md › Hallazgos | abierto | Render, ronda 3 (falta captura con fracción ≠ 0) | — |
| MV-7 | 1 | Movimiento | Bamboleo de 1 px y retroceso de la cámara al girar | menor | movimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| MV-8 | 1 | Movimiento | El parpadeo se lee como un corte de luz (`slotS` 1,1) | menor | movimiento.md › Hallazgos | abierto | personas: qué cuenta como «destello» (GDD) | — |
| MV-9 | 1 | Movimiento | `Reducir parpadeo` dura 3 s, por encima del tope de 2 s | menor | movimiento.md › Hallazgos | abierto | Render, ronda 2 (`durationS` 2,0, `depth` 0,2) | — |
| MV-10 | 1 | Movimiento | La medida de parpadeo del arnés es poco fiable | menor | movimiento.md › Hallazgos | abierto | Herramientas, ronda 3 | — |
| MV-11 | 1 | Movimiento | «Nunca en transición» no se verifica | menor | movimiento.md › Hallazgos | abierto | Render, ronda 2 (con AC-3) | — |

### Rendimiento

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| RD-1 | 1 | Rendimiento | P1 / M12: las cifras son el periodo del vsync, no el coste | mayor | rendimiento.md › Hallazgos | abierto | Medición, ronda 2 | — |
| RD-2 | 1 | Rendimiento | P1, P2: la escena medida no es el peor caso | mayor | rendimiento.md › Hallazgos | abierto | Medición, ronda 2 | — |
| RD-3 | 1 | Rendimiento | P2 / AC-06: nada de lo medido vale para el móvil | mayor | rendimiento.md › §8 | abierto | personas (Mario): Primario P-04 y prueba con `medicion.html` | — |
| RD-4 | 1 | Rendimiento | P1: visibilidad recalculada cada fotograma | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-5 | 1 | Rendimiento | P7: `bayer4` con índice dinámico y bucle de balizas | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 (medir antes en el Primario) | — |
| RD-6 | 1 | Rendimiento | P6: carga serial de atlas con `readPixels` síncrono | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-7 | 1 | Rendimiento | P7: el nivel `baja` sólo ahorra un 12–14 % | mayor | rendimiento.md › §7 | abierto | Render, ronda 2 | — |
| RD-8 | 1 | Rendimiento | P3 / M14: cuatro cifras distintas de draw calls | menor | rendimiento.md › Hallazgos | abierto | Medición, ronda 2 | — |
| RD-9 | 1 | Rendimiento | P3: una textura por celda para silueta y contorno | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |
| RD-10 | 1 | Rendimiento | P4: M15 no cuenta el búfer del canvas | menor | rendimiento.md › Hallazgos | abierto | Medición, ronda 2 | — |
| RD-11 | 1 | Rendimiento | P1: asignaciones por fotograma en `RoomView` y las pasadas | menor | rendimiento.md › Hallazgos | abierto | Render, ronda 3 | — |

### Accesibilidad y código

Los IDs `AC-n` de esta tabla son hallazgos del crítico; no confundir con los criterios de aceptación `AC-01`…`AC-11` de la spec (con dos cifras).

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| AC-1 | 1 | Accesibilidad y código | A2: los ajustes no persisten | mayor | accesibilidad-codigo.md › Hallazgos | abierto (módulo hecho en `6cf81f4`, sin enchufar) | Render, ronda 2 | — |
| AC-2 | 1 | Accesibilidad y código | A2: ajustes inalcanzables fuera de `?debug` | mayor | accesibilidad-codigo.md › Hallazgos | abierto | personas: el control visible es interfaz (VS-15, sin decidir); no se dan AC-04 y AC-05 por cerrados | — |
| AC-3 | 1 | Accesibilidad y código | A1: sin veto al parpadeo en transición ni con input crítico | mayor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 2 | — |
| AC-4 | 1 | Accesibilidad y código | A8: tests de parpadeo con 5 semillas y parámetros fijos | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 2 (junto a AC-3) | — |
| AC-5 | 1 | Accesibilidad y código | A8: sin test de AC-01, AC-05 ni AC-11 | mayor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 2 (balizas y aviso sin WebGL) | — |
| AC-6 | 1 | Accesibilidad y código | A8: `npm test` no ejecuta `assets:check`; no hay CI | mayor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 2 (test del manifiesto); la CI llega al rebasar sobre R-01 (Mario) | — |
| AC-7 | 1 | Accesibilidad y código | A6: medidas del anillo y del glifo de salida en el código | mayor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 2 | — |
| AC-8 | 1 | Accesibilidad y código | A6: colores fuera de la paleta en código y HTML | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-9 | 1 | Accesibilidad y código | A6: textos visibles en duro | menor | accesibilidad-codigo.md › Hallazgos | abierto (aviso sin WebGL ya en `content/text/sistema.json`, sin enchufar) | Render, ronda 2 | — |
| AC-10 | 1 | Accesibilidad y código | A6: número de pisos fijo en el validador | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-11 | 1 | Accesibilidad y código | Sólo 4 balizas de salida; la quinta se descarta sin aviso | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-12 | 1 | Accesibilidad y código | A5: detector de fronteras incompleto | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-13 | 1 | Accesibilidad y código | A7: ADR-002 sin aceptar; `ffmpeg` y `msedge` fuera de ADR | menor | accesibilidad-codigo.md › Hallazgos | abierto (ADR-002 fusionado en `main` con la PR #8; falta rebasar y quitar `msedge`) | Render, ronda 3 | — |
| AC-14 | 1 | Accesibilidad y código | Scripts con fallos silenciosos | menor | accesibilidad-codigo.md › Hallazgos | abierto | Herramientas, ronda 3 | — |
| AC-15 | 1 | Accesibilidad y código | A6 / A9: `debug` dentro del bundle de producción | menor | accesibilidad-codigo.md › Hallazgos | abierto | Render, ronda 3 | — |
| AC-16 | 1 | Accesibilidad y código | A9: referencias de `assets/source/refs` fuera del manifiesto | menor | accesibilidad-codigo.md › Hallazgos | abierto | Kit, ronda 3 | — |

### Diseño y lectura

Veredicto del crítico: **rechazado** (dos bloqueantes). La ronda 1 no pasa (rúbrica §9.1).

| ID | Ronda | Crítico | Métrica / criterio | Severidad | Evidencia | Estado | Destino | Commit |
|---|---|---|---|---|---|---|---|---|
| DL-1 | 1 | Diseño y lectura | D2 / AC-01: ningún obstáculo a ≤ 3 tiles llega a 3:1 en las escenas oscuras (1,00–1,44) | bloqueante | diseno-lectura.md › Hallazgos | abierto | Render (luz mínima de lectura) y Kit (línea de contacto), ronda 2 | — |
| DL-2 | 1 | Diseño y lectura | D4 / AC-01: el panel de la señal de salida no se separa del muro por valor (1,38); depende del verde | bloqueante | diseno-lectura.md › Hallazgos | abierto | Render, ronda 2 (señal ≥ 24 × 16, medidas en `ui.json`) | — |
| DL-3 | 1 | Diseño y lectura | La salida queda fuera de cuadro sin indicador en tres escenas | mayor | diseno-lectura.md › Hallazgos | abierto | personas: marca de borde o acotar AC-01 a «en cuadro» (spec) | — |
| DL-4 | 1 | Diseño y lectura | D3 / M6: con contraste reforzado el anillo baja de 8,12 a 4,10 | menor | diseno-lectura.md › Hallazgos | abierto | Render, ronda 2 | — |
| DL-5 | 1 | Diseño y lectura | D1: la cabeza de Daniel se funde con el suelo en `ambient-only` | menor | diseno-lectura.md › Hallazgos | abierto | Render, ronda 2 | — |
| DL-6 | 1 | Diseño y lectura | D5: el suelo dentro del cono supera al anillo de selección | menor | diseno-lectura.md › Hallazgos | abierto | Render, ronda 2 (con ES-15) | — |
| DL-7 | 1 | Diseño y lectura | D7: la mancha radial del suelo se lee como sangre | menor | diseno-lectura.md › Hallazgos | abierto | Kit, ronda 3 | — |
| DL-8 | 1 | Diseño y lectura | D6: `worst-case-dark` y `high-contrast` con gradación sepia sobre el piso 1 | menor | diseno-lectura.md › Hallazgos | abierto | Render, ronda 2 (con ES-19) | — |
| DL-9 | 1 | Diseño y lectura | `metricas.json › lectura` mide medias de rectángulo; no vale para M5 ni M6 | menor | diseno-lectura.md › Hallazgos | abierto | Herramientas, ronda 2 o 3; fijar el método en la rúbrica §10 | — |
