# Rúbrica de críticos — rondas construir → criticar → corregir (R-03)

Cinco críticos independientes la aplican cada ronda. Reciben: recortes de referencia, capturas/hojas de contacto, `metricas.json` y este archivo. No conocen cómo se construyó. Hallazgos van a [HALLAZGOS.md](HALLAZGOS.md). Valores marcados **propuesto** no están fijados por GDD/spec/dispositivos: requieren revisión humana.

## 1. Cómo puntuar

| Nota | Ancla |
|---|---|
| 0–2 | Ausente o roto: el criterio no se cumple en ninguna captura |
| 3 | Intento visible pero inaceptable: incumple en la mayoría de las capturas; un jugador lo notaría de inmediato |
| 6 | Mixto: cumple en escenas fáciles y falla en las difíciles (la más oscura, bordes de sala, cámara en movimiento) |
| 8 | Cumple en todas las escenas capturadas; sólo defectos menores que un revisor atento señalaría |
| 10 | Indistinguible de la referencia o mejor; ningún defecto hallado tras buscarlo |

Usa enteros. 9 y 7 son intermedios. No inflar: ante duda entre dos notas, la menor.

| Severidad | Definición |
|---|---|
| `bloqueante` | Rompe un invariante de AGENTS.md/GDD o un AC de la spec (legibilidad, WCAG 2.3.1, FPS Primario, dependencia fuera de ADR-001) |
| `mayor` | Degrada claramente el criterio; un jugador lo percibe sin buscarlo; nota ≤ 6 |
| `menor` | Defecto aislado o pulido; no afecta al uso |

Reglas:
1. Toda nota < 8 lleva evidencia (archivo + región `x,y,w,h` o nº de fotograma) y **un** fix concreto y accionable (qué cambiar, dónde, valor propuesto).
2. Compara con `metricas.json` de la ronda anterior. Toda métrica que empeore (fuera del margen indicado en §7) o nota que baje se lista en «Regresiones», aunque siga ≥ 8.
3. Sin evidencia no hay hallazgo. Si no puedes verificar algo, dilo en «Lo que no pude verificar»; no lo puntúes por intuición.
4. Mide con las herramientas del input; no estimes a ojo lo que `metricas.json` ya trae.
5. Compara siempre contra el recorte de referencia del piso correspondiente, no contra tu idea de «pixel art de terror».

Referencia de aspecto (hoja «Piso 1: Lobby y Administración»): lámparas de sodio cálidas sobre azul marino casi negro, contornos oscuros, pixel art urbano detallado, tiles de 32×32.

## 2. Crítico Estilo (fidelidad a las hojas de referencia)

Evidencia: recortes de referencia por piso, hoja de contacto de tiles y sprites a escala 1:1 y ×2, capturas de la sala de prueba, `metricas.json`.

| ID | Criterio | Qué se mira |
|---|---|---|
| E1 | Contorno | Contorno oscuro continuo de 1 px en sprites y objetos, mismo tono base; sin halos claros ni contorno que falte en un lado |
| E2 | Paleta | Colores dentro de la paleta base + la del piso; sin degradados fuera de paleta salvo la capa de luz |
| E3 | Materiales | Hormigón, madera, metal, baldosa, cristal distinguibles por textura y no sólo por color |
| E4 | Luz: color y calidez | Luces cálidas (sodio) sobre ambiente azul-marino; temperatura coherente con el piso; sin blanco puro ni gris sucio |
| E5 | Proporción de oscuridad | Escena mayormente oscura pero con focos legibles; comparar con el recorte de referencia |
| E6 | Densidad de detalle | Suelo, pared y mobiliario con detalle comparable a la referencia; sin superficies planas ni ruido uniforme |
| E7 | Integridad de la rejilla de píxel | Sin difuminado, sin píxeles de tamaños mezclados, sin rotación/escala fraccional; nítido con DPR 3 |
| E8 | Coherencia sprites–tiles | Daniel, criaturas y objetos comparten contorno, saturación y tamaño de píxel con los tiles |

Umbral de paso: ningún criterio < 8 sin seguimiento aceptado; E7 < 8 es `mayor` como mínimo. Métricas asociadas: M1, M2, M3, M4.

## 3. Crítico Diseño y lectura

Evidencia: capturas de la escena más oscura (brillo simulado 50 %), con/sin contraste reforzado, hoja de contacto por piso, capturas con controles táctiles superpuestos (horizontal, 16:9 y 20:9).

