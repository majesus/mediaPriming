# Aspectos pendientes y recomendaciones fundamentadas

Documento vivo. Reúne los asuntos que siguen abiertos en mediaPriming y, para cada decisión científica, una **recomendación sustentada únicamente en literatura publicada y verificada**. Principio rector fijado por el usuario: no se adoptan decisiones que carezcan de respaldo académico. Cuando no hay respaldo verificado, el texto lo indica con `[GAP-CITA]` (falta referencia verificada), `[GAP-DATO]` (falta dato empírico propio) o `[INFERENCIA]` (razonamiento del desarrollador, no hallazgo publicado). Ninguna de esas tres categorías debe convertirse en decisión sin que el usuario la valide.

Estado: 2026-12-13. Fecha de la verificación bibliográfica: misma fecha, mediante búsqueda en Consensus (título, autores, año y revista tal como los devuelve la base). No se pudo contrastar con Scite (requiere plan de pago) ni con Crossref (bloqueado por el proxy), de modo que **volumen, páginas y DOI no se citan** y deben completarse antes de cualquier publicación.

## Alcance decidido por el usuario (2026-12-13): estudio de caso

El uso previsto es un **estudio de caso** (un participante, una pareja), ilustrativo o docente, y no una investigación con muestra. Consecuencias, aplicadas en este documento: la **potencia estadística, el modelo mixto de grupo y la preinscripción dejan de ser requisitos** (secciones 1, 2 y 9 reformuladas); el análisis es **intraparticipante** (ensayos y palabras como unidades, sin inferencia a la población de parejas); los resultados no se generalizan ni se presentan como confirmatorios; y siguen vigentes la advertencia de fiabilidad limitada (secciones 0 y 8), el recorte declarado de antemano, la verificación de la temporización y la ética (sección 10). `[INFERENCIA]` La cita de Hedge et al. (2018) y de Parsons et al. (2019) sobre fiabilidad individual cobra aquí **más** peso, porque el índice de una sola persona es justo el uso que esa literatura desaconseja interpretar sin estimar la fiabilidad propia.

## 0. Hallazgo previo que condiciona todo lo demás

La literatura sobre medidas de priming secuencial advierte de una validez predictiva modesta y de una fiabilidad individual limitada. La metaanálisis de Cameron, Brown-Iannuzzi y Payne (2012, *Personality and Social Psychology Review*; 167 estudios) obtuvo asociaciones medias de r = .28 con la conducta y r = .20 con las actitudes explícitas. Bar-Anan y Nosek (*Behavior Research Methods*, publicación en línea de 2013; N = 23 413) situaron el priming evaluativo en el último lugar de siete medidas indirectas en calidad psicométrica. Hedge, Powell y Sumner (*Behavior Research Methods*, 2018) documentan la «paradoja de la fiabilidad»: tareas de tiempo de reacción que producen efectos robustos en el grupo pueden ofrecer fiabilidad test-retest baja para diferencias individuales. Parsons, Kruijt y Fox (2019, *Advances in Methods and Practices in Psychological Science*) proponen informar siempre la fiabilidad (división en mitades con remuestreo, ICC) de cada medida cognitivo-conductual.

**Consecuencia para el diseño.** mediaPriming debe declararse adaptación no certificada del procedimiento de McNulty, Olson, Meltzer y Shaffer (2013), y el índice individual (TR negativas − TR positivas tras la pareja) no debe usarse para diagnóstico ni decisión sobre una persona o pareja concreta. Esto ya figura en el modal «Alcance y límites». Cualquier uso con muestra debe estimar la fiabilidad propia (véase 8).

## 1. Diseño de estímulos (pareja, uno mismo, desconocidos)

**Estado.** Preset por defecto: lote A de imágenes generadas (Mujer A pareja, Hombre A yo, Mujer B desconocidos). La categoría 3 es control y coincide en sexo con la pareja; «uno mismo» es opcional.

