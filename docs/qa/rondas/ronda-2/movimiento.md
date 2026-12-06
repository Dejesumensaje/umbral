# Informe — Movimiento — Ronda 2
**Veredicto:** aprobado con hallazgos
**Build / commit:** 0f5dc4c (`info().sha` de mi propia build; `feat/R-03-camara-luz`)   **Comparado con:** ronda 1 (`docs/qa/rondas/ronda-1/movimiento.md`, build 6c243ae)

Evidencia propia, generada fuera del repo. Build con `vite build --outDir /private/tmp/claude-501/critica-movimiento/dist` desde el árbol del render (no toqué `dist/` del repo). Chromium de Playwright con ANGLE Metal (Apple M5), `?debug&capture=1`, gancho `window.__capture`. Scripts y salidas en `/private/tmp/claude-501/critica-movimiento/` (`walk.mjs`, `trace.mjs`, `slipE.mjs`, `slipNS.mjs`, `eng.mjs`, `engNS.mjs`, `head.mjs`, `lamp.mjs`, `cam.mjs`, `cam2.mjs`, `frac.mjs`, `env.ts`, `flick.mjs`, `lh2.mjs`, `parts.mjs`, `demo.mjs`; datos en `out/`).

La evidencia de movimiento de `artifacts/ronda-2/` no sirve para este crítico: hay una sola hoja (`hojas/ambient-only.png`, Daniel quieto) y `metricas.json` es de la build `a1e60b1`, no de `0f5dc4c`, y no trae `movimiento` ni `camara` (M10 y M11 ausentes).

**Secuencias capturadas** (escenario `camara-seguimiento`, recorrido guionizado a 80 px/s, 60 Hz, 1600 pasos consecutivos sin y con lámpara; por paso: celda, `flipX`, pies, cámara, recorte de 80×80 de `final` y de la capa `base`):

| Dirección | Sin lámpara (pasos consecutivos) | Con lámpara |
|---|---|---|
| E | 108–299 (192), 336–431 (96) | 108–299 (192), 336–431 (96) |
| O (espejo de E) | 659–850 (192), 1041–1160 (120) | ídem |
| N | 0–70 (71), 887–1004 (118) | ídem |
| S | 563–622 (60), 1197–1314 (118), 1411–1482 (72) | ídem |
| Paradas / arranques | 7 paradas y 7 arranques por vuelta | ídem |

Hojas de contacto de 72 fotogramas: `out/sheet-{E,W,N,S}-72.png` y `out/sheet-{Elamp,Wlamp,Nlamp,Slamp}-72.png`. Arranque y parada: `out/startE.png`, `out/stopE.png`, `out/stopElamp.png`, `out/stopWlamp.png`, `out/startNlamp.png`. Celdas del atlas a ×8 con la línea del ancla: `out/cells-{e,le,s,ls,n,ln,idle}.png`.

**Métodos.**
- **M10 por celda** (comparable con la ronda 1, que medía cada `cyclePx/8`): geometría de las 55 celdas del atlas `daniel` (ancla [16,46]) más el avance por celda que da `animacion-daniel.json` (`cyclePx` 21 → 2,625 px; `cyclePxBy.walk.N` 15 → 1,875 px). E/O: tramos de contacto en la fila 46; en pie plano, centro del contacto; en despegue del talón, punta; en apoyo de talón, talón. N/S: fila más baja de cada pierna (izquierda/derecha del ancla); el pie de apoyo debe desplazarse en la celda lo mismo que avanza el cuerpo. Deslizamiento = |avance del cuerpo + desplazamiento del pie en la celda|.
- **Comprobación en el motor:** posición en mundo del contacto de la silueta de Daniel en la capa `base`, paso a paso (`eng.mjs`, `engNS.mjs`). Coincide con la geometría del atlas; el oeste es el espejo exacto del este.
- **M11:** desviación típica de la segunda diferencia de la cámara, como en la ronda 1 (sin los 45 primeros pasos de cada tramo), sobre `trace(4800)` (80 s, tres vueltas).
- **Parpadeo:** envolvente de `flicker.ts` ejecutado en Node durante 600 s a 240 Hz con 6 semillas, incluida la de producción (7331, `emergencia-norte`). En pantalla: luminancia relativa WCAG (sRGB linealizado) del búfer `final` en cada paso durante 60 s, por escenario: media global, media de la zona de la luz (160×100 alrededor de su posición) y fracción de píxeles con ΔL ≥ 0,1 entre pasos.

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|
| V1 | Ciclo de caminar/reposo | 6 | +1 (5 → 6) |
| V2 | Deslizamiento de pies | 5 | +2 (3 → 5) |
| V3 | Cámara | 7 | = (7) |
| V4 | Cadencia del parpadeo | 8 | = (8) |
| V5 | Partículas y niebla | 8 | n/a → 8 (primera vez con evidencia) |
| V6 | Vigía | n/a (no está en el motor; `src/` no referencia el atlas `amenazas`) | = |
| V7 | Sombra | n/a | = |
| V8 | Ana | n/a | = |

