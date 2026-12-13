# Estado de la auditoría integral pre-campo (13/12/2026, commit b4d30e1)

Respuesta a cada incidencia MP2-01 a MP2-44 del informe «MediaPriming — Auditoría científica, metodológica, técnica y UI/UX previa al trabajo de campo». **Aplicada** = corregida en `main` con prueba; **Parcial** = corregido el defecto de código y resta trabajo; **Pendiente (D)** = decisión del investigador o del comité; **Pendiente (R)** = exige instrumental, datos reales o infraestructura que el código no puede aportar. Dictamen del informe: NO-GO para recogida confirmatoria hasta cerrar los bloqueantes; este documento no lo revoca. La aplicación es apta como demostración y piloto con datos ficticios.

| ID | Estado | Qué se hizo o qué falta |
|---|---|---|
| MP2-01 | Parcial | Fotos retiradas de `main`, `.gitignore`, `scripts/comprueba-sin-fotos.sh` en CI y despliegue. El repositorio **es público** (la documentación decía privado: corregido). Pendiente (D): pasar el repositorio a privado y decidir la purga del historial (las fotos siguen en commits anteriores). |
| MP2-02 | Pendiente (D) | Modos `demo` / pareja real / estímulos comunes y manifiesto por participante. Requiere elegir el diseño. |
| MP2-03 | Parcial | `?depuracion` eliminado (el objeto de depuración solo existe en localhost). Pendiente (D): perfil participante sin acceso a Estudio, Resultados ni Configuración; requiere separar aplicación de administración. |
| MP2-04 | Pendiente (R) | Persistencia transaccional (IndexedDB o receptor). El aviso de datos sin guardar sigue siendo la única protección; usar solo en recogida supervisada o piloto. |
| MP2-05 | Parcial | La interrupción registra la fase real, se exporta `interrupciones.csv` por intento y una sesión con interrupciones no es elegible. Pendiente (D): política de reemplazo o invalidación de bloque; hoy el ensayo se repite. |
| MP2-06 | Aplicada | Elegibilidad exige refresco verificado, prime dentro de 1,5 fotogramas (mínimo 20 ms) en ≥ 95 % de ensayos, sin interrupciones y sin mezcla de modalidades. Umbrales declarados como criterio de ingeniería, no como norma publicada. |
| MP2-07 | Pendiente (R) | Calibración con fotodiodo por configuración de aula. |
| MP2-08 | Aplicada | Plazo absoluto sin cierre medio fotograma antes; evento posterior al plazo no se puntúa (marcado `tardio`). Prueba física pendiente. |
| MP2-09 | Parcial | Cambiar el texto del consentimiento desmarca la confirmación; se exportan SHA-256 del consentimiento y del protocolo. Pendiente: el motor de ejecución aún lee `cfg` global (el panel está bloqueado durante la tarea). |
| MP2-10 | Parcial | Teclas normalizadas (`F`→`f`), modificadores, navegación, Enter, espacio, Escape y F1–F12 rechazados, teclas distintas obligatorias. Pendiente: modalidad congelada `solo teclado` y prueba previa de ambas teclas. |
| MP2-11 | Aplicada | Importar ajustes descarta las imágenes subidas. |
| MP2-12 | Aplicada | Insignia «Adaptación no certificada»; una lista de palabras editada pierde la etiqueta normativa. Pendiente (R): consultar el suplemento de Science. |
| MP2-13 | Aplicada | Se retira la puntuación z por pestaña de la exportación y de los textos. |
| MP2-14 | Pendiente (R) | Endurecer el lector ZIP (CRC, tamaño real de salida, límite de píxeles, fuzzing). |
| MP2-15 | Parcial | Se exportan índice bruto y contrastes principal − control (NA si el control tiene < 8 válidos). Pendiente (D): preespecificar el estimando. |
| MP2-16 | Pendiente (D) | Regla de recorte de TR (150 ms mínimo, sin máximo, configurable). Decidir y preinscribir antes del campo. |
| MP2-17 | Parcial | Contraste NA con celdas insuficientes. Pendiente (D): denominadores separados y mínimo proporcional por celda. |
| MP2-18 | Aplicada | `n_anticipados` usa el mínimo configurado; `n_errores_respuesta` y `n_omisiones` separados; la UI cita el umbral real. |
| MP2-19 | Parcial | La clasificación individual solo se muestra en sesiones elegibles. Pendiente (D): retirarla del modo investigación. |
| MP2-20 | Pendiente (D) | Piloto de fiabilidad. |
| MP2-21 | Pendiente (D) | Listas permutadas por estratos. «Alternado al azar por sesión» describe lo que hace; `por-codigo` da 50/50 con códigos consecutivos. |
| MP2-22 a 27 | Pendiente (D) | Balance de posturas, validez de identidad, frecuencia léxica de las palabras, instrucciones y práctica, diferencial semántico, modelo inferencial y potencia. |
| MP2-28 | Aplicada | Bucle infinito de identificadores corregido con prueba. |
| MP2-29 | Parcial | Columnas `esquema`, `version_app`, `protocolo_sha256`, `consentimiento_sha256` y CSV de interrupciones. Pendiente: JSON canónico y diccionario de variables. |
| MP2-30 | Parcial | Identificador de sesión con `crypto.randomUUID`. Pendiente (D): códigos preasignados y conciliación entre equipos. |
| MP2-31 | Pendiente (R) | Preflight completo y medición de memoria. |
| MP2-32 | Aplicada | El despliegue solo corre si pasan la comprobación de fotos, sintaxis, unitarias y E2E del mismo commit. Pendiente (en GitHub): protección de rama y aprobación humana. |
| MP2-33 | Parcial | Prueba del preset real (2 categorías, 96 ensayos) separada de la variante de tres categorías; E2E acorde con la insignia nueva. |
| MP2-34 | Aplicada | Límites de tiempo coherentes, ventana frente a mínimo y tope de 1200 ensayos. |
| MP2-35 | Parcial | Errores previos al bloque protegido restablecen el estado. Pendiente: máquina de estados completa y fondo `inert`. |
| MP2-36 a 44 | Pendiente (D/R) | Flujos por rol, borrador de configuración, entrada numérica, escenario fijo, accesibilidad WCAG, mensajes de estado, resultados y prueba de usabilidad. |

## Cambios de comportamiento que el investigador debe conocer

Las sesiones con interrupciones, refresco no verificado, prime fuera de tolerancia o mezcla de teclado y táctil aparecen ahora como **no elegibles** y no entran en el análisis agrupado. La exportación de resumen ya no contiene `indice_principal_z`. La lista de palabras editada se declara sin respaldo normativo.
