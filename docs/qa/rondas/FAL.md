# Registro de generación de imágenes

Tope acordado: 75 USD. Sólo el orquestador envía trabajos. Coste estimado por imagen: ≈ 0,05 USD a 1K, ≈ 0,07 USD a 2K.

Vídeo de referencia de movimiento: `minimax/h3-max/image-to-video`, 0,05 USD por segundo (un clip de 3–4 s a 480P ≈ 0,15–0,20 USD).

| Partida | Previsto |
|---|---|
| Imágenes de exploración y referencias fijadas | ≈ 25 USD |
| Clips de movimiento (unos 60, con repeticiones) | ≈ 12 USD |
| Assets del kit y correcciones entre rondas | ≈ 20 USD |
| Reserva | ≈ 18 USD |

**Gastado (estimado):** 0,94 USD (18 imágenes; los 4 clips de la tanda V1 entraron en el cupo gratuito)

| Tanda | Frente | Modelo | Imágenes | Coste est. | Salida | Elegida / descartada |
|---|---|---|---|---|---|---|
| 1 | Identidad piso 1 — lobby A (fiel a lámina) | `google/nano-banana-2.1/edit` | 1 | 0,05 | `01a246f7-9606…` | Descartada como arquitectura (salió isométrica). Se conserva sólo como nota de calidez de luz |
| 1 | Identidad piso 1 — lobby B (oscuro, una lámpara) | ídem | 1 | 0,05 | `01a246f7-95af…` | **Elegida**: proyección correcta, contraste cálido/frío |
| 1 | Piso 1 — base sin iluminar | ídem | 1 | 0,05 | `01a246f7-9617…` | **Elegida** como referencia de albedo plano |
| 1 | Piso 2 — pasillo | ídem | 1 | 0,05 | `01a246f7-965a…872a` | Descartada (isométrica); se repite en la tanda 2 |
| 1 | Piso 2 — interior de apartamento | ídem | 1 | 0,05 | `01a246f7-9662…` | **Elegida**: atmósfera del piso 2 |
| 1 | Vigía — hoja de diseño | ídem | 1 | 0,05 | `01a246f7-9657…` | **Elegida**: silueta vertical, sin equipo táctico |
| 1 | Sombra — hoja de diseño | ídem | 1 | 0,05 | `01a246f7-966a…` | **Elegida**: forma baja, violeta con borde claro |
| 1 | Ana en azotea | ídem | 1 | 0,05 | `01a246f7-965a…8728` | Parcial: silueta y halo frío de Ana elegidos; escena descartada (isométrica) |
| 2 | Daniel — vistas y variante con lámpara | `google/nano-banana-2.1/edit` | 1 | 0,05 | `01a246fd-8739…` | **Elegida** |
| 2 | Piso 2 — pasillo (proyección corregida) | ídem | 1 | 0,05 | `01a246fd-8861…` | **Elegida** |
| 2 | Vigía en escena | ídem | 1 | 0,05 | `01a246fd-87ae…` | **Elegida** (la escala no vale: mide 3 tiles) |
| 2 | Sombra en escena | ídem | 1 | 0,05 | `01a246fd-87ac…` | **Elegida** (el cono atraviesa muros: no vale) |
| 2 | Piso 3 — servicio | ídem | 1 | 0,05 | `01a24700-3290…` | **Elegida** |
| 2 | Piso 4 — planta quemada | ídem | 1 | 0,05 | `01a24700-3293…` | **Elegida** |
| 2 | Piso 5 — azotea con Ana | ídem | 1 | 0,05 | `01a24700-32f6…` | **Elegida** |
| 2 | Interactuables y señales | ídem | 1 | 0,05 | `01a24700-6924…` | **Elegida** (punto seguro y lámpara a redibujar) |
| V1 | Movimiento: Daniel de lado, Daniel de frente, Vigía de lado, Sombra (4 clips de 4 s, 480P) | `minimax/h3-max/image-to-video` | 4 clips | 0,00 (cupo gratuito del servicio; sin él serían ≈ 0,80) | `01a24705-f5a1…`, `…f55c…`, `…f623…`, `…f5fd…` | Daniel (2) y Vigía **elegidos**; Sombra parcial (sólo reposo) |
| K1 | Kit piso 1 — hoja de tiles de luz plana (2K) | `google/nano-banana-2.1/edit` | 1 | 0,07 | `01a24708-fd37…` | **Elegida**: 18 tiles en el kit v1 |
| K1 | Kit piso 1 — hoja de props de luz plana (2K) | ídem | 1 | 0,07 | `01a24708-fcc1…` | **Elegida**: 15 props en el kit v1 |
| V2 | Movimiento: Daniel de espaldas (4 s, 480P) | `minimax/h3-max/image-to-video` | 1 clip | 0,00 (cupo gratuito) | `01a24710-1265…` | **Elegido**: 8 fotogramas clave en el kit |