## Medidas
| ID | Métrica | Valor | Objetivo | Método / fuente |
|---|---|---|---|---|
| M10 N | Deslizamiento del pie de apoyo, por celda | media 0,71 px, máx 1,13 (6 transiciones de apoyo) | ≤ 1 | atlas + `cyclePxBy.walk.N` 15; en el motor el pie aguanta ±1 px (pasos 887–910) |
| M10 E / O, pie plano | ídem | media 0,63, máx 1,38 (6 transiciones) | ≤ 1 | `slipE.mjs` |
| M10 E / O, despegue | ídem, punta del pie trasero | 3→4: 2,38; 7→0: 4,38. En el motor la punta retrocede 4–6 px en el mundo (pasos 122→123, 130→131, 138→139) | ≤ 1 | `eng.mjs` |
| M10 E / O, ciclo completo | ídem | media 1,32, máx 4,38 | ≤ 1 | 8 transiciones |
| M10 S | ídem | media 1,96, máx 2,63 (celdas 0 y 1, y 4 y 5, idénticas en los pies) | ≤ 1 | en el motor, el pie de apoyo avanza 7 px con el cuerpo en una pisada (pasos 563–570) |
| M10 E con lámpara | ídem | pie plano 0,71 (máx 1,38); despegue 4,38 y 4,38; ciclo 1,63 | ≤ 1 | `cyclePx` 21 |
| M10 S con lámpara | ídem | media 1,79, máx 2,63 | ≤ 1 | `cyclePx` 21 |
| M10 N con lámpara | ídem | media ≈ 2,2, máx 2,63 | ≤ 1 | `cyclePx` 21 (no hay `walkLamp.N`); el pie se mueve 0–1 px por celda |
| Separación vertical de pies (N/S) | fondo de un pie menos el del otro | S 6 px; N 8; S con lámpara 6–7; N con lámpara ≤ 5 (0–2 en 5 de 8 celdas) | se lea la alternancia | `slipNS.mjs` |
| Balanceo de cabeza | rango de la fila superior | E 2 px (2–4), S 1, N 1, E con lámpara 1 | sin saltos | `geo.mjs` |
| Cadencia (MV-3) | pasos/s a 80 px/s | E/O/S y todas con lámpara: 7,62 pasos/s (0,131 s/paso; 3,81 ciclos/s; 33 ms por celda ≈ 2 fotogramas). N: 10,67 pasos/s (0,094 s/paso; 5,33 ciclos/s; 23 ms por celda ≈ 1,4 fotogramas) | clip 0,50–0,77 s/paso | ronda 1: 3,4 pasos/s |
| M11 | sd de la aceleración de cámara | 0,110 px/paso² (n 1911, máx 1,27); con cámara libre y marcha estable, 0,000 (n 767) | ≤ 0,5 | `cam.mjs`, `cam2.mjs` |
| Daniel frente a la cámara | rango de su posición en pantalla en marcha estable | E 0,80 px, N 0,80, S 0,93, O 0,93 (diente de sierra de 3 pasos, 20 Hz) | estable | `cam2.mjs` |
| AC-02 | límites | cámara x 320–448, y 180–268; encuadre 0–768 × 0–448 = la sala exacta | no salir de la sala | 4800 pasos |
| MV-6 | pasos con cámara fraccionaria | 1176 / 4800 (24,5 %); fracción máx 0,467 | — | `cam.mjs` |
| M2 con fracción ≠ 0 | bloques uniformes en el canvas presentado | ×3 (844×390 @3): 100 % en 10 de 10 fotogramas con fracción ±1/3. ×2 (1280×720): 61,6–64,9 % en 10 de 10 (100 % con fracción 0) | ≥ 99 | `frac.mjs`, mejor de las k² fases de rejilla |
| Paradas | asentamiento de la cámara | 0,02–0,57 s, recorrido ≤ 14,3 px, sin rebote | sin oscilación | `cam.mjs` |
| M8 normal (envolvente) | máx. de variación continua | 0,604 s (oscuridad a 0,12); un apagón por episodio, un episodio cada 7,1–8,6 s | ≤ 2 | `env.ts`, 6 semillas × 600 s |
| M9 normal (envolvente) | transiciones ≥ 0,1 en 1 s | 2 | ≤ 3 | ídem |
| M8 reducido (envolvente) | duración de la variación | 2,00 s en total; 1,59 s por encima del 2 % | ≤ 2 | ídem |
| Reducido: suavidad | pendiente máx; cambio máx en 0,25 s; en 1 s | 0,314 /s; 0,077; 0,20 | < 0,1 en 0,25 s | ídem |
| M8/M9 en pantalla, normal | zona de la luz | 5 episodios visibles en 60 s; máx 0,57 s fuera del 2 %; ≤ 2 saltos/s; caída máx de la media 5,9 % (10,6 % en el recuadro 260,0,100,100); ΔL ≥ 0,1 en el 0,40 % del cuadro como mucho (929 px, caja 273,0,93,142) | WCAG 2.3.1 | `flick.mjs`, `lh2.mjs` |
| En pantalla, `Reducir parpadeo` | ídem | máx 1,00 s fuera del 2 %; 0 saltos; pendiente 0,14 /s; caída máx 3,6 %; ΔL ≥ 0,1 por paso en el 0,02 % | suave | ídem |
| Veto (MV-11) | escena `emergency-flicker-veto` | 60 s constantes en los dos modos (zona 0,1818–0,1820: sólo el grano) | luz base | `flick.mjs` |
| Veto, modo reducido | retraso hasta que el veto entra | hasta 2,00 s (petición en t = 2,10 s, semilla 7331) | «nunca en transición» | `env.ts` sobre `stepFlickerVeto` |
| Partículas | quads por fotograma en la sala | piso 1: 177 · 2: 100 · 3: 0 · 4: 0 · 5: 144 (96 en reducido); niebla dibujada en 3, 4 y 5 | presupuesto 300 | `parts.mjs` |

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|
| **MV-101** V2 / M10, caminar con lámpara al N, al S y en despegue al E/O: patina 1,8–2,2 px por celda | mayor | Atlas `daniel`, celdas `daniel_caminar_lampara_n_0…7` (x 577–859, y 1–48): fondo de los pies izquierda/derecha 44/43, 44/43, 45/41, 46/41, 46/41, 45/42, 43/43, 42/43. El pie de apoyo baja 0–1 px por celda cuando el cuerpo avanza 2,625: media ≈ 2,2 px. `daniel_caminar_lampara_s_*`: media 1,79. `daniel_caminar_lampara_e_0` y `_4`: la punta del pie trasero cae en x 10 y 9 cuando en la celda anterior estaba en 17 y 16 (4,38 px). Hoja `out/sheet-Nlamp-72.png` (pasos 887–958): las piernas casi no alternan | Copiar las filas 36–47 (piernas) de `daniel_caminar_n_{i}` en `daniel_caminar_lampara_n_{i}`, que ya cumplen (0,71 px), y poner `cyclePxBy.walkLamp.N` 15 |
| **MV-102** V1, reposo con lámpara: pose de zancada, pop al encender y al parar, y sin lente al O | menor | `daniel_lampara_e` (atlas x 1729) y `daniel_lampara_o` (x 1801) son poses de paso con las piernas abiertas. Encender la lámpara parado al E desplaza la cabeza 2 px (`reposo_e` → `lampara_e`, mejor ajuste dx −2) y abre las piernas. `daniel_lampara_o` no es el espejo de `lampara_e` ni lleva lente `W3`: al parar hacia el O la lámpara baja del pecho a la cintura y se apaga mientras el cono sigue (`out/stopWlamp.png`, pasos 846–853 con lámpara) | Redibujar `daniel_lampara_e` como reposo (piernas de `daniel_reposo_e`, brazo y lámpara de `daniel_caminar_lampara_e_2`) y usarla volteada al O: `idleLamp.W` = `daniel_lampara_e`, `idleLampFlipX.W` = true; retirar `daniel_lampara_o` |
| **MV-103** V1, arranque: pop de piernas | menor | La fase arranca en la celda 0 (contacto, pies a 16 px). Desde `daniel_reposo_e`, con las piernas juntas, se abren de golpe en un fotograma (`out/startE.png`, pasos 335→336). Igual al S y al N | Empezar en la celda de paso, cuyas piernas se parecen al reposo: un `startCell` por dirección en `animacion-daniel.json` (E/O 2, que equivale a 5,25 px de distancia inicial) |
| **MV-104** V1, el cono no sale de la lámpara | menor | Lente `W3` en `daniel_caminar_lampara_e_*` en (29, 24–27), es decir (+13, −19…−22) desde el ancla; en `daniel_lampara_e` (+11, −21). `light.json › cone.originOffsetPx.E` = [8, −12]: el vértice del cono queda 9 px por debajo y 5 px por detrás de la lente, a la altura de la cadera (`out/stopElamp.png`, `out/sheet-Wlamp-72.png`). Al N el cono sale del centro de la cabeza y la lámpara está en la mano derecha, unos 10 px a la derecha (`out/startNlamp.png`) | `cone.originOffsetPx` E [13, −21] y W [−13, −21], sacados de la lente de las celdas de caminar; medir igual N y S |
| **MV-105** V1, celdas de caminar con lámpara al S: la lente cambia de mano y la cara se tiñe | menor | En `daniel_caminar_lampara_s_0…3` y `_7` los píxeles `W3` de la lente están en la mano derecha (x 23–25, y 27–31); en `_4…6`, en la izquierda (x 6–8, y 28–30). A 7,6 pasos/s el punto de luz salta 15 px de lado. Todas las celdas de lámpara al S y `daniel_lampara_s` llevan `W3` en ojos y nariz ((13,11), (19,11), (16,12)); las de caminar sin lámpara, no. Al ×8 se leen como ojos ámbar (`out/z-ls.png`). En el motor queda apagado porque Daniel sale casi negro. Lo paso a Diseño (D7, clichés) | Devolver la lente a la mano derecha en `_4…6` y poner en la cara los tonos de piel de `daniel_caminar_s_*` |
| **MV-106** V4, el veto en modo reducido tarda hasta 2,0 s | menor | `stepFlickerVeto` no corta una caída suave ya empezada: con la semilla 7331, una petición en t = 2,10 s no se activa hasta 2,00 s después. Durante ese tiempo la luz sigue variando (profundidad 0,2) en plena transición de sala. La spec pide «nunca durante una transición». En modo normal el veto es inmediato | En modo reducido, al pedirse el veto, volver a la base con una rampa de 0,4 /s (`flashDelta / abruptS`): desde 0,2 de profundidad tarda ≤ 0,5 s y no produce un cambio brusco |

