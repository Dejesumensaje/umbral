# Arte: amenazas y Ana

> **Estado:** v0, ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas que usa:** `assets/source/refs/amenazas/vigia-hoja.jpg`, `vigia-escena.jpg`, `sombra-hoja.jpg`, `sombra-escena.jpg`, `ana-silueta.jpg`.
> **Base:** [visual-style.md](../visual-style.md) §3 (medidas y silueta), §6, §7.3. Historia: [narrative.md](../narrative.md), «Las criaturas». GDD §4.5.
> Defectos de las referencias (escala del Vigía, cuarta pose de la Sombra, cono que atraviesa muros): [LOCK.md](../../../assets/source/refs/LOCK.md), «No vale para». Fuera de este documento: tiempos, velocidades y rangos (`content/balance/`).
> **Sin combate:** ninguna amenaza muestra herida, sangre ni muerte. El contacto es un reinicio.

## 1. Resumen

| | Vigía | Sombra | Ana |
|---|---|---|---|
| Celda | 32 × 64 | 48 × 32 | 32 × 48 |
| Hitbox (visual-style §3) | 24 × 16 en los pies | 24 × 20 | ninguna hostil |
| Silueta | Vertical, estrecha, +16 px sobre Daniel | Baja, ancha, pegada al suelo | Humana, la de Daniel |
| Qué comunica | «Mira: no te acerques a su línea» | «Está en lo oscuro: no le des luz» | «Está aquí: no huyas» |
| Color propio | Visor `R2`; cuerpo en `N3`–`N6` | Cuerpo `S1`, borde `S2` | Halo `A1`; ropa `N2`–`N4` |

## 2. Vigía

- **Silueta:** abrigo largo de bajo roto, cabeza lisa inclinada, brazos largos caídos. Sin casco, chaleco, arma, mochila ni lámpara cálida.
- **Visor:** una ranura de 1–2 px de alto en `R2`, emisiva (por encima de la luz). Ranura en la cara visible: sur y laterales; en la espalda no hay visor.
- **Orientaciones:** cuatro (lateral espejado). La dirección de la cabeza y el visor marcan hacia dónde mira.
- **Cono de visión:** cuña en el suelo, relleno claro de bajo contraste y **borde discontinuo `R2`** (la discontinuidad es la señal de forma). Se corta en muros y mobiliario. No tiñe a Daniel.

| Estado | Pose y señal visible | Cono |
|---|---|---|
| Patrulla | Camina lento, cuerpo erguido, brazos balanceando poco, cabeza inclinada | Cuña estable en la dirección de marcha |
| Se detiene al ver | Un fotograma de parada: pies juntos, cabeza gira hacia Daniel, visor más ancho 1 px | Cuña fija; el borde discontinuo pasa a segmentos más largos |
| Alerta | Cuerpo inclinado hacia Daniel, brazos adelantados 2–3 px, sin carrera | Cuña ancha, borde casi continuo; icono de peligro (`R2` sobre `R1`) sobre la cabeza |

- La pausa de patrulla se ve: el Vigía queda quieto y mirando, no se desvanece.
- Ruta y pausas declaradas en datos (referentes §5); el arte las deja contar en fotogramas.

## 3. Sombra

- **Silueta:** masa baja con borde irregular, de ~1 tile de ancho en reposo; sin patas, ojos, púas ni boca. Cuerpo `S1`, contorno `S2` de 1 px visible sobre suelo oscuro; el contorno exterior no es `N0` (se perdería).
- **Nunca invisible del todo:** dentro del halo de Daniel el contorno `S2` se ve siempre (3,2:1).
- **Lugar habitual:** borde de la luz. Bajo el cono de la lámpara se estira; fuera, queda quieta.

| Estado | Forma | Movimiento |
|---|---|---|
| Reposo | Masa baja, contorno cerrado | Ondulación del borde, ≤ 1 px |
| Investiga | Cabeza de la masa se alza 2–4 px hacia la fuente, estela corta detrás | Desplazamiento a tirones cortos, con pausas |
| Se estira hacia la luz | Alargada en la dirección de la luz, 1,5× su ancho en reposo | Estira y se queda; no cruza el cono con prisa |
| Se retira | Se contrae hacia el lado oscuro, vuelve a la forma de reposo | Movimiento lento, de espaldas a la luz |

- Contacto: la masa se extiende sobre Daniel un fotograma y la pantalla se funde al punto seguro. Sin daño dibujado.
- Estados de Sombra con su señal sonora llevan par visual: el estirarse **es** el aviso.

## 4. Ana

- **Sólo presencia.** Figura humana de espaldas o de perfil, pelo largo `N1`/`N0`, ropa `N3`–`N4`, tamaño de Daniel. Halo `A1` fino, a baja intensidad.
- **Estados:** quieta; gira la cabeza un fotograma (opcional, ronda posterior). No hay patrulla, cono ni carrera.
- Aparece sólo en momentos narrativos; se oye antes de verse (narrative, regla 3).