**Recomendación.** Mantener el procedimiento original (prime de pareja frente a rostros de otras personas atractivas del sexo opuesto al participante), porque es la operacionalización publicada por McNulty et al. (2013) y por el mismo laboratorio en McNulty, Baker y Olson (2014) y Hicks et al. (2016). Los parámetros concretos (300 ms, 3 bloques × 48 ensayos) proceden de esas fuentes, ya citadas en `docs/recomendaciones-y-referencias.md`. Para estudios con muestra, el estímulo debe tratarse como **factor aleatorio**: Judd, Westfall y Kenny (2012, *Journal of Personality and Social Psychology*) y Westfall, Kenny y Judd (2014, *Journal of Experimental Psychology: General*) muestran que analizar solo participantes, con estímulos fijos, sesga la inferencia, y que la potencia en diseños cruzados no tiende a 1 al aumentar participantes, sino a un máximo determinado por la muestra de estímulos. Aplicado a este diseño, un único rostro por categoría equivale a una muestra de estímulos de tamaño uno: `[INFERENCIA]` que **la generalización a «parejas» exige varias parejas (estímulos distintos) por categoría**, y que el uso de fotos reales de una sola pareja (Manolo/Cristina) es un estudio de caso, no confirmatorio.

**Decisión resuelta (estudio de caso).** El estado actual es suficiente: una pareja y desconocidos de control. El informe debe titularse y redactarse como estudio de caso, sin extrapolar a «parejas». Si en el futuro se pasara a muestra, habría que fijar cuántas parejas y desconocidos por participante y simular la potencia con Judd et al. (2016, *Annual Review of Psychology*, según la base consultada) y Kumle et al. (2021, *Behavior Research Methods*).

## 2. Estimando primario y modelo estadístico

**Estado.** El índice por sesión es el contraste TR(negativas) − TR(positivas) tras la pareja, con contraste frente a control opcional.

**Recomendación para estudio de caso.** Análisis **intraparticipante**: contraste de TR entre valencias por ensayo, con intervalo de confianza por remuestreo y sin pruebas de población; informar fiabilidad interna (sección 8) y no interpretar el índice como rasgo de la persona. `[GAP-CITA]` no se ha verificado una referencia específica de análisis de N = 1 en priming; el procedimiento es `[INFERENCIA]`. **Si se pasara a muestra**: modelo lineal mixto con participantes y palabras (y, si procede, imágenes) como efectos aleatorios cruzados**, conforme a Judd et al. (2012) y Westfall et al. (2014). Kumle et al. (2021) ofrecen un tutorial de potencia por simulación en R, utilizable también para decidir cuántas palabras y estímulos se necesitan. `[GAP-CITA]`: no se ha verificado todavía una referencia sobre la estructura aleatoria máxima justificable (Barr et al. 2013 y Matuschek et al. 2017 son candidatas, **sin verificar**), ni sobre la equivalencia del índice bruto frente al contraste con control en priming evaluativo. Hasta resolverlo, el informe debe presentar **ambos** y no privilegiar uno.

## 3. Recorte de tiempos de reacción y de errores

**Estado.** Exclusión de sesión con errores ≥ 20 % (de las fuentes del laboratorio); sin recorte de TR confirmatorio.

**Recomendación.** Declarar la regla de recorte **antes** de ver datos. Ratcliff (1993, *Psychological Bulletin*) discute el tratamiento de valores atípicos en TR, y la simulación de Berger y Kiefer (2021, *Frontiers in Psychology*) indica que los métodos de exclusión basados en desviaciones típicas producen sesgos pequeños y que no excluir nada produce el mayor sesgo. De ello se deriva `[INFERENCIA]` que conviene preinscribir un criterio de exclusión (por ejemplo, umbral absoluto más criterio relativo), pero **el umbral numérico concreto no está respaldado** por una fuente verificada para esta tarea: `[GAP-CITA]` para el umbral; `[GAP-DATO]` hasta tener datos de piloto. No fijar el recorte como valor por defecto confirmatorio sin ese paso.

## 4. Contrabalanceo y orden

**Estado.** Orden aleatorizado por semilla; contrabalanceo de mano y de lista de palabras no implementado.