## Estado de los hallazgos de la ronda 1
| ID | Estado | Cifra |
|---|---|---|
| MV-1 (E: 2,4 px) | **parcial** | Pie plano 0,63 px (era 2,39). En el despegue, la punta del pie trasero retrocede 2,38 y 4,38 px por celda (en el motor, 4–6 px de un fotograma a otro); el ciclo completo da 1,32 px. Para cerrarlo hay que redibujar el pie trasero: en `daniel_caminar_e_0` la punta va a x 16 (hoy 12) y en `daniel_caminar_e_4` a x 16 (hoy 14). O = espejo exacto de E, medido en el motor (pasos 670–700) |
| MV-2 (N/S: ~6 px) | **parcial** | N corregido: 0,71 px, máx 1,13, con `cyclePx` 15. S sigue en 1,96 px, máx 2,63: las celdas 0 y 1 y las 4 y 5 tienen los pies idénticos, y el pie de apoyo sube 0–1 px en la celda cuando debería subir 2,6. Las piernas sí alternan ya (separación 6 px al S y 8 al N; en la ronda 1, 2–3) |
| MV-3 (cadencia) | **sigue abierto (empeora; decisión de personas)** | Con `cyclePx` 21 y 15, la cadencia sube de 3,4 a 7,62 pasos/s (0,131 s/paso) al E, al O y al S, y a 10,67 pasos/s (0,094 s/paso) al N. Es de 3,8 a 8,2 veces más rápida que el clip (0,50–0,77 s/paso) y cambia un 40 % al girar entre N y E. Con estas celdas (≈ 10,5 px por paso), la cadencia del clip pide unos 21 px/s. Los dos datos que hay que decidir juntos son la velocidad y la zancada; acortar el ciclo bajó el deslizamiento a costa de la cadencia |
| MV-4 (caminar con lámpara) | **corregido** en lo que pedía (hay 24 celdas y la lámpara se ve en la mano al caminar: `out/sheet-Elamp-72.png`). Lo nuevo va en MV-101, MV-102, MV-104 y MV-105 |
| MV-5 (reposo lateral) | **corregido** | Hay `daniel_reposo_e` y la fase vuelve a 0 al parar (`demo.ts`; cada arranque del recorrido empieza en la celda 0). El pop que queda al arrancar es MV-103 |
| MV-6 (cámara fraccionaria) | **parcial** | Ya está medido: 24,5 % de pasos con fracción (era 28 %). M2 = 100 % a ×3 (DPR 3 y 2,625), pero 61,6–64,9 % a ×2 (1280×720): la fracción 1/3 cae en 0,67 px de dispositivo y el `sharp-bilinear` mezcla una columna por texel (`out/frac-1280-z.png`). Fix: con escala entera, redondear la fracción a múltiplos de 1/escala en `PresentPass.render` (`fracX = round(fracX·scale)/scale`) |
| MV-7 (bamboleo de 1 px) | **sigue abierto** | La cámara ya no tiembla en marcha estable (sd 0,000), pero Daniel se dibuja en px enteros (`Math.round` en `RoomView.update`) y la cámara lleva su fracción: oscila 0,80–0,93 px frente al suelo en diente de sierra de 3 pasos (20 Hz). Siguen dos retrocesos de 0,67 px al girar (pasos 1042 O y 3675 S) |
| MV-8 (qué es un destello) | **sigue abierto (decisión de personas)** | Igual que en la ronda 1: un solo apagón de 0,22–0,60 s por episodio. Dato nuevo: en pantalla, la baliza de lectura de Daniel rellena la luz y el apagón se ve sobre todo como un cambio de tono (de cálido a frío). La media de la zona baja como mucho un 5,9 % y sólo el 0,40 % del cuadro cambia ΔL ≥ 0,1 (`out/emergency-flicker-bajo.png` frente a `-alto.png`, caja 273,0,93,142) |
| MV-9 (reducido 3 s) | **corregido** | `durationS` 2,0 y `depth` 0,2: variación de 2,00 s (1,59 s por encima del 2 %), pendiente 0,314 /s, cambio máximo de 0,077 en 0,25 s |
| MV-10 (medida del arnés) | **sigue abierto (empeora)** | `artifacts/ronda-2/metricas.json › parpadeo`: `episodio_max` 0, `destellos_s` 0 y 0 transiciones en los tres casos (en la ronda 1, 0,4 s y 2). El arnés mide la luma global con Δ 0,02 y la baliza esconde el apagón: con el método de la zona de la luz salen 5 episodios en 60 s. Además, el archivo es de `a1e60b1` y no trae `movimiento` ni `camara` |
| MV-11 (veto no verificado) | **corregido** en la escena `emergency-flicker-veto` (60 s constantes en los dos modos). Queda MV-106 (retraso en modo reducido). Nadie pide el veto fuera de las pruebas (`app.ts`: «Hoy nadie lo activa»); se cierra del todo con las transiciones de R-06 |

