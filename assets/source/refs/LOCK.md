# Referencias fijadas — lenguaje visual de Umbral

> **Fijadas el 2026-12-05 (ronda 0).** Son la vara de medir de constructores y críticos: todo asset del kit y toda captura del render se comparan con estas imágenes y con las láminas de `docs/design/references/`.
> **No son assets del juego.** No se empaquetan ni se muestran. El arte final se produce aparte, con luz plana, y pasa por el pipeline de `scripts/assets/`.
> Cambiar una referencia fijada exige una fila nueva en este archivo (qué se sustituye y por qué) y otra en `docs/qa/rondas/BITACORA.md`.

**Origen:** imágenes generadas con `google/nano-banana-2.1/edit` a partir de recortes de las láminas del repo y, desde la tanda 2, de las referencias ya fijadas. Los originales PNG de 1376×768 están en el almacenamiento del generador (identificador de trabajo en cada fila); aquí se guarda una copia JPEG para consulta.
**Autor:** generación asistida, dirigida por William. **Licencia:** pendiente (pregunta abierta del harness §4); hasta decidirla, todo lo derivado entra con `placeholder: true`.

## Qué manda en cada referencia

Cada imagen se fija **por lo que se indica en «Vale para»** y nada más. Lo que aparece en «No vale para» es un defecto conocido de la imagen: no se copia.

| Frente | Archivo | Trabajo | Vale para | No vale para |
|---|---|---|---|---|
| 1. Identidad | `identidad/lobby-luz.jpg` | `01a246f7-95af…` | Proyección cenital ¾ con muros frontales y remate de bloques; contraste de una fuente cálida contra penumbra azul marino; densidad de detalle; tamaño de Daniel frente al tile | El ascensor (el GDD sólo tiene escaleras); el haz blanco de la linterna (en el juego el cono es ámbar) |
| 2. Daniel | `daniel/daniel-vistas.jpg` | `01a246fd-8739…` | Diseño de Daniel: chaqueta oliva, mochila marrón, pantalón gris, botas; proporción de ~2,5 cabezas en celda de 32×48; contorno oscuro de 1 px; vistas frente, espalda y perfil; variante con lámpara en mano | La vista frontal está dibujada a la altura de los ojos: en el juego la cámara está algo elevada. La lámpara es una linterna; la forma del objeto está por decidir (ver abajo) |
| 3. Amenazas | `amenazas/vigia-hoja.jpg` | `01a246f7-9657…` | Vigía: silueta vertical y estrecha, abrigo largo de bajo roto, cabeza lisa inclinada, brazos largos caídos, una sola ranura roja tenue | — |
| 3. Amenazas | `amenazas/vigia-escena.jpg` | `01a246fd-87ae…` | Lectura del Vigía dentro de una sala: silueta clara contra el suelo iluminado; cuña de suelo más claro que marca hacia dónde mira | La escala: aquí mide unos 3 tiles; en el juego ocupa una celda de 32×64 (2 tiles) |
| 3. Amenazas | `amenazas/sombra-hoja.jpg` | `01a246f7-966a…` | Sombra: forma baja y ancha pegada al suelo, violeta casi negro (`#2A1E33`) con borde violeta claro (`#6B5A86`); poses de reposo, estirada y contraída | La cuarta pose (con púas) se acerca demasiado a un monstruo: no se usa |
| 3. Amenazas | `amenazas/sombra-escena.jpg` | `01a246fd-87ac…` | Tamaño de la Sombra frente a Daniel y al tile; estela corta; el borde claro la mantiene legible sobre suelo oscuro | El cono atraviesa muros y muebles: en el juego la luz se ocluye. La Sombra aparece dentro del cono; su sitio habitual es el borde de la luz |
| 3. Amenazas | `amenazas/ana-silueta.jpg` | `01a246f7-965a…8728` (recorte) | Ana: de espaldas, pelo largo oscuro, quieta, halo frío `#A9C7D9`. Nunca en rojo ni con rasgos de enemiga | La proyección isométrica de la escena de origen (descartada) |
| 4. Arquitectura | `arquitectura/lobby-albedo-plano.jpg` | `01a246f7-9617…` | Cómo se ve el arte **sin luz pintada**: es lo que entra al motor como albedo. Construcción de muros en ¾, mostrador, sofás, plantas, tablón | El ascensor; la entrada acristalada en diagonal (todo va a la rejilla ortogonal) |
| 5. Pisos | `pisos/piso-1-lobby.jpg` | igual que identidad | Atmósfera del piso 1: penumbra azul marino, una lámpara cálida, administración al fondo | Ver identidad |
| 5. Pisos | `pisos/piso-2-pasillo.jpg` | `01a246fd-8861…` | Atmósfera del piso 2: pasillo longitudinal, papel pintado a rayas desconchado, felpudos, zapatos, triciclo; luz fría de televisor por una puerta; **marcas de tiza visibles sólo dentro del cono de la lámpara** | — |
| 5. Pisos | `pisos/piso-2-interior.jpg` | `01a246f7-9662…` | Interior de apartamento del piso 2: azul frío casi monocromo, televisor con nieve como única luz, retratos, mesa puesta | — |
| 5. Pisos | `pisos/piso-3-servicio.jpg` | `01a24700-3290…` | Atmósfera del piso 3: ladrillo marrón, tuberías de cobre con óxido, caldera, rejilla metálica, agua verde azulada, franja amarilla y negra, vapor, tabla | — |
| 5. Pisos | `pisos/piso-4-quemada.jpg` | `01a24700-3293…` | Atmósfera del piso 4: paredes carbonizadas, hueco en el forjado, fuego bajo con resplandor naranja y pavesas, extintor en la pared | — |
| 5. Pisos | `pisos/piso-5-azotea.jpg` | `01a24700-32f6…` | Atmósfera del piso 5: espacio abierto, lluvia, charcos, antena con baliza, caseta de escalera con luz cálida, perfil de ciudad; Ana junto a la barandilla | La baliza roja de la antena debe quedar pequeña para no leerse como peligro |
| 6. Luz y efectos | (las de pisos e identidad) | — | Calidez del ámbar, caída de la luz en bandas, charco de luz bajo cada lámpara, luz fría del televisor, resplandor del fuego, vapor, lluvia | — |
| 7. Interactuables | `interactuables/hoja.jpg` | `01a24700-6924…` | Llave, nota, tabla, extintor, tablón, luz de emergencia enrejada, radio, puerta cerrada y abierta, acceso a escalera, marca de tiza, contorno de selección `#F2D58A`, señal de salida `#3FBF7F` | El punto seguro está dibujado en isométrico; la lámpara aparece como farol, distinta de la que lleva Daniel |

