# Tercera auditoría (revalidación, MP3-01 a MP3-42): estado por incidencia

Documento de partida: «MediaPriming — Auditoría de revalidación científica, metodológica, técnica y UI/UX» (13 de diciembre de 2026, versión examinada b5a70f5). Dictamen del informe: NO-GO para recogida confirmatoria; GO condicionado para demostración y piloto técnico. Este documento contrasta cada incidencia con `main` tras el PR 34 y no sustituye las decisiones del investigador ni las puertas de aceptación A–E del informe.

Estados: **Aplicada** (código y prueba), **Parcial** (se aplicó una parte; lo restante se indica), **Pendiente (D)** decisión científica o ética del investigador o del comité, **Pendiente (R)** requiere instrumental, datos reales o personas, **Pendiente (código)** trabajo de programación aún no hecho, **Descartada** con motivo.

| Incidencia | Estado | Qué se hizo o qué falta |
|---|---|---|
| MP3-01 Demo frente a investigación | Parcial | Cada sesión exporta `dataset_tipo` (`demo_o_prueba` o `investigacion_propias`) en CSV y JSON, de modo que una sesión con estímulos sintéticos no se confunde con una de pareja real. No existe aún un «modo investigación» que bloquee el inicio ni marca de agua persistente: depende de la decisión de diseño (D). |
| MP3-02 Identidad y controles | Pendiente (D) | Criterio de selección de controles, manifiesto revisado y piloto de familiaridad. La ayuda ya no presupone orientación sexual (decisión previa: control del mismo sexo que la pareja, configurable). |
| MP3-03 Equilibrio por identidad, postura y palabra | Pendiente (código y D) | Hoy se equilibra categoría × valencia por ciclos; falta tabla de asignación cruzada con compensación entre bloques. Se evalúa tras fijar el diseño. |
| MP3-04 Contrabalanceo de mano | Pendiente (D) | Requiere códigos preasignados y estratificación por aula. |
| MP3-05 Palabras | Pendiente (D) | Frecuencia léxica (SUBTLEX-ESP) y piloto; el CSV de normas no se redistribuye. |
| MP3-06 Estimando primario | Pendiente (D) | El contraste pareja − control ya se exporta junto al índice bruto; falta declarar cuál es el primario. |
| MP3-07 Cobertura por celda | Aplicada | Elegibilidad exige al menos 8 ensayos válidos y el 75 % de los previstos en las dos celdas del índice principal; el contraste con una categoría de control es NA si su celda no cumple; se exportan los ensayos previstos por celda; `valida` advierte si el protocolo nunca podría alcanzar el mínimo (aviso y no bloqueo, para no invalidar la demostración breve). El 75 % es un criterio provisional de ingeniería. |
| MP3-08 Recorte y «solo aciertos» | Parcial | Los textos de resultados se adaptan a `soloAciertos`. La regla primaria y la política de errores quedan por fijar (D); no se bloquea `soloAciertos=false` porque es una opción documentada del laboratorio. |
| MP3-09 Intervalos de Welch | Parcial | Un IC no calculable ya no se dibuja ni se describe como intervalo puntual (se eliminó el `||0` del texto alternativo) y se rotula «aproximado». Sin modo investigación no se retira la lectura individual (D). |
| MP3-10 y MP3-11 Fiabilidad, modelo y potencia | Pendiente (D, R) | Piloto, simulación de potencia, preinscripción y análisis en R independiente. |
| MP3-12 Diferencial semántico | Pendiente (D) | Verificar la escala original; validar rango y completitud de ítems importados queda como tarea de código. |
| MP3-13 Calibración | Parcial | Estado `sin medir / estable / inestable`; 90 intervalos con mediana, p95, máximo y porcentaje de intervalos > 1,5 × mediana (máx. 5 %); calibración serializada; la lista previa ya no declara el refresco como medido antes de medirlo. Pendiente (R): validación con fotodiodo y VRR. |
| MP3-14 Marca de frame y onset físico | Pendiente (R) | La columna `prime_ms_real` es una estimación por software; sin fotodiodo no se afirma precisión. Pendiente renombrar con migración. |
| MP3-15 Elegibilidad temporal | Parcial | Refresco no medido o inestable y ensayos de medida sin tiempos de presentación vuelven inelegible la sesión; el resumen exporta el recuento. Pendiente: auditar SOA, máscara, ISI y condición por condición, y unificar la tolerancia de la interfaz (±1 fotograma) con la del motor (±1,5). |
| MP3-16 Anticipaciones y pulsaciones tardías | Parcial | Se registran las pulsaciones válidas previas a la diana (`pulsaciones_previas`) y la latencia de una respuesta tardía (`respuesta_tardia_ms`). Pendiente: escucha por fase con keyup y modificadores. |
| MP3-17 Interrupciones | Parcial | Se añade `fullscreenchange` y cada interrupción se guarda al instante. Pendiente: máquina de estados completa y la fase de retroalimentación. |
| MP3-18 Modalidad congelada | Pendiente (D) | Elegir teclado o táctil por protocolo; hoy la mezcla vuelve inelegible la sesión. |
| MP3-19 DOM durante ventanas sensibles | Parcial | El observador de selectores no actúa durante la tarea; la escritura local se encola. Pendiente (R): medición de tareas largas. |
| MP3-20 Guardado y borrado | Parcial | Cola serie de escrituras; el borrado exige que la copia local se vacíe con éxito y, si falla, conserva las sesiones. Pendiente (R): receptor autenticado con confirmación. |
| MP3-21 Recuperación | Parcial | La modalidad se reconstruye desde los ensayos al recuperar. |
| MP3-22 Hash de estímulos | Pendiente (código) | Manifiesto con SHA-256 de cada imagen normalizada y plan de ensayos. |
| MP3-23 Códigos de participante | Pendiente (D, R) | Códigos preasignados y conciliación. |
| MP3-24 Exportaciones | Parcial | Las personas de categorías con fotos propias se seudonimizan (`persona_N`) y no se exportan nombres de archivo; nuevas columnas `dataset_tipo`, `sesion_elegible`. Pendiente: diccionario de variables y esquema versionado. |
| MP3-25 Modo participante | Parcial | Se exige WebCrypto (HTTPS o localhost); sigue siendo una ocultación visual, no aislamiento (D, R). |
| MP3-26 Consentimiento y ética | Parcial | El momento registrado es el de marcar la casilla. Pendiente (D): hoja informativa, comité y política de datos. |
| MP3-27 Borrador y fotos | Aplicada, pendiente de validación | El borrador conserva las fotografías: cerrar sin aplicar restaura las anteriores y las URL se revocan solo al aplicar. Falta prueba E2E específica con fotos. |
| MP3-28 Importación | Parcial | Se rechaza todo archivo sin `app = mediaPriming`, categorías y tiempos, y se informa de los valores ajustados al rango. Pendiente: versión de esquema y migraciones. |
| MP3-29 Imágenes y ZIP | Pendiente (código) | Límite de píxeles totales, concurrencia, normalización EXIF y rasterizado de SVG. |
| MP3-30 Instrucciones neutrales | Pendiente (D) | Redacción de las instrucciones y ruta del participante aprobadas por el investigador. |
| MP3-31 Práctica | Pendiente (D) | Práctica con material independiente y criterio de comprensión. |
| MP3-32 Tamaño físico | Pendiente (R) | Caja de estímulo de tamaño fijo y calibración en aula. |
| MP3-33 Flujo del investigador | Parcial | La lista previa refleja el estado real; el flujo por pasos queda pendiente (D). |
| MP3-34 Foco y accesibilidad | Parcial | El fondo es inerte durante la tarea. Pendiente (R): auditoría con lector de pantalla. |
| MP3-35 Selectores | Pendiente (código, R) | Patrón ARIA completo o `select` nativo y prueba con lector de pantalla. |
| MP3-36 Resultados | Parcial | Textos científicamente excesivos corregidos (valencia automática, línea base, explicación causal, sesión no elegible con índice finito). Pendiente: reordenar la página. |
| MP3-37 Gráficos | Parcial | El eje se adapta hasta 10 000 ms y las omisiones se dibujan. Pendiente: tabla accesible y unificación de etiquetas y tolerancias. |
| MP3-38 Duración | Pendiente (R) | Rango de duración total a partir de un piloto. |
| MP3-39 Estados terminales | Parcial | Mensaje neutral distinto para sesión completa e incompleta. Pendiente: bloqueo del puesto hasta conciliar. |
| MP3-40 Release inmutable | Parcial | `playwright-core` fijado en el CI. Pendiente (usuario): protección de la rama `main`, etiquetas de campo y copia estática aprobada. |
| MP3-41 Pruebas independientes | Parcial | Fixtures de signo, recorte, cobertura, explícita y seudonimización en las pruebas unitarias. Pendiente: verificador independiente en R o Python sobre el JSON. |
| MP3-42 Seguridad y recursos | Pendiente (código) | Fuzzing de ZIP e importación y comprobación de ausencia de red. |

## Qué no se aplicó y por qué

No se creó un «modo investigación» que bloquee el inicio, porque depende de decidir el diseño (A, B o C del informe) y alteraría la utilidad docente de la aplicación. Tampoco se cambió el procedimiento por defecto ni la estética. Los umbrales de cobertura (75 %) y de estabilidad de la calibración (5 %) son criterios provisionales de ingeniería, no normas publicadas, y deben ajustarse con el piloto físico.