## Lectura del ciclo (V1) y de los efectos (V5)
- **Volumen y contorno:** recuento de píxeles por celda estable (E 511–594, S 602–624, N 600–625, N con lámpara 636–654); centro de la cabeza al E en 17,23–17,42. La cabeza al S se redibuja en cada celda (diferencia de color media de 10–19 por canal entre celdas consecutivas, frente a 3–15 al E): la cara bulle un poco. Al N, `daniel_caminar_n_6` lleva un mechón en la fila 0.
- **Lámpara:** se ve en la mano en todas las celdas de caminar con lámpara al E y al O. Al S es pequeña y queda oscura en el motor.
- **Pop:** al parar, Daniel pasa de cualquier celda a la de reposo en un fotograma (`out/stopE.png`), lo normal con fotogramas sin transición. Al encender la lámpara caminando, misma celda y cabeza 1 px. Los casos fuertes están en MV-102, MV-103 y MV-105.
- **Direcciones:** cuatro, con `facingFromDelta` por eje dominante. El GDD pide mover en 8 direcciones, no sprites de 8; la diagonal no la puede generar el puente.
- **V5:** polvo de 1 px (`N7`) a ≤ 3 px/s con deriva, en px enteros del RT. Nace en coordenadas de mundo y no se pega a la pantalla. Lluvia en trazos de 1 px a 220–260 px/s (piso 5). Las partículas y la niebla respetan los claros de Daniel, el seleccionado y la salida (`claros` en `Pipeline.ts`; `fog.frag` descarta dentro). En la sala, la niebla de los pisos 3–5 apenas se percibe (alfa ≤ 0,22–0,3, en bandas y tramada) y en los pisos 3 y 4 no hay partículas. El vapor y las pavesas son zonas `mundo` de la escena de muestra (`particulas.html`, capturada en `out/demo-p3-6.png` y `out/demo-p4-6.png`), lo que `efectos.json` anuncia hasta R-06–R-08. Con `Reducir parpadeo` el titileo del polvo pasa a 0,1 Hz (dato de `efectos.json`; no lo separé en la medida del parpadeo de la luz de emergencia, que también entra en el recuento de píxeles cambiados). El `temblorLuz` del piso 2 (2,5 Hz) sólo lo usa `particulasDemo.ts` y no llega al juego.