## Diferencias entre pisos que no dependen del color

Sirven para el AC-10 (cinco atmósferas distinguibles en escala de grises).

| Piso | Forma del espacio | Textura dominante | Fuente de luz | Efecto en movimiento |
|---|---|---|---|---|
| 1 Lobby | Sala central amplia con cuartos laterales | Baldosa cuadrada en rejilla regular, mostrador curvo | Una lámpara de mesa; emergencia que parpadea | Polvo en el haz |
| 2 Apartamentos | Pasillo largo y estrecho con puertas | Papel pintado a rayas, alfombra | Televisor (fría, temblorosa) | Nieve del televisor |
| 3 Servicio | Sala partida por agua | Rejilla metálica, tuberías | Apliques enrejados | Vapor, reflejos del agua |
| 4 Planta quemada | Habitaciones rotas alrededor de un hueco | Hollín, ladrillo visto | Fuego (inestable) | Pavesas, humo |
| 5 Azotea | Abierto, con horizonte | Losa mojada, cables | Luna y una lámpara de puerta | Lluvia, ondas en charcos |

## Descartadas (no usar)

| Imagen | Motivo |
|---|---|
| Lobby A (`01a246f7-9606…`) | Proyección isométrica |
| Pasillo del piso 2, primera versión (`01a246f7-965a…872a`) | Proyección isométrica |
| Escena de azotea, primera versión (`01a246f7-965a…8728`) | Proyección isométrica; sólo se conserva el recorte de Ana |

## Por decidir (no lo resuelve esta sesión)

1. **Forma de la lámpara.** El GDD pide un cono delante de Daniel. La hoja de Daniel trae una linterna; la de interactuables, un farol. Propuesta de Visual: linterna de mano, y el icono de recogida se redibuja igual.
2. **Ascensor.** Aparece en las láminas y en dos referencias. El GDD sólo define escaleras. No se dibuja hasta que el GDD diga otra cosa.
3. **Rojo en el piso 5.** Las láminas ponen a Ana en rojo bajo una luna roja; aquí Ana va en azul frío y el rojo queda reservado para peligro.