**Recomendación.** Contrabalancear la asignación de teclas a valencia entre participantes es práctica estándar para evitar confundir el efecto con la mano dominante. `[GAP-CITA]`: no hay referencia verificada en esta sesión que respalde la práctica para esta tarea; se registra como `[INFERENCIA]` de buena práctica experimental y queda pendiente de cita. Implementable en código una vez el usuario confirme.

## 5. Palabras: frecuencia léxica y licencia

**Estado.** Las 8 + 8 palabras proceden de las normas de Stadthagen-González et al. (2017) (`docs/palabras-normas.md`); la licencia del CSV no está verificada y no se redistribuye.

**Recomendación.** Verificar que los dos conjuntos (positivas, negativas) estén **igualados en frecuencia y longitud** con una fuente de frecuencia en español revisada por pares: la base de subtítulos SUBTLEX-ESP (Cuetos et al., 2011, *Psicológica*; 41 millones de palabras, validada con dos megaestudios de decisión léxica y denominación) y el repositorio EsPal (Duchon et al., 2013, *Behavior Research Methods*), que ofrece frecuencia, vecindad ortográfica y valoraciones subjetivas en español. Acción técnica: añadir en `docs/palabras-normas.md` las frecuencias de las 16 palabras con esas fuentes y comprobar que no difieren entre valencias. `[GAP-DATO]`: la comprobación aún no se ha ejecutado.

## 6. Medida explícita y modalidad

**Estado.** No hay medida explícita validada; teclado de escritorio como modalidad principal.

**Recomendación.** Cameron et al. (2012) y Bar-Anan y Nosek (2013) hacen de la comparación implícito-explícito un resultado central de la literatura; por ello, cualquier estudio sustantivo debería incluir una **medida explícita de satisfacción o actitud hacia la relación** con propiedades psicométricas documentadas en español. **Verificado en el PDF del artículo (subido por el usuario, 2026-12-13).** McNulty et al. (2013, *Science* 342:1119–1120) describen la medida explícita como «un diferencial semántico de uso frecuente» de **15 pares de adjetivos opuestos**, con dos ejemplos («bueno»/«malo» y «satisfecho»/«insatisfecho») y referencia al libro de Osgood, Suci y Tannenbaum (1957, *The Measurement of Meaning*, Univ. of Illinois Press), que el artículo cita como ref. 15. El texto principal **no publica los 15 pares ni indica el número de puntos de respuesta**; remite a los materiales suplementarios (Materials and Methods, tablas S1 y S2), **que no estaban en el PDF**. Por tanto, los 15 pares de la aplicación son valores editables por defecto, no los del estudio. `[GAP-CITA]` Osgood et al. (1957) se menciona por el artículo, pero el libro no se ha consultado. **Suplemento obtenido y leído (subido por el usuario, 2026-12-13).** Confirma: escalas de **7 puntos** entre los quince pares, puntuación total de 15 a 105 (mayor = actitud más positiva) y consistencia interna α = .89 (maridos) y .91 (esposas). **No enumera los 15 pares**: repite solo «Good/Bad» y «Satisfied/Dissatisfied». Los pares siguen sin conocerse y los de la aplicación no se atribuyen al estudio; vías posibles: escribir a la persona autora de correspondencia (los datos están disponibles «upon request» según el artículo) o consultar el libro de Osgood et al. (1957) `[GAP-CITA]`. **Los 15 pares, localizados (2026-12-13).** El usuario aportó un apéndice en línea con el instrumento completo, titulado «Semantic Differential Measure of Marital Satisfaction» (según la dirección facilitada, procede del material de un artículo de *Personality and Social Psychology Bulletin* de 2016; autoría y título del artículo **no verificados**). Contiene, con siete casillas entre polos, los pares: interesting–boring, bad–good, unpleasant–pleasant, full–empty, weak–strong, satisfied–dissatisfied, lonely–friendly, sturdy–fragile, rewarding–disappointing, discouraging–hopeful, enjoyable–miserable, tense–relaxed, stable–unstable, happy–sad y stressful–peaceful. La polaridad **no es uniforme** (el polo positivo cae a veces a la izquierda y a veces a la derecha), por lo que la puntuación requiere invertir ítems; la aplicación ya aleatoriza y registra la polaridad. La instrucción original pide basarse en «first impressions and immediate feelings». El mismo apéndice incluye otras escalas (Quality Marriage Index; estándares de Fletcher; gravedad de problemas) no implementadas.

