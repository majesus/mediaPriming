# Protocolo de actuación

Instrucciones para poner en marcha una investigación con mediaPriming. La **parte A** es la guía exacta de uso de la aplicación para el estudio de caso (participante Manolo, pareja Cristina). La **parte B** es el protocolo general, aplicable a cualquier estudio de esta naturaleza. Lo pendiente está en `docs/tareas-pendientes.md`. Alcance vigente: estudio de caso, ilustrativo o docente; el índice individual no es un diagnóstico ni predice por sí solo el destino de una relación (Hedge et al., 2018, sobre la fiabilidad de diferencias individuales en tareas de tiempo de reacción; Cameron et al., 2012, sobre la validez predictiva modesta del priming secuencial; véase `pendientes-y-recomendaciones.md`).

## Parte A. Qué hacer en la aplicación

**Preparación del equipo.** Use un ordenador (no móvil) con **Chrome**, un único equipo y la misma pantalla durante toda la sesión, cerrando las demás pestañas y programas. Conecte el equipo a la corriente, desactive las notificaciones y el ahorro de energía, y coloque a la persona a distancia constante de la pantalla.

**Paso 1. Abrir la aplicación.** Entre en https://majesus.github.io/mediaPriming. Los datos y las imágenes no salen del navegador.

**Paso 2. Configuración, categorías de imágenes.** Pulse **Configuración ⚙** y abra el bloque **03 Primes (imágenes)**.
En la categoría **Pareja** pulse **Subir imágenes…**, arrastre `Cristina.zip` (o sus cuatro fotografías) y compruebe que aparece una persona con cuatro posturas: rostro frontal, perfil, cuerpo de pie y sentado. Pulse **Usar estas imágenes**.
En la categoría **Desconocidos** se mantienen las imágenes de control por defecto (mujeres, generadas con IA) mientras no decida otras; deben coincidir en sexo con la pareja. Si va a usar fotografías reales de desconocidas, pida su consentimiento por separado.
La categoría **Uno mismo** es opcional y está inactiva por defecto: solo actívela si desea ese contraste, y suba `Manolo.zip`.
Marque **Usar en la tarea** en cada categoría que desee presentar y deje la **Categoría principal** en la pareja.

**Paso 3. Condiciones del estudio.** En la misma configuración compruebe: prime de **300 ms**, un bloque de orientación y dos de medida, orden aleatorio, y la **Medida explícita** activa con 15 pares y 7 puntos. Deje activa la opción **Conservar el lado original de cada adjetivo**. Si cambia algo respecto a los valores por defecto, anótelo en la ficha de sesión (parte B). Pulse **Aplicar y cerrar**. Para repetir el mismo montaje, use **Guardar ajustes (.json)**; las imágenes no se guardan en ese archivo y habrá que volver a subirlas.

**Paso 4. Pestaña Tarea.** Introduzca un **código de participante** (no escriba el nombre), lea el texto de consentimiento y marque la confirmación. Si entrega el equipo a otra persona, pulse **Entregar al participante** (oculta Configuración y Resultados). Pulse **Comenzar la tarea**: la aplicación carga las imágenes, **calibra el refresco de pantalla** y pasa a pantalla completa. Si indica que el refresco no es fiable o es inestable, la sesión se marca como no elegible para el índice: cierre programas, repita o cambie de equipo.

**Paso 5. Durante la tarea.** La persona responde con las teclas indicadas (F y J por defecto) lo más rápido y exactamente que pueda al **significado de la palabra**, no a la imagen. No debe interrumpirse. Si sale de pantalla completa o pierde el foco, la aplicación lo registra como interrupción.

**Paso 6. Medida explícita.** Al final aparece el diferencial semántico de 15 pares: la persona responde con su primera impresión.

**Paso 7. Resultados.** En la pestaña **Resultados** descargue **Paquete completo .json**, **Ensayos .csv**, **Resumen .csv** e **Interrupciones .csv**. Guárdelos fuera de la carpeta del repositorio y haga una copia de seguridad cifrada. Después pulse **Borrar datos** (elimina las sesiones de la pestaña y de la copia local de IndexedDB) y **Limpiar puesto** (libera las fotografías cargadas en memoria y restablece el código de participante), y cierre la pestaña.

**Paso 8. Lectura del resultado.** El índice es TR(negativas) − TR(positivas) tras la pareja; más positivo indica una evaluación automática más positiva. Con un participante, interprételo como ilustración de la técnica y no como medida de su relación: no hay fiabilidad estimada para una persona (Parsons et al., 2019, proponen informar siempre la fiabilidad). Si la sesión no es elegible, no se calcula contraste y así debe informarse.

