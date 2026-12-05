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

## Medidas de movimiento (clips V1, 2026-12-05)

| Figura | Medida | Valor |
|---|---|---|
| Vigía | Fotogramas por paso (24 fps) | 25,6 (1,07 s): un 40 % más lento que Daniel |
| Vigía | Zancada / altura | 0,37 (pasos cortos); tronco rígido, brazos casi quietos, el bajo del abrigo oscila tras cada paso |
| Sombra | Reposo | Ondulación del borde y del lóbulo frontal, sin desplazamiento. Sirve para el estado de reposo |
| Sombra | Embestida | **Falta**: el clip V1 no la muestra. Hace falta otro clip con fotograma inicial (reposo) y final (estirada) |