| ID | Criterio | Qué se mira |
|---|---|---|
| D1 | Daniel siempre distinguible | Silueta legible en todas las capturas, incluida la más oscura (AC-01) |
| D2 | Colisiones próximas | Paredes, huecos, fuego y mobiliario bloqueante a ≤ 3 tiles distinguibles de suelo transitable |
| D3 | Interactuable seleccionado | Distinguible del resto; con contraste reforzado se identifica por forma/contorno/movimiento, no sólo color (AC-05) |
| D4 | Salida | La salida/puerta es identificable en todo momento |
| D5 | Composición y focos | Un foco claro por escena; la luz guía hacia el objetivo; sin competencia entre focos |
| D6 | Identidad por piso | Cada piso tiene lectura propia (paleta, materiales, luz) distinguible en la hoja de contacto sin etiquetas |
| D7 | Inquietud en lo cotidiano | Tensión por espacio ordinario mal iluminado; sin clichés (sangre, calaveras, ojos, manos, rostros) ni adjetivos de horror en la UI |
| D8 | Áreas seguras de UI | Stick e botones táctiles fuera del centro de la escena; no tapan a Daniel, interactuable ni salida; icono + verbo |

Umbral de paso: **D1–D4 son invariantes: < 8 es `bloqueante`.** Resto ≥ 8. Un invariante que dependa sólo del color es `bloqueante` aunque se vea. Métricas: M5, M6, M7 y M2.

## 4. Crítico Movimiento

Evidencia: secuencias de fotogramas (mín. 60 consecutivos por escena), `metricas.json` con deslizamiento de pies y jitter, registro de intensidad de luz por tiempo.

| ID | Criterio | Qué se mira |
|---|---|---|
| V1 | Ciclo de caminar/reposo | Fotogramas consistentes: mismo volumen, contorno y punto de apoyo; sin saltos de silueta entre fotogramas; 8 direcciones coherentes |
| V2 | Deslizamiento de pies | Cadencia del ciclo creíble a la velocidad fijada. Desde la ronda 3 el patinaje del pie se acepta como estilización (decisión de Mario: a 4 tiles/s ninguna cadencia creíble lo evita); M10 se informa, no puntúa |
| V3 | Cámara | Suavizado sin temblor; se detiene en los límites y nunca muestra el exterior de la sala (AC-02); sin corte brusco |
| V4 | Cadencia del parpadeo | Episodios ≤ 2 s, ≤ 3 destellos/s, nunca en transición; con `Reducir parpadeo`, variación suave (AC-03, AC-04) |
| V5 | Partículas y niebla | Deriva lenta; no bloquea lectura (D1–D4); sin saltos de tamaño de píxel |
| V6 | Vigía | Silueta vertical y paso lento en su bucle de movimiento; la cuña de suelo que marca hacia dónde mira se lee. No se puntúa comportamiento (es R-05) |
| V7 | Sombra | Forma baja y rápida en su bucle de movimiento; el borde claro la mantiene legible sobre suelo oscuro. No se puntúa comportamiento (es R-06) |
| V8 | Ana | Nunca se lee como enemiga (sin silueta, velocidad ni trayectoria de amenaza); se oye antes de verse |

Umbral de paso: V4 < 8 es `bloqueante` (WCAG 2.3.1). V8 < 8 es `bloqueante`. V6–V8 se puntúan «n/a» si la ronda no incluye criaturas (no cuenta como 8). Métricas: M8, M9, M10, M11.

## 5. Crítico Rendimiento

Evidencia: `metricas.json` (p50/p95, tiempo largo, draw calls, memoria de texturas, bundle, primer fotograma), build de producción de la preview.

**Aviso:** las cifras headless/escritorio son **indicativas**. La puerta real (≥ 55 fps sostenidos en el dispositivo Primario, medida por una persona según `docs/qa/dispositivos.md` §3) sigue siendo humana y no la sustituye este crítico.

| ID | Criterio | Qué se mira |
|---|---|---|
| P1 | Tiempo de fotograma | p50 y p95 de la sala con todas las luces (M12) |
| P2 | Fotogramas largos | Porcentaje de fotogramas > 18,2 ms (M13) |
| P3 | Draw calls | Estables entre fotogramas; sin picos al activar luces/partículas |
| P4 | Memoria de texturas | Atlas sin duplicados; sin texturas de luz del tamaño de la pantalla por cada fuente |
| P5 | Tamaño del bundle | JS + assets iniciales dentro del presupuesto (M16) |
| P6 | Primer fotograma / primer movimiento | Primer fotograma pintado y primer movimiento < 2 s (GDD §9) |
| P7 | Coste de la capa de luz | Alternativa más barata disponible si P1 falla (gradiente precalculado antes que filtro, según spec) |