**Origen de la escala (afirmación no verificada).** Una persona del entorno del usuario atribuye los 15 pares al SMD de Karney y Bradbury (1997), con formato de Osgood et al. (1957), y menciona que Funk y Rogge describen una versión de 6 puntos. **Esa atribución no figura en el artículo ni en el suplemento de 2013, y no la he podido comprobar**: `[GAP-CITA]` Karney y Bradbury (1997) y Funk y Rogge. **Origen de la escala: verificado con los textos completos (aportados por el usuario, 2026-12-13).** (1) Karney y Bradbury (1997, *JPSP*, 72(5), 1075–1092; datos del mensaje del usuario) describen «una versión del Diferencial Semántico (Osgood, Suci y Tannenbaum, 1957)», método para cuantificar evaluaciones de un concepto en **escalas de 7 puntos** entre dos adjetivos opuestos; en su estudio, la persona evalúa su matrimonio con **15 pares** (ejemplos: «Bad–Good», «Dissatisfied–Satisfied», «Unpleasant–Pleasant»), con **puntuaciones de 15 a 105** y α medio de .97 en maridos y esposas. En el texto leído **no enumeran los 15 pares**. (2) Funk y Rogge (2007, *Journal of Family Psychology*) escriben que Karney y Bradbury (1997) **desarrollaron** el SMD de 15 ítems «como enfoque novedoso» para medir la satisfacción, y que «solo ha aparecido en cuatro estudios publicados»; en su encuesta en línea lo administraron en escalas de **6 puntos** (rango 0–75), es decir, una adaptación propia, distinta de la original de 7 puntos. Además, el SMD de 15 ítems fue la escala con mayor información psicométrica entre las comparadas. Conclusión documentable: la escala de McNulty et al. (2013) es el SMD de 15 pares de Karney y Bradbury (1997), de formato osgoodiano, con 7 puntos como en la versión original; la afirmación de que Karney y Bradbury la **desarrollaron** descansa en Funk y Rogge, mientras que Karney y Bradbury la presentan como «una versión» del SMD de Osgood et al. La referencia del libro de Osgood et al. (1957) sigue sin consultarse. Los 15 pares exactos solo constan en el apéndice en línea aportado antes.

**Revisión de la traducción (2026-12-13).** Una revisión aportada por el usuario (autoría externa, no verificada) respalda la traducción «en conjunto» y propone: mantener «amistoso / solitario» (par 7) y «apacible / estresante» (par 15); sustituir «sólido» por **«robusto»** (par 8, para distinguirlo de «fuerte» del par 5); y revisar específicamente el par 11 (enjoyable / miserable), donde «placentero» solapa con «agradable» y «miserable» puede leerse como «tacaño» o «despreciable». Se **aplica «robusto / frágil»**; el par 11 **queda como «placentero / desdichado»** a la espera de decisión, y toda la traducción sigue siendo provisional hasta una retrotraducción independiente `[GAP-CITA]`. Ninguna versión española del SMD de 15 pares se ha localizado.

**Polaridad.** El cuestionario original **alterna el lado del polo positivo** (verificado en el apéndice: positivo a la izquierda en los pares 1, 4, 6, 8, 9, 11, 13 y 14). Que esa alternancia se diseñara para evitar sesgo de aquiescencia es plausible pero **no figura en los textos leídos** `[INFERENCIA]`. La aplicación incorpora ahora la opción **«Conservar el lado original de cada adjetivo»** (activa por defecto con exactamente 15 pares); si se desactiva, rige la aleatorización por participante.

**Decisión sobre el par 11 y metadatos (2026-12-13).** Se mantiene **«placentero / desdichado»** (la revisión externa aconseja evitar «miserable» por sus connotaciones de «tacaño» o «despreciable»). Cada respuesta explícita registra ahora la **condición de polaridad** (`original`, `aleatoria` o `fija`) en el objeto `explicita` del paquete JSON, además del indicador `invertido` por ítem, para poder analizarla o excluirla. Siguen pendientes la retrotraducción independiente y unas pocas entrevistas cognitivas con hablantes nativos `[GAP-CITA]`.

