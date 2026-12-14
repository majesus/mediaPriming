# Registro de decisiones, reglas de uso y pendientes

Documento vivo. Última actualización: 13/12/2026. Reúne en un solo lugar lo decidido por el investigador responsable (majesus), las reglas que la interfaz impone y lo que sigue abierto. Los detalles de cada incidencia de auditoría están en [`auditoria-2026-12-13.md`](auditoria-2026-12-13.md) y el registro bibliográfico en [`recomendaciones-y-referencias.md`](recomendaciones-y-referencias.md).

## 1. Decisiones del investigador responsable

| Decisión | Consecuencia en la aplicación |
|---|---|
| La categoría 3 (desconocidos) es una **categoría de control** y debe coincidir en sexo con la pareja. | El texto de ayuda de la categoría y el modal de subida lo indican; el sexo de las personas de la categoría 3 es el de la categoría 1, no el del participante. |
| La categoría 2 («uno mismo») es **opcional** y está inactiva por defecto. | El preset por defecto usa pareja (principal) y desconocidos; «uno mismo» se activa a voluntad. |
| Imágenes por defecto: lote A (Mujer A = pareja, Hombre A = uno mismo, Mujer B = desconocidos). | `imagenesPorDefecto` en `assets/js/motor.js`. |
| Las fotografías personales del investigador no se versionan ni se publican. | **Corrección 13/12/2026:** el repositorio es **público**, no privado como constaba, y las fotos estuvieron versionadas en `assets/primes/propias/` desde el PR 11. Se retiran de `main` (PR 26), `.gitignore` las excluye y `scripts/comprueba-sin-fotos.sh` hace fallar CI y despliegue si reaparecen. Se cargan localmente con el modal de subida (Manolo.zip, Cristina.zip). La purga del historial depende de la decisión del investigador. |
| Cada lote de cuatro imágenes corresponde a **una misma persona** en cuatro posturas (rostro frontal, perfil, cuerpo de pie, sentado). | El ciclador recorre personas y después posturas; el modal de subida detecta la postura por el nombre del archivo. |
| En las tres categorías hay que marcar «usar en la tarea». | Instrucción explícita y precisa en el modal de subida. |
| Las instrucciones de la interfaz deben ser precisas para que los experimentos se diseñen correctamente. | Guía por categoría (`ROL`, `guiaHtml` en `assets/js/subida.js`) y tarjeta «Categorías de control» en `index.html`. |
| Los valores por defecto se deciden con la práctica de la literatura y el protocolo *shared-protocols*; lo que no tenga referencia verificable se declara así. | Registro bibliográfico con referencias verificadas y candidatas sin verificar separadas. |
| Todo debe quedar documentado (13/12/2026). | Este documento, enlazado desde el README. |

## 2. Reglas de uso que impone la interfaz

1. **Categoría 1, pareja.** Fotografías de la pareja del participante (o de la persona que haga de pareja en un diseño simulado). Es la categoría principal del índice.
2. **Categoría 2, uno mismo.** Opcional. Fotografías del propio participante.
3. **Categoría 3, desconocidos.** Control: personas atractivas, desconocidas y del **mismo sexo que la pareja**. Si la pareja es un hombre y el participante una mujer, la categoría 3 son hombres.
4. **Carga de imágenes.** Una a una o mediante ZIP. El nombre del archivo determina persona y postura; el modal muestra la asignación detectada antes de aceptar. Un ensayo con imagen no decodificable bloquea la sesión (precarga estricta).
5. **Anticipaciones.** Se excluyen respuestas por debajo de 150 ms; el valor es un criterio de aplicación declarado, sin referencia verificada, y es configurable (`tiempoMinMs`).
6. **Elegibilidad.** Una sesión con 20 % o más de errores no entra en el z grupal; se exporta el motivo.
7. **Datos.** Los ensayos se descargan en CSV; el aviso de datos sin guardar solo se limpia al descargar ese CSV. No se persiste nada en servidor.

## 2b. Caso de uso del investigador (13/12/2026)

El participante es Manolo (hombre) y su pareja es Cristina (mujer). Por tanto: categoría 1 (pareja) = Cristina; categoría 2 (uno mismo, solo en el diseño de tres categorías) = Manolo; categoría 3 (desconocidos) = **mujeres** desconocidas, el sexo de la pareja (opción «Mujer B» por defecto). Las fotografías personales se entregan fuera del repositorio publicado como `Manolo.zip` y `Cristina.zip` (una carpeta por persona, cuatro posturas), para cargarlas con el modal de subida; no se publican en GitHub Pages. El modal incluye una guía «Qué estudio reproduce / Según quién sea usted» con las combinaciones de categorías y el sexo de los desconocidos.

## 3. Palabras del estímulo

Resuelto el 13/12/2026 con el CSV suplementario de Stadthagen-González et al. (2017) aportado por el investigador. Criterios, valores de las 16 palabras y limitaciones (entre ellas la frecuencia léxica, `[GAP-DATO]`) en [`palabras-normas.md`](palabras-normas.md). La lista es el valor por defecto y sigue siendo configurable. La referencia y el estado de la licencia (no verificada) se muestran también en la interfaz: pestaña 01 Estudio (desplegable del panel de fidelidad), pie de página (la pestaña 02 Tarea no la repite). Pendiente de confirmación del investigador: aceptar la lista o pedir otra con criterios distintos.