## Regresiones
- Cadencia (dato de MV-3, no es métrica del §7): 3,4 → 7,62 pasos/s (E/S/O) y 10,67 (N).
- La medida de parpadeo del arnés (`metricas.json › parpadeo.episodio_max`): 0,4 s → 0 y `destellos_s` 2 → 0. No es que mejore el parpadeo, es que la medida ya no lo ve (MV-10).
- Ninguna nota baja. M11 0,123 → 0,110; M8 0,605 → 0,604; fracción de cámara 28 % → 24,5 %.

## Lo que no pude verificar
- **Diagonales:** el puente sólo mueve por ejes. Ni deslizamiento ni cadencia en diagonal (56,6 px/s por eje con celdas de un eje).
- **Movimiento real con entrada** (R-02): todo sale del recorrido guionizado y de la simulación a 60 Hz con `alpha` 1. No medí la interpolación de `render(alpha)` a otras frecuencias de pantalla (90 o 120 Hz), donde el diente de sierra de MV-7 cambia.
- **Móvil real:** M2 con fracción está medido en el canvas de Chromium a DPR 3 y 2,625, no en un dispositivo.
- **Veto durante una transición real:** sólo con la escena de captura y con la función pura. No hay transiciones de sala (R-06).
- **Niebla en movimiento:** no tengo una métrica que diga si se percibe. Sólo cuento píxeles cambiados (mediana 292 por paso en el piso 3 y 41 en el 4) y la juzgo casi invisible a ojo.
- **V6–V8:** no hay criaturas en el motor.
- **Semillas:** probé 6 en la envolvente, incluida la de producción (7331); en pantalla sólo la 7331, durante 60 s.