Umbral de paso: P1 y P2 dentro de objetivo en headless; fuera de objetivo es `mayor`, nunca `bloqueante` por sí solo (no hay medición real). Métricas: M12–M16.

## 6. Crítico Accesibilidad y código

Evidencia: `metricas.json`, `content/balance/light.json`, `assets/manifest.json`, salida de `npm test` y `npm run typecheck`, `package.json`, capturas con/sin ajustes.

| ID | Criterio | Qué se mira |
|---|---|---|
| A1 | Parpadeo | ≤ 2 s por episodio y ≤ 3 destellos/s (M9); nunca en transición |
| A2 | `Reducir parpadeo` | Efecto medible: sin cambios bruscos; persiste tras recargar |
| A3 | Contraste reforzado | Interactuable identificable sin color (forma/contorno/movimiento) |
| A4 | Contraste de texto | ≥ 4,5:1 en todo texto de UI sobre su fondo (M7) |
| A5 | Núcleo puro | `src/Game/` sin imports de PixiJS ni del DOM |
| A6 | Números de juego | Velocidades, rangos, tiempos, intensidades sólo en `content/balance/`; textos en `content/` |
| A7 | Dependencias | Sin dependencia de ejecución fuera de ADR-001 |
| A8 | TypeScript y tests | `strict` activo; typecheck limpio; hay test para cada regla automatizable (parpadeo, cámara, contraste) |
| A9 | Manifiesto | Todo asset está en `assets/manifest.json` con autor, licencia y `placeholder` |

Umbral de paso: A1, A5, A7, A9 < 8 es `bloqueante`. Resto ≥ 8. Ninguna información crítica depende sólo del audio o del color.

## 7. Métricas objetivas

Las calculan scripts y se escriben en `metricas.json`; los críticos las leen, no las recalculan. «Margen de regresión» = empeoramiento tolerado sin explicación.

