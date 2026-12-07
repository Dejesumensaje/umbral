# Informe — Movimiento — Ronda 1
**Veredicto:** aprobado con hallazgos
**Build / commit:** 6c243ae (`info.sha` de `evidencia.json`)   **Comparado con:** no hay ronda 0 de movimiento; sin Δ.

Datos bajo `/Users/dejesumensaje/Developer/umbral-render/artifacts/ronda-1/`. Scripts de medida en `/tmp/mv/` (`cam.mjs`, `cam2.mjs`, `fl.mjs`).

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| V1 | Ciclo de caminar/reposo | 5 | n/a (primera) |
| V2 | Deslizamiento de pies | 3 | n/a |
| V3 | Cámara | 7 | n/a |
| V4 | Cadencia del parpadeo | 8 | n/a |
| V5 | Partículas y niebla | n/a (fuera de este encargo; sin evidencia) | n/a |
| V6 | Vigía | n/a (no está en el motor) | n/a |
| V7 | Sombra | n/a | n/a |
| V8 | Ana | n/a | n/a |

## Medidas
| ID | Métrica | Valor | Objetivo | Método |
|---|---|---|---|---|
| M10 (E) | Deslizamiento del pie de apoyo | media 2,39 px, mediana 2,5, máx 4,5 (15 intervalos de 5,875 px) | ≤ 1 | `hojas/walk-E.json`: `pieDeApoyo.desplazamiento`, sin la captura 0 |
| M10 (S) | ídem | media 6,10, mediana 6, máx 7,62 (= 104 % del avance) | ≤ 1 | `walk-S.json` |
| M10 (N) | ídem | media 5,47, mediana 5,66, máx 7,16 (= 93 % del avance) | ≤ 1 | `walk-N.json` |
| Apertura de pies en celda | distancia entre los dos pies, máx | E 14,5 px; S 8,1; N 6,7 | ref. 23,5 (0,51 × 46) | `pies[]`, capturas con dos pies |
| Cadencia | pasos/s a 80 px/s con ciclo 47 | 3,4 pasos/s (0,29 s por paso) | clip: 0,50 s (frente) a 0,77 s (perfil) | `animacion-daniel.json` + `camera` |
| M11 | Desv. típica de la aceleración de cámara, velocidad constante | 0,123 px/paso² (por segmento 0,09–0,15; máx 1,27) | ≤ 0,5 | `camara-seguimiento.json`, 788 pasos con cámara libre, sin los primeros 45 de cada tramo. Misma cifra para la posición de Daniel en pantalla |
| Salto máx. de cámara por paso | 2 px (sólo al parar); 1,33 en marcha | — | idem |
| Límites (AC-02) | cámara x 320–448, y 180–268 de 2400 pasos; encuadre cubre exactamente 0–768 × 0–448 | no salir de la sala (24×14 tiles = 768×448) | idem + `muestra-lobby.json` |
| Posición entera | 672 de 2400 muestras (28 %) con cámara no entera; fracción máx. 0,47 px | enteros | idem |
| Parada | 0,18–0,57 s hasta asentarse, recorrido 9–14 px, sin rebote | sin oscilación | idem, 9 paradas con recorrido |
| Cambio de dirección | 1 retroceso de 0,67 px de cámara en el paso 1041 (N→O) | — | idem |
| M8 | Duración máx. de episodio (normal) | 0,605 s de oscuridad por episodio; episodio nominal hasta 1,8 s | ≤ 2 | `flicker.ts` ejecutado 600 s con 6 semillas, muestreo 240 Hz |
| M9 | Transiciones máx. en 1 s (normal) | 2 (un apagado y un encendido) | ≤ 3 | idem |
| M8 (reducido) | Variación continua | 3,0 s de ventana; 2,5 s por encima de 2 % | ≤ 2 | idem |
| Reducido | Pendiente máx. | 0,314 de intensidad/s; variación máx. en 1 s: 0,26 | sin cambios bruscos (≥ 10 % en < 0,25 s) | idem |

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **MV-1** V2 / M10, este-oeste: el pie de apoyo patina 2,4× lo permitido | mayor | `walk-E.json`: media 2,39 px, máx 4,5 en celdas 3 y 11. Causa: las celdas E abren los pies 14,5 px (0,31 de altura), no los 23,5 px del clip (0,51). Con ciclo 47 el pie debería retroceder 5,9 px por celda y retrocede 3,5. Además no es uniforme: celdas 4 y 6 clavan el pie (0–0,5 px), la 3 y la 8 patinan 4,1–4,5 | Raíz: redibujar `daniel_caminar_e_*` con apertura ≥ 23 px y pie de apoyo que retroceda lineal. Parche: `cyclePx` 27 (ajuste por mínimos cuadrados, ver MV-3). Con 27 la media baja a ≈ 1,2 px (residuo por celdas irregulares), cerca del objetivo pero sin cumplirlo |
| **MV-2** V2 / M10 / V1, norte-sur: los pies no se anclan | mayor | `walk-S.json` 6,10 px de media; `walk-N.json` 5,47 (93–104 % del avance de 5,875). Las celdas S/N alternan pie sólo 2–3 px en y y 7 px en x (apertura máx. 8,1 y 6,7). El pie de apoyo viaja con el cuerpo: Daniel se desliza con un bamboleo. `hoja-daniel-x3.png` filas 2–3 lo confirman: las ocho celdas son casi iguales | Ninguna longitud de ciclo lo arregla (haría falta ≈ 4 px por ciclo). Redibujar S y N con pies separados ≥ 12–16 px en y y elevación del pie libre (≥ 2 px). Hasta entonces, no declarar M10 cumplido para N/S |
| **MV-3** Cadencia 1,7–2,6 × más rápida que el clip | mayor | 80 px/s ÷ 47 px = 1,70 ciclos/s = 3,4 pasos/s (0,29 s/paso). El clip da 0,50 s (frente) y 0,77 s (perfil). Si se acorta el ciclo a 27 px (MV-1) sube a 5,9 pasos/s (0,17 s): carrera. El tamaño del sprite (46 px ≈ 1,8 m) pone 80 px/s en ≈ 3 m/s | Decisión humana: la velocidad no está en el GDD (§ controles sólo dice «constante»). Propuesta: `walkSpeedPxPerS` 48 con ciclo 47 y celdas con zancada 23 px da 0,49 s/paso. Si se quiere 80 px/s, que el ciclo sea de ≈ 80 px con zancada de 40 px, que no cabe en el sprite de 32×48: elegir velocidad menor, no ciclo corto |
| **MV-4** Falta caminar con lámpara; pop al parar y arrancar | mayor | `animacion-daniel.json › huecosDelKit`: en marcha siempre usa celdas sin lámpara; `idleLamp` sólo en reposo. La hoja (fila 3) muestra la lámpara en el brazo extendido. Con lámpara encendida, ésta aparece y desaparece en cada arranque y parada | Pedir al rol Visual 8 celdas por dirección con lámpara, o dibujar la lámpara como capa aparte en los puntos de agarre. No verificable sin las celdas |
| **MV-5** Reposo lateral reutiliza una celda de paso | menor | `idle.E/W = daniel_caminar_e_3`. Con `distance` conservada tras parar (los datos muestran 96,0 fijo en reposo) la marcha vuelve en una celda cualquiera de las ocho, no en la 0 | Reposo lateral propio y, al arrancar, reiniciar la fase a la celda 0 (o a la celda cuya posición se parezca al reposo). Valor: reiniciar `distance mod cyclePx` al detenerse |
| **MV-6** Cámara: posición fraccionaria en el 28 % de los pasos | menor (riesgo para E7/M2) | 672/2400 muestras con fracción hasta 0,47 px; `cameraStep` hace `target + round(lag)` y el objetivo es fraccionario. La fracción la aplica la pasada de presentación. Ninguna captura de la ronda tiene `fracX/fracY` ≠ 0, así que M2 = 100 % no cubre este caso | Capturar al menos 10 fotogramas con fracción ≠ 0 y medir M2 sobre ellos (a ×2 y a DPR 3). Si M2 baja, redondear la cámara a entero en el render y mover a Daniel sólo en enteros |
| **MV-7** Cámara: bamboleo de 1 px y retroceso al cambiar | menor | En marcha, el retraso redondeado alterna 1,33/0,33 px por paso (aceleración máx. 1,27): Daniel oscila 1 px respecto a la cámara. Paso 1041 (N→O): la cámara va 0,67 px contra la marcha (384,00→383,47→384,13) | Aceptable por M11 = 0,12. Para pulir: aplicar el redondeo al total (cámara) y no al retraso, o suavizar con histéresis de 1 px |
| **MV-8** Parpadeo: el episodio nominal no es el medido; sólo hay un apagón | menor | `flicker.ts`: `nSlots = floor(d / slotS)`; con d ≤ 1,8 y `slotS` 1,1 siempre hay una sola ranura. Resultado en 600 s: un apagón de 0,22–0,605 s (intensidad 1,0 → 0,12 en un paso, pendiente 211/s) cada ≈ 7,6 s. El resto del «episodio» de 0,9–1,8 s es luz estable. Con `slotS` 0,45 eran hasta 4 apagones por episodio. Hoy se lee como un corte de luz, no como luz de emergencia que parpadea | Decidir con el GDD qué se cuenta: M9 de la rúbrica cuenta transiciones (≤ 3/s), por lo que dos apagones seguidos exigen ≥ 1 s entre apagones. Dos opciones: (a) mantener un apagón y llamarlo «apagón» en el GDD; (b) interpretar «destello» como par apagado-encendido (WCAG 2.3.1) y bajar `slotS` a 0,34. Requiere ruling del GDD. Mientras, `episodeMinS/MaxS` no describen lo que ocurre |
| **MV-9** `Reducir parpadeo`: ventana de 3,0 s | menor | `light.json › flicker.reduced.durationS` 3,0; variación > 2 % durante 2,5 s, más que el tope de 2 s que `maxEpisodeS` fija para el modo normal. La pendiente sí es suave (0,314/s; 10 % en 0,32 s ≥ 0,25 s), y ninguna variación en 1 s pasa de 0,26. `metricas.json` da 0 episodios porque cuenta saltos y no variaciones | Elegir: o se acepta que el modo reducido dura 3 s por ser suave (anotarlo en la spec AC-04), o bajar a `durationS` 2,0 con `depth` 0,2: la pendiente queda 0,314/s, igual que ahora |
| **MV-10** La medida de parpadeo del arnés es poco fiable | menor | `metricas.json › parpadeo.episodio_max` = 0,4 s, pero `estricto.episodioMaxS` = 0,0167 s (cuenta instantes, no duración) y el peor bloque da 0,4 s. Ventana de 20 s con sólo 2 episodios. Mi ejecución de 600 s da 0,605 s. `destellos_s` = 2 coincide (2 transiciones por apagón) | Medir ≥ 120 s con varias semillas y registrar la duración real de la oscuridad (≈ 0,605 s) y la de la ventana reducida |
| **MV-11** «Nunca en transición» no se verifica | menor | Ningún escenario de la ronda cruza una transición de sala con el parpadeo activo; `flicker.ts` no recibe el estado de transición | Prueba de integración: durante una transición de sala, la intensidad es la base. El parpadeo debe consultar el estado de transición cuando exista (R-02/R-04) |