**Cambio aplicado.** Los 15 pares por defecto de la aplicación eran provisionales y **no coincidían** con los reales; se sustituyen por los del apéndice, en **traducción literal provisional** (sin validación en español, `[GAP-CITA]`). Opciones aceptables: aplicar la escala en inglés si los participantes lo permiten, o validar la traducción.

Nótese que la Tabla 1 del suplemento informa la media por ítem (≈ 6,5 en ambos sexos, escala 1–7), de modo que la puntuación de la aplicación debe comunicarse como media por ítem o como suma, indicándolo.

**Otros datos del suplemento que confirman o precisan la tarea.** Tres bloques; el primero de orientación con prime de asteriscos de 315 ms; bloques 2 y 3 con prime fotográfico de 300 ms; ocho palabras positivas y ocho negativas (ejemplos «delightful» y «disgusting»); tres tipos de fotografía (pareja, uno mismo, desconocido atractivo) en cuatro orientaciones; cada fotografía precede a cada palabra en orden aleatorio; exclusión si hay errores en ≥ 20 % de los ensayos (10 de 264 personas); índice = TR(negativas) − TR(positivas) tras cada tipo de prime; las medias del índice hacia la pareja fueron ≈ 48 ms (DT ≈ 78–92) en ambos sexos, lo que ilustra el tamaño del efecto esperable y su gran variabilidad individual. Se midieron además satisfacción conyugal (Quality Marriage Index, Norton 1983, 6 ítems, 6–45), gravedad de problemas (Inventory of Marital Problems, 19 ítems, 1–11) y covariables (autoestima, neuroticismo, apego, barreras, atractivo de la pareja puntuado por cinco codificadores); son opcionales y no están implementadas. La modalidad táctil no se recomienda para confirmatorio porque no hay validación de latencias comparable: la evidencia sobre precisión temporal de navegadores y dispositivos (Anwyl-Irvine et al., *Behavior Research Methods*, 2020 según la base; Bridges et al., 2020, *PeerJ*) refuerza que **la temporización debe medirse en el propio equipo**, lo que mediaPriming ya hace con la calibración del refresco.

## 7. Temporización e instrumental

**Estado.** Calibración de 90 intervalos con criterio de estabilidad ≤ 5 % de intervalos > 1,5 × mediana, y cobertura ≥ 75 % por celda (ambos **provisionales**).

**Recomendación.** Mantener ambos criterios como provisionales y validarlos con **piloto de temporización con fotodiodo** (instrumental, a cargo de personas). Bridges et al. (2020) subrayan que la propia medición de la temporización por parte del investigador es necesaria. `[GAP-DATO]`: ninguna de las dos cifras tiene respaldo publicado; son decisiones de ingeniería y así se declaran.

## 8. Fiabilidad y validez del índice

**Recomendación.** Informar la fiabilidad de división en mitades con remuestreo y el ICC de cada contraste, siguiendo a Parsons et al. (2019), y no interpretar diferencias individuales si la fiabilidad es baja (Hedge et al., 2018). Acción técnica propuesta: añadir al paquete de resultados el cálculo de división en mitades por sesión (con una sola sesión por persona solo es posible fiabilidad interna; el test-retest requiere dos sesiones). `[GAP-DATO]`.

## 9. Preinscripción y flujo del investigador

**Para estudio de caso no es requisito.** Se recomienda, no obstante, dejar por escrito antes de la sesión el criterio de exclusión y el análisis (basta este documento con fecha en el repositorio). **Si se pasara a muestra**: preinscribir hipótesis, criterios de exclusión, estimando y análisis antes de recoger datos confirmatorios (Nosek et al., 2018, *PNAS*; Hardwicke et al., 2023, *Nature Human Behaviour*); si se busca publicación, el formato de Informe Registrado (Chambers et al., 2021, *Nature Human Behaviour*) traslada la revisión al diseño. Acción pendiente del usuario: elegir plataforma de registro y redactar el plan con los puntos 1–5 y 8 resueltos.