| Diferencia obligatoria | Ana | Amenazas |
|---|---|---|
| Silueta | Humana, proporción de Daniel | Vigía: vertical y alargada. Sombra: baja, sin cabeza |
| Color | `A1` frío, nunca `R2` | `R2`, `S1`/`S2` |
| Luz | Halo suave propio, sin cono | Cono con borde discontinuo, o contorno `S2` |
| Movimiento | Quieta o lenta, jamás se acerca rápido | Patrulla, estiramiento |
| Rasgos | Cabello, ropa civil, sin visor ni ranura | Visor rojo o masa sin rostro |

## 5. Telégrafo del peligro (sin depender sólo de color ni de audio)

| Peligro | Forma | Color | Audio (par, nunca único) |
|---|---|---|---|
| Vigía te ve | Cono con borde casi continuo; icono de peligro sobre la cabeza; cuerpo inclinado | `R2` | Aviso corto |
| Vigía cerca | Visor ensanchado y cuña fija | `R2` | — |
| Sombra cerca | Contorno irregular, estirada | `S2` | Roce o murmullo |

- Todo icono de peligro lleva forma (triángulo con marca), no sólo rojo.
- Si el Vigía se ve a la vez que la Sombra, cada uno conserva su propio color; nunca se mezclan `R2` y `S2`.

## Lista de comprobación para críticos

1. Las tres figuras se distinguen en negro sobre gris.
2. El Vigía mide 16 px más que Daniel y no lleva casco, chaleco ni arma.
3. El visor `R2` del Vigía está por encima de la luz y no se ve en su espalda.
4. El borde del cono del Vigía es discontinuo y se corta en muros.
5. La Sombra no tiene ojos, púas ni silueta erguida; el contorno `S2` se ve dentro del halo.
6. Cada criatura muestra ≥ 3 estados diferentes en una tira de fotogramas.
7. Ana no usa `R2`, no lleva cono y no tiene visor.
8. Ninguna imagen muestra sangre, herida ni cuerpo caído.
9. Ningún aviso depende sólo de color o sólo de audio.

## Preguntas abiertas

| ID | Pregunta |
|---|---|
| ART-A1 | Cuerpo del Vigía: la referencia es verde grisáceo, fuera de la paleta. Propuesta: `N3`–`N6`; confirmar o añadir una rampa. |
| ART-A2 | Icono de peligro: no existe en el kit; definir en `interactuables.md`/UI y comprobar que `R1` sobre `R2` cumple 3:1. |
| ART-A3 | Estados de Sombra: la historia da «forma rápida»; el GDD, «investiga». ¿Velocidad del estiramiento en `content/balance/`? |
| ART-A4 | Ana gira la cabeza: ¿se permite? Narrative dice «ambigua hasta el piso 4». |
| ART-A5 | Fuego del piso 4 con Sombra: ¿la Sombra cruza el resplandor naranja? Falta regla. |

## Medidas de movimiento (ronda 2, 2026-12-05)

> **Fuente única de las cifras:** [`assets/source/kit/kit-2.procedencia.json`](../../../assets/source/kit/kit-2.procedencia.json), claves `medidasVigia` y `medidasSombra`. Los valores van copiados tal cual, con el punto decimal del JSON. Lo que el JSON no trae figura como «sin medir».
> Son medidas de los clips de referencia, para dibujar y ordenar fotogramas. No son valores de juego: velocidades, rangos y tiempos van en `content/balance/`.

### Vigía v2: caminar (vigente)

Clip `vigia-lado-v2 (01a2474b-6f22)`, vista lateral. **Sustituye a las medidas del clip V1** (25,6 fotogramas por paso, 1,07 s; zancada/altura 0,37), que eran del diseño anterior y quedan retiradas.

| Medida | Valor | Unidad | Clave en `medidasVigia` |
|---|---|---|---|
| Cadencia del clip | `24` | fps | `fps` |
| Periodo de un paso | `35.85` | fotogramas | `periodoPasoFotogramas` |
| Periodo de un paso | `1.494` | s | `periodoPasoSegundos` |
| Fotogramas por ciclo (dos pasos) | `72` | fotogramas | `fotogramasPorCiclo` |
| Zancada / altura | `0.403` | relación | `zancadaRelativaAltura` |
| Zancada | `25.0` | px | `zancadaPx` |
| Ciclo de dos pasos | `49.9` | px de juego | `cicloPx` |
| Fotogramas clave del ciclo | `19, 28, 37, 46, 55, 64, 73, 82` | n.º de fotograma del clip | `fotogramasClave` |
| Contactos de pie | `19, 54, 91` | n.º de fotograma del clip | `contactos` |

- Nota del JSON (`medidasVigia.nota`): «Ciclo de dos pasos en píxeles de juego = 2 × zancada × 62. El clip repite cada fotograma 2-3 veces (cadencia efectiva ~8-12 fps).»
- Los ocho fotogramas clave son los de `vigia_caminar_e_0` … `vigia_caminar_e_7` (celda 32 × 64, ancla 16, 62; `escala` `6.5`, píxeles de clip por píxel de juego).
- **Sin medir:** comparación con el paso de Daniel (el «40 % más lento» era del clip V1); velocidad de desplazamiento; caminar hacia el norte y hacia el sur (el clip es lateral); descripción de tronco, brazos y bajo del abrigo en el clip v2.