## Lectura del ciclo (hojas ×4)
- **Alternancia de piernas.** E: sí, clara (cada celda cambia el par adelante/atrás, apertura 9,6–14,5 px). S y N: no se lee; sólo cambia cuál pie queda 2–3 px más bajo.
- **Pop 7→0.** E: no. Pies 196,5/206 en 7 y 200,5/214,5 en 0, continuo. S y N: no.
- **Tamaño y color.** La figura es estable en las 16 capturas de cada hoja; el cambio de tono entre capturas viene de la capa de luz, no de las celdas. Posición de cabeza estable en y (balanceo ≤ 1 px, como pide el clip).
- **Línea de suelo.** E: pie de apoyo en `yBase` 273 en 13 de 15 capturas; 272 en 2 (el otro pie sube a 271). S y N: avanza con el suelo, coherente. Ancla en pantalla avanza 5,875 px/captura sin saltos.
- **Direcciones.** Sólo N, E, S, O (O = espejo de E, espejo no verificado: ninguna hoja de oeste). El GDD pide ocho direcciones con diagonal normalizada; no hay celdas diagonales y `Facing` sólo tiene cuatro valores. Se revisa en la ronda siguiente.

## Regresiones
Ninguna: es la primera medición de movimiento.

## Lo que no pude verificar
- **Daniel caminando con lámpara:** no hay celdas (MV-4).
- **Reposo lateral:** sólo se reutiliza `caminar_e_3`; no hay captura de arranque ni de parada.
- **Oeste:** no hay `walk-W`; el espejo no está medido. El deslizamiento del oeste se supone igual al este.
- **Ocho direcciones:** no hay diagonales (ni en datos ni en celdas).
- **Criaturas (V6–V8):** no están en el motor.
- **Partículas y niebla (V5):** no estaban en mi evidencia.
- **Cámara con fracción ≠ 0 en pantalla:** no hay capturas (MV-6). Sólo hay `camara-seguimiento.json`, de un recorrido guionizado con paradas de 0,6 s; falta Daniel girando sin parar, y diagonales.
- **Secuencia de 60 fotogramas consecutivos por escena** (§4 de la rúbrica): sólo hay 16 capturas por dirección cada 5,875 px, no cada paso. No se ven los defectos entre capturas ni los períodos de 4 y 5 fotogramas por celda (73 ms por celda).
- **Parpadeo «nunca en transición» y su efecto sobre el pixel de pantalla** (WCAG 2.3.1 se mide aquí sobre la intensidad de luz, no sobre la luminancia de pantalla).
- **Seed del juego real:** probé 6 semillas, no la semilla de producción (no consta en `metricas.json`).