## 4. Pendientes que requieren decisión del investigador

- Licencia del CSV suplementario: consultar a la editorial o a los autores antes de redistribuirlo.
- Preset de referencia con tres categorías (48 ensayos por bloque) frente a dos.
- Medida explícita: sustituir «su matrimonio» por «su pareja» en muestras no casadas (recomendado; configurable).
- Modo participante frente a modo investigador y modo demostración.
- Persistencia local de datos (IndexedDB) y conciliación tras interrupciones.
- Hoja informativa y consentimiento aprobados por el comité de ética.
- Análisis preespecificado (modelo mixto con interceptos aleatorios de participante y estímulo) y tamaños de muestra.
- Calibración de tiempos con fotodiodo antes de un uso confirmatorio.
- Usabilidad y accesibilidad (MP-26 a MP-30).

## 5. Historial resumido de cambios fusionados

| PR | Contenido |
|---|---|
| 1–13 | Construcción de la web, estética mediaESS/INE, menú de configuración, imágenes por defecto, modal de subida, instrucciones por categoría y corrección de la tarjeta negra. |
| 14 | Auditoría, bloque 1: clasificación única de ensayos, mediana, IC t exacto, elegibilidad y contrastes. |
| 15 | Auditoría, bloque 2: precarga estricta, cancelación de fases, entradas, consentimiento y guardado. |
| 16 | Auditoría, bloque 3: importación robusta, posturas, CI y documentación de estado. |
| 17 | Recomendaciones verificadas, contrabalanceo por código, fotos propias fuera de Pages y textos sin citas no verificadas. |
| 18 | Verificación de las normas de Stadthagen-González et al. (2017). |
| 19 | Este registro de decisiones. |
| 20 | Lista de palabras por defecto seleccionada con las normas de valencia y activación. |
| 21 | Cita y estado de licencia de las normas visibles en la interfaz (panel «Fidelidad», sección «Fuente de las palabras por defecto y licencia»). |
| 22 | La cita se muestra además en el pie de todas las pestañas. Por decisión del investigador no se repite en 02 Tarea (ya consta en 01 Estudio). |
| 23 | Guía del modal de subida por estudio (McNulty et al., 2013 frente a tres categorías) y según quién sea el participante. |
| 24 | El modal explica cómo se reparten las imágenes entre bloques (orientación sin fotografías; las mismas imágenes en todos los bloques de medida; 16 ensayos por categoría y bloque). |
| 25 | Retirada de fotos personales del repositorio público y bloqueo en CI (PR 26). |
| 26 | Auditoría integral: motor, elegibilidad, entrada y configuración (PR 27) y trazabilidad de sesión (este bloque); estado por incidencia en `docs/auditoria-integral-2026-12-13.md`. |
| 27 | Purga del historial de `main` (fotos personales) con el repositorio público; endurecimiento del lector ZIP, paquete JSON y copia local en IndexedDB (PR 29); modo participante, configuración en borrador y campos numéricos (PR 30); progreso oculto por defecto, lista previa, pantalla completa y registro de redimensionado (PR 31). Pendientes exactos al final de `docs/auditoria-integral-2026-12-13.md`. |
| 28 | Tercera auditoría (MP3-01…42): elegibilidad estricta y cobertura por celda, seudonimización de personas con fotos propias, calibración estable, pulsaciones previas y tardías, borrador con fotografías, importación estricta y textos prudentes (PR 34 y 35). Estado por incidencia en `docs/auditoria-mp3-2026-12-13.md`. Criterios de 75 % de cobertura y 5 % de intervalos perdidos: provisionales, a ajustar con el piloto. |
| 29 | Aspectos pendientes con recomendaciones fundamentadas únicamente en literatura verificada: `docs/pendientes-y-recomendaciones.md`. Lo no respaldado queda marcado `[GAP-CITA]`, `[GAP-DATO]` o `[INFERENCIA]` y no se convierte en decisión sin validación del usuario. |
| 30 | Alcance: **estudio de caso** (decisión del usuario, 2026-12-13). Potencia, modelo mixto de grupo y preinscripción dejan de ser requisitos; análisis intraparticipante e ilustrativo. Pendiente: escala explícita validada (sin respuesta). Ver `docs/pendientes-y-recomendaciones.md`. |
| 31 | Escala explícita: el artículo de McNulty (2013) describe un diferencial semántico de 15 pares (ref. Osgood et al., 1957) pero publica solo dos pares y no los puntos; el resto está en el suplemento, aún sin obtener. Los 15 pares de la aplicación no se atribuyen al estudio. |
| 32 | Suplemento de McNulty et al. (2013) obtenido y leído: escala explícita de **7 puntos**, quince pares, rango 15–105, α = .89/.91 (verificado); los 15 pares siguen sin publicarse (solo dos). Confirmados también 3 bloques, 315/300 ms, 8+8 palabras, 4 orientaciones y exclusión por ≥ 20 % de errores. El control de la aplicación de 7 puntos pasa a estar respaldado (`libre: false`). Detalle en `docs/pendientes-y-recomendaciones.md`. |
| 33 | Los 15 pares reales del diferencial semántico (apéndice en línea aportado por el usuario) sustituyen a los provisionales; traducción literal provisional sin validar. Origen atribuido a Karney y Bradbury (1997) por un tercero: **sin verificar**. Polaridad no uniforme en el original. |
| 34 | Referencias candidatas del origen de la escala verificadas como existentes (Karney y Bradbury 1997; Funk y Rogge 2007); la atribución del SMD a Karney y Bradbury y la versión de 6 puntos siguen sin verificar (se requiere texto completo). |
| 35 | Origen de la escala explícita verificado con los textos completos: Karney y Bradbury (1997) usan 15 pares en 7 puntos (rango 15–105; «una versión» del SMD de Osgood et al.); Funk y Rogge (2007) les atribuyen su desarrollo y la administraron con 6 puntos (adaptación propia). Los 7 puntos de McNulty coinciden con el original. Sustituye la fila 34 en lo relativo a la atribución. |
| 36 | Traducción: «sólido» → «robusto» (par 8); par 11 sin cambio, pendiente de decisión; resto conservado. Polaridad original de los 15 pares conservada por defecto (opción editable). Traducción provisional sin validar. |
| 37 | Par 11 definitivo provisional: «placentero / desdichado». Cada respuesta explícita registra la condición de polaridad (original, aleatoria o fija). Pendiente: retrotraducción independiente y entrevistas cognitivas. |
| 38 | Nuevos documentos: `docs/tareas-pendientes.md` (seguimiento con códigos T, E, D, C, R) y `docs/protocolo-de-actuacion.md` (guía de uso en la aplicación y protocolo general). Se detectan 18 ramas remotas fusionadas y 18 referencias de PR con fotografías en el historial: la purga de `main` no las alcanzó. |
| 39 | Fase 01 de la aplicación: panel desplegable «Protocolos de procedimiento y de actuación» (9 etapas, con respaldo bibliográfico o marca GAP/INFERENCIA) sobre «Fuentes del procedimiento»; prueba E2E en escritorio y móvil. |
| 40 | Auditoría MP4 (66 incidencias): contrastada con main; aplicadas MP4-22, 27, 28, 35, 41 y parcialmente 29, 45, 53 (PR 47-48); estado por incidencia en `docs/auditoria-mp4-2026-12-13.md`. Dictamen NO-GO confirmatorio se mantiene (pendientes D/V/R). |
| 41 | Fase 01: nuevo apartado «Fuentes del cuestionario estructurado (medida explícita)» con McNulty et al. (2013, suplemento y apéndice), Karney y Bradbury (1997) y Funk y Rogge (2007); volumen, páginas y DOI no reproducidos por no verificados. |
| 42 | Resultados (2026-12-14): polos del cuestionario sin cortes (número «NN / 15» y polos encima de la escala); panel «Estímulos de la sesión» con las fotografías prime, la fila de asteriscos y las palabras diana, rotulados con el mismo nombre y color que las filas de los gráficos; etiquetas de los gráficos sin truncar; pies de gráficos alineados. Medida explícita: perfil por ítem recodificado y estadísticos descriptivos entre ítems (media, mediana, DT, RIC, MAD), declarados como descriptivos y no como fiabilidad; α de Cronbach y análisis factorial no se calculan porque requieren una muestra de participantes. Correspondencia automático-explícito: dispersión entre sesiones elegibles con la misma huella de protocolo; r de Pearson y ρ de Spearman solo con 3 o más sesiones, descriptivos y sin contraste. Importación del «Paquete completo .json» en Resultados (las URL de imagen nunca se toman del archivo; las fotografías propias no viajan en el paquete); los CSV no permiten reconstruir el panel. |
| 43 | Cuestionario explícito (2026-12-14): se mantiene la polaridad original de McNulty et al. (2013) (el polo positivo alterna de lado; 8 ítems a la izquierda y 7 a la derecha) por fidelidad al estudio. Decisión del usuario tras comprobar con su paquete .json que la recodificación (8 − valor en los ítems con el positivo a la izquierda) era correcta y que su media baja (2,40) procedía de clics en el lado del polo negativo, probablemente por la alternancia de lados y por los polos cortados de la versión anterior. Mitigación sin alterar el instrumento: aviso previo de que los adjetivos cambian de lado y de que 1 = izquierda, y marca de borde en ambos polos. |

## 6. Pruebas y despliegue

`node --test tests/motor.test.js` (unitarias), `node tests/e2e.mjs` (Chrome, escritorio y móvil) y el flujo `.github/workflows/ci.yml` en cada PR. Despliegue en https://majesus.github.io/mediaPriming (repositorio **público**); el despliegue solo se ejecuta si pasan la comprobación de fotos, las pruebas unitarias y la E2E.