| ID | Métrica | Definición | Unidad | Objetivo | Margen | Fuente |
|---|---|---|---|---|---|---|
| M1 | Conformidad de paleta | % de píxeles opacos del sprite/tile cuyo color está en la paleta base + piso | % | 100 (spec R-03 AC-08, enm.) | 0 pt | `metricas.json › estilo.paleta` |
| M2 | Integridad de rejilla | % de bloques de 1 píxel nativo sin mezcla ni interpolación en la captura a escala entera | % | ≥ 99 (propuesto) | −0,5 pt | `metricas.json › estilo.rejilla` |
| M3 | Distancia de histograma | Distancia entre histograma de color de la captura y el del recorte de referencia del piso (p. ej. χ² o EMD, a fijar) | adim. | ≤ umbral a calibrar con ronda 1 | +10 % | `metricas.json › estilo.histograma` |
| M4 | Proporción de oscuridad | % de píxeles del cuadro completo con luminancia relativa < 0,05 en la escena más oscura (`worst-case-dark-piso-1`); se informa también la parte con L > 0,1 | % | 90 (fijado tras la ronda 3, [visual-style §6.1](../../design/visual-style.md#61-norma-de-lectura-en-oscuridad-fijada-tras-la-ronda-3)) | ±5 pt | `metricas.json › luz.oscuridad` |
| M5 | Contraste de Daniel | Razón de contraste (WCAG) entre la silueta de Daniel y el fondo local (anillo de 3 tiles) en la escena más oscura | :1 | ≥ 3 (propuesto) | −0,3 | `metricas.json › lectura.daniel` |
| M6 | Contraste del interactuable | Ídem, interactuable seleccionado, con y sin contraste reforzado | :1 | ≥ 3 normal, ≥ 4,5 reforzado (propuesto) | −0,3 | `metricas.json › lectura.interactuable` |
| M7 | Contraste de texto | Menor razón de contraste de texto de UI sobre su fondo | :1 | ≥ 4,5 (AGENTS/GDD §7 exige contraste; cifra WCAG AA) | 0 | `metricas.json › ui.texto` |
| M8 | Duración de episodio de parpadeo | Mayor duración continua de variación de luz de emergencia | s | ≤ 2 (spec R-03) | 0 | `metricas.json › parpadeo.episodio_max` |
| M9 | Destellos por segundo | Máximo de transiciones claro↔oscuro en cualquier ventana de 1 s | 1/s | ≤ 3 (spec R-03, WCAG 2.3.1) | 0 | `metricas.json › parpadeo.destellos_s` |
| M10 | Deslizamiento de pies | Desplazamiento de Daniel por fotograma de ciclo menos longitud de zancada esperada | px/fotograma | Informativa desde la ronda 3 (antes ≤ 1); el patinaje se acepta | — | `metricas.json › movimiento.deslizamiento` |
| M11 | Jitter de cámara | Desviación típica de la aceleración de la cámara con Daniel a velocidad constante | px | ≤ 0,5 (propuesto) | +0,25 | `metricas.json › camara.jitter` |
| M12 | Tiempo de fotograma | p50 y p95 en 60 s de recorrido con todas las luces | ms | p50 ≤ 12, p95 ≤ 16,7 (propuesto; 55 fps = 18,2 ms) | +1 ms | `metricas.json › rendimiento.frame` |
| M13 | Fotogramas largos | % de fotogramas > 18,2 ms (equivale a < 55 fps) | % | ≤ 2 (propuesto) | +0,5 pt | `metricas.json › rendimiento.largos` |
| M14 | Draw calls | Máximo y mediana por fotograma | n | ≤ 60 (propuesto) | +10 % | `metricas.json › rendimiento.draw_calls` |
| M15 | Memoria de texturas | Suma de texturas en GPU | MB | ≤ 64 (propuesto) | +10 % | `metricas.json › rendimiento.texturas` |
| M16 | Bundle y primer fotograma | JS+assets iniciales comprimidos; tiempo hasta primer fotograma | KB / ms | ≤ 1500 KB; ≤ 2000 ms (propuesto; 2 s es GDD §9 para primer movimiento) | +10 % | `metricas.json › carga` |

## 8. Plantilla de informe (cada crítico)

```
# Informe — <Crítico> — Ronda <N>
**Veredicto:** aprobado | aprobado con hallazgos | rechazado
**Build / commit:** <sha>   **Comparado con:** ronda <N-1>

## Notas
| ID | Criterio | Nota (0–10) | Δ vs ronda anterior |
|---|---|---|---|

## Hallazgos
| Métrica / criterio | Severidad | Evidencia | Fix propuesto |
|---|---|---|---|

## Regresiones
(métrica o nota, valor anterior → actual, o «ninguna»)

## Lo que no pude verificar
(y por qué)
```

Veredicto: `rechazado` si hay algún `bloqueante`; `aprobado con hallazgos` si hay `mayor`/`menor` o notas < 8; `aprobado` si no hay hallazgos.

## 9. Regla de salida de ronda

Una ronda pasa si **todo** se cumple:
1. Cero hallazgos `bloqueante` abiertos.
2. Cada criterio ≥ 8, o tiene seguimiento aceptado (ID en HALLAZGOS.md, responsable y ronda objetivo) por quien cierra la ronda.
3. Ninguna regresión de métrica sin explicación escrita (fuera del margen de §7).

Un seguimiento nunca puede cubrir un `bloqueante`. La puerta de FPS real en dispositivo Primario no se evalúa aquí.

## 10. Datos que faltan

| Qué | Dónde hace falta | Estado |
|---|---|---|
| Paleta base y por piso con valores hex | M1, E2 | `visual-style.md` en borrador |
| Tolerancia de «cerca de paleta» y método de histograma | M1, M3 | Sin definir |
| Dispositivo Primario y modelos | P1–P2, M12 | P-04 abierta en dispositivos.md |
| Umbral FPS | P1, M13 | La enmienda de la spec R-03 (AC-06) adopta ≥ 55 de dispositivos.md; falta el G0 de Mario |
| Definición de «sostenido» | M13 | P-03 abierta |
| Velocidad de Daniel y longitud de zancada | M10 | Velocidad fijada: `player.json › speedTilesPerSecond` = 4 (Mario, 2026-12-06). Cadencia en `animacion-daniel.json › cadenceStepsPerS`, provisional (2 pasos/s) hasta ajustarla con William; el avance por ciclo se deriva |
| Presupuesto de bundle, draw calls y memoria | M14–M16 | No fijado en ADR-001 ni spec |
| Protocolo de rondas (PLAN §9) | §9 | Está en la PR #1 (`docs/plan-v2`), aún sin fusionar |
| Cómo simular «brillo 50 %» en capturas | D1, M4, M5 | Fijado tras la ronda 3: luminancia lineal × 0,5 ([visual-style §6.1](../../design/visual-style.md#61-norma-de-lectura-en-oscuridad-fijada-tras-la-ronda-3)) |