### Sombra: reposo

| Medida | Valor | Fuente |
|---|---|---|
| Reposo | Ondulación del borde y del lóbulo frontal, sin desplazamiento. Sirve para el estado de reposo | Clip V1 (sin cambios) |

### Sombra: embestida

Clip `sombra-embestida (artifacts/video/v3/sombra-embestida.mp4)`, `24` fps (`medidasSombra.fps`). Medidas de origen: `artifacts/video/medidas-sombra-embestida.json` (`fuenteMedidas`). **Unidad: píxeles de clip**, no de juego (`unidades`).

Fases (`medidasSombra.fases`):

| Fase | Fotogramas (inicio–fin) | Duración en fotogramas | Duración (s) | Detalle del JSON |
|---|---|---|---|---|
| Reposo (`reposo`) | `0`–`21` | `22` | `0.92` | — |
| Contracción (`contraccion`) | `22`–`45` | `24` | `1.0` | «22-26 se recoge (ancho 218→157, alto 114→150); 26-39 meseta en bola alta (154×158); 40-45 se aplasta antes de salir (160×123)» |
| Salto (`salto`) | `46`–`56` | `11` | `0.46` | «46-52 aceleración (centroide x 304→555, ~41 px/fotograma como máximo, 6 fotogramas = 0.25 s); 52-56 frena hasta cx 600» |
| Asentado (`asentado`) | `56`–`66` | `10` | `0.42` | «ancho 326→248 y alto 75→99; caja y área estables desde 66 (cx 605, 248×99)» |
| Quieta (`quieta`) | `66`–`106` | sin medir | sin medir | — |

Forma y recorrido:

| Medida | Valor | Unidad | Clave en `medidasSombra` |
|---|---|---|---|
| Reposo: ancho | `224` | px de clip | `reposo.ancho` |
| Reposo: alto | `111` | px de clip | `reposo.alto` |
| Reposo: relación ancho/alto | `2.02` | relación | `reposo.relacion` |
| Distancia del centroide | `358` | px de clip | `distancia.centroidePx` |
| Distancia en anchos de reposo | `1.6` | anchos de reposo | `distancia.enAnchosDeReposo` |
| Ancho máximo | `427` (fotograma `50`) | px de clip | `estiramiento.anchoMax.px` |
| Ancho máximo frente a reposo | `1.91` | × reposo | `estiramiento.anchoMax.vsReposo` |
| Alto máximo | `204` (fotograma `48`) | px de clip | `estiramiento.altoMax.px` |
| Alto máximo frente a reposo | `1.84` | × reposo | `estiramiento.altoMax.vsReposo` |
| Alto mínimo | `66` (fotograma `52`) | px de clip | `estiramiento.altoMin.px` |
| Alto mínimo frente a reposo | `0.59` | × reposo | `estiramiento.altoMin.vsReposo` |
| Relación ancho/alto máxima | `6.17` (fotograma `52`) | relación | `estiramiento.relacionAnchoAltoMax.valor` |
| Relación máxima frente a reposo | `3.05` | × reposo | `estiramiento.relacionAnchoAltoMax.vsReposo` |
| Final: ancho | `248` | px de clip | `final.ancho` |
| Final: alto | `99` | px de clip | `final.alto` |
| Final frente a reposo: ancho | `1.11` | × reposo | `final.vsReposoAncho` |
| Final frente a reposo: alto | `0.89` | × reposo | `final.vsReposoAlto` |

- Nota de distancia (`distancia.nota`): «centroide x 247→605; el borde izquierdo avanza 335 px (1,5 anchos)».
- Nota del final (`final.nota`): «queda más baja y 11 % más ancha que en reposo».
- **Fotogramas que no valen** (`fotogramasNoValidos`): `26-39` «silueta alta de fantasma con dos ranuras claras a modo de ojos»; `40-45` «bola con lóbulo, forma ambigua»; `46-50` «babosa en diagonal (sin extremidades, pero no es una mancha baja)».
- **Fotogramas limpios** (`fotogramasLimpios`): `52-66` «mancha baja alargada, sin ojos ni extremidades; contorno de 1 px; cola afilada a la izquierda»; `0-21` «reposo charco con borde ondulado».
- Propuesta del JSON (`propuesta`), sin aplicar: «No sustituidos. Candidatos: sombra_embestida = f52 o f54 (estirada, baja, horizontal); sombra_retroceso/asentada = f60-f64. El final (cúpula con cola) no coincide con el charco de reposo: la mancha cambia de forma al asentarse.»
- **Sin medir:** todas las medidas anteriores en píxeles de juego o en tiles (el JSON no da la escala del clip de la Sombra); velocidad de la embestida en unidades de juego; duración de la fase quieta; embestida en otras direcciones.