## Parte B. Protocolo general de una investigación de esta naturaleza

**B-1. Antes de reclutar.** Definir pregunta, alcance (estudio de caso o muestra) y análisis, **por escrito y con fecha**, antes de recoger datos (Nosek et al., 2018, sobre preinscripción; con muestra, hace falta estimar potencia con estímulos como factor aleatorio, Westfall et al., 2014). Obtener el **informe del comité de ética** o su dispensa por escrito. Aprobar con la persona delegada de protección de datos el tratamiento de imágenes de personas identificables y de datos sobre la relación. Redactar con el comité el **consentimiento informado y el documento de cesión del uso de la imagen**; son documentos aparte, no los genera la aplicación. Acordar finalidad, destinatarios, plazo de conservación, derecho de retirada y qué ocurre con las fotografías al terminar.

**B-2. Material.** Fotografías con el mismo encuadre, fondo, iluminación y expresión neutra en pareja y controles, controles del mismo sexo que la pareja, resolución suficiente y sin metadatos con ubicación. Palabras igualadas en frecuencia y longitud, con fuente citada. Comprobar `node --test tests/motor.test.js` y la comprobación de fotos en CI antes de cualquier cambio del código.

**B-3. Equipo y entorno.** Un solo equipo, pantalla y navegador fijos; sala silenciosa; luz constante; sin notificaciones. Medir la temporización en el propio equipo (Bridges et al., 2020, y Anwyl-Irvine et al., 2020, insisten en que la precisión depende de dispositivo y navegador). Para fines confirmatorios, validar con fotodiodo.

**B-4. Ficha de sesión.** Anotar fecha, hora, equipo, navegador, pantalla, versión de la aplicación (commit), semilla, ajustes cambiados, incidencias y quién estuvo presente. La aplicación guarda parte de esto en el paquete JSON, pero no sustituye la ficha.

**B-5. Ejecución.** Explicar antes de empezar que no hay respuestas correctas más allá de clasificar la palabra, que puede interrumpir cuando quiera y que no se le evaluará. Presenciar solo lo necesario; no comentar las imágenes ni el resultado esperado; no repetir ensayos para «mejorar» los datos.

**B-6. Después de la sesión.** Descargar y verificar los archivos; guardar el original sin modificar y trabajar sobre una copia; borrar los datos del navegador; destruir o custodiar las fotografías según lo acordado en el consentimiento; **no enviar fotografías ni datos por canales no cifrados**. Informar a la persona participante del resultado solo si se acordó antes y con las cautelas sobre fiabilidad.

**B-7. Análisis.** Aplicar el criterio de exclusión y de recorte escrito en B-1, sin modificarlo tras ver los datos (Ratcliff, 1993, y Berger y Kiefer, 2021, discuten las reglas de recorte; no hay umbral publicado para esta tarea, `[GAP-DATO]`). En un caso único, análisis intraparticipante descriptivo, con intervalo de confianza y sin inferencia a poblaciones. Con muestra, modelo mixto con participantes y estímulos como efectos aleatorios cruzados (Judd et al., 2012; Westfall et al., 2014).

**B-8. Comunicación.** Declarar que la tarea es una **adaptación no certificada** del procedimiento de McNulty et al. (2013), enumerar las desviaciones (traducción provisional de la escala, palabras, imágenes, temporización no validada con instrumental), informar la fiabilidad si se estimó, y evitar afirmaciones causales o predictivas sobre la relación. Mantener la atribución obligatoria del pie de la aplicación.

**B-9. Retirada y cierre.** Si la persona retira su consentimiento, eliminar sus datos e imágenes, incluidas las copias de seguridad. Archivar la documentación (aprobaciones, consentimientos, ficha de sesión, versión del código) y registrar en `docs/registro-de-decisiones.md` cualquier decisión nueva.

## Referencias citadas (verificadas por título, autores, año y revista en la base consultada; sin volumen, páginas ni DOI)

Anwyl-Irvine et al. (2020), *Behavior Research Methods*. Berger y Kiefer (2021), *Frontiers in Psychology*. Bridges et al. (2020), *PeerJ*. Cameron, Brown-Iannuzzi y Payne (2012), *Personality and Social Psychology Review*. Hedge, Powell y Sumner (2018), *Behavior Research Methods*. Judd, Westfall y Kenny (2012), *Journal of Personality and Social Psychology*. Nosek et al. (2018), *PNAS*. Parsons, Kruijt y Fox (2019), *Advances in Methods and Practices in Psychological Science*. Ratcliff (1993), *Psychological Bulletin*. Westfall, Kenny y Judd (2014), *Journal of Experimental Psychology: General*. Fichas completas en `docs/pendientes-y-recomendaciones.md`.