## 10. Ética, protección de datos y consentimiento

**Estado.** Consentimiento con marca temporal, seudonimización, copia local sin servidor.

**Recomendación.** Obtener informe favorable de un comité de ética y revisar el cumplimiento del RGPD (datos de imagen de personas identificables y datos sobre la relación de pareja) antes de recoger datos reales. `[GAP-CITA]`: no se cita aquí normativa; la validación corresponde al delegado de protección de datos de la institución. Para las fotografías reales de Cristina: confirmación escrita de consentimiento (acción del usuario).

## 11. Código aún no escrito (sin dependencia de literatura)

Hash SHA-256 de imágenes y manifiesto; eliminación de metadatos EXIF y rechazo de SVG; pruebas de fuzzing del ZIP; máquina de estados explícita de la tarea; diccionario de variables exportado; verificador independiente en R o Python; selectores accesibles; códigos de participante preasignados. Detalle en `docs/auditoria-integral-2026-12-13.md` y `docs/auditoria-mp3-2026-12-13.md`.

## 12. Acciones del usuario en GitHub

Proteger la rama `main`; solicitar al soporte de GitHub la purga de `refs/pull/*` antiguas que aún resuelven SHA con fotografías; confirmar con Cristina el uso de su imagen.

## 13. Referencias verificadas (título, autores, año y revista según Consensus)

Anwyl-Irvine, Dalmaijer, Hodges y Evershed (2020 según la base; autores tal como figuran en la verificación previa). *Realistic precision and accuracy of online experiment platforms, web browsers, and devices*. Behavior Research Methods.

Bar-Anan y Nosek (publicación en línea 2013). *A comparative investigation of seven indirect attitude measures*. Behavior Research Methods.

Berger y Kiefer (2021). *Comparison of different response time outlier exclusion methods: A simulation study*. Frontiers in Psychology.

Bridges, Pitiot, MacAskill y Peirce (2020). *The timing mega-study: Comparing a range of experiment generators, both lab-based and online*. PeerJ.

Cameron, Brown-Iannuzzi y Payne (2012). *Sequential priming measures of implicit social cognition: A meta-analysis of associations with behavior and explicit attitudes*. Personality and Social Psychology Review.

Cuetos et al. (2011). *SUBTLEX-ESP: Spanish word frequencies based on film subtitles*. Psicológica.

Duchon et al. (2013). *EsPal: One-stop shopping for Spanish word properties*. Behavior Research Methods.

Hardwicke et al. (2023). *Reducing bias, increasing transparency and calibrating confidence with preregistration*. Nature Human Behaviour.

Hedge, Powell y Sumner (2018). *The reliability paradox: Why robust cognitive tasks do not produce reliable individual differences*. Behavior Research Methods.

Judd, Westfall y Kenny (2012). *Treating stimuli as a random factor in social psychology…* (título completo por verificar). Journal of Personality and Social Psychology.

Judd, Westfall y Kenny (2016 según la base). *Experiments with more than one random factor: Designs, analytic models, and statistical power*. Annual Review of Psychology.

Kumle et al. (2021). *Estimating power in (generalized) linear mixed models: An open introduction and tutorial in R*. Behavior Research Methods.

Nosek et al. (2018). *The preregistration revolution*. Proceedings of the National Academy of Sciences.

Parsons, Kruijt y Fox (2019). *Psychological science needs a standard practice of reporting the reliability of cognitive-behavioral measurements*. Advances in Methods and Practices in Psychological Science.

Ratcliff (1993). *Methods for dealing with reaction time outliers*. Psychological Bulletin.

Westfall, Kenny y Judd (2014). *Statistical power and optimal design in experiments in which samples of participants respond to samples of stimuli*. Journal of Experimental Psychology: General.

Chambers et al. (2021). *The past, present and future of Registered Reports*. Nature Human Behaviour.

Nota de método: autores secundarios, coautores y años exactos de algunas entradas se transcriben de lo devuelto por la base y deben comprobarse contra el original antes de publicar. Referencias mencionadas como candidatas pero **no verificadas** (Barr et al., 2013; Matuschek et al., 2017) no deben citarse todavía.
