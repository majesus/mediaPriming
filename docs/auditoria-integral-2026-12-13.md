# Estado de la auditoría integral pre-campo (13/12/2026, commit b4d30e1)

Respuesta a cada incidencia MP2-01 a MP2-44 del informe «MediaPriming — Auditoría científica, metodológica, técnica y UI/UX previa al trabajo de campo». **Aplicada** = corregida en `main` con prueba; **Parcial** = corregido el defecto de código y resta trabajo; **Pendiente (D)** = decisión del investigador o del comité; **Pendiente (R)** = exige instrumental, datos reales o infraestructura que el código no puede aportar. Dictamen del informe: NO-GO para recogida confirmatoria hasta cerrar los bloqueantes; este documento no lo revoca. La aplicación es apta como demostración y piloto con datos ficticios.

| ID | Estado | Qué se hizo o qué falta |
|---|---|---|
| MP2-01 | Parcial | Fotos retiradas de `main` y **purgadas del historial de `main`** (force-push del 13/12/2026; el repositorio sigue público por decisión del investigador); `.gitignore` y `scripts/comprueba-sin-fotos.sh` en CI y despliegue. Quedan fuera de nuestro alcance las referencias de PR (`refs/pull/*`) y las copias ajenas: ver «Pendientes». |
| MP2-02 | Pendiente (D) | Modos `demo` / pareja real / estímulos comunes y manifiesto por participante. Requiere elegir el diseño. |
| MP2-03 | Parcial | `?depuracion` eliminado; **modo participante** (oculta Estudio, Resultados y Configuración, exige clave para salir). No es una barrera de seguridad: pendiente separar la aplicación de administración del ejecutor. |
| MP2-04 | Parcial | Copia local en IndexedDB tras cada ensayo y recuperación al recargar; el aviso de datos sin guardar solo se limpia al descargar. Pendiente (R): receptor autenticado con confirmación de recepción. |
| MP2-05 | Parcial | La interrupción registra la fase real, se exporta `interrupciones.csv` por intento y una sesión con interrupciones no es elegible. Pendiente (D): política de reemplazo o invalidación de bloque; hoy el ensayo se repite. |
| MP2-06 | Aplicada | Elegibilidad exige refresco verificado, prime dentro de 1,5 fotogramas (mínimo 20 ms) en ≥ 95 % de ensayos, sin interrupciones y sin mezcla de modalidades. Umbrales declarados como criterio de ingeniería, no como norma publicada. |
| MP2-07 | Pendiente (R) | Calibración con fotodiodo por configuración de aula. |
| MP2-08 | Aplicada | Plazo absoluto sin cierre medio fotograma antes; evento posterior al plazo no se puntúa (marcado `tardio`). Prueba física pendiente. |
| MP2-09 | Aplicada | El motor lee un protocolo congelado durante la sesión; un texto de consentimiento distinto exige reconfirmar; SHA-256 de protocolo y consentimiento en la exportación. |
| MP2-10 | Parcial | Teclas normalizadas (`F`→`f`), modificadores, navegación, Enter, espacio, Escape y F1–F12 rechazados, teclas distintas obligatorias. Pendiente: modalidad congelada `solo teclado` y prueba previa de ambas teclas. |
| MP2-11 | Aplicada | Importar ajustes descarta las imágenes subidas. |
| MP2-12 | Aplicada | Insignia «Adaptación no certificada»; una lista de palabras editada pierde la etiqueta normativa. Pendiente (R): consultar el suplemento de Science. |
| MP2-13 | Aplicada | Se retira la puntuación z por pestaña de la exportación y de los textos. |
| MP2-14 | Parcial | Lector ZIP con CRC, tope de salida descomprimida, rechazo de ZIP64, cifrados, cabeceras dañadas y > 6000 px por lado; probado con CRC alterado. Pendiente: rasterizar SVG, eliminar EXIF y fuzzing. |
| MP2-15 | Parcial | Se exportan índice bruto y contrastes principal − control (NA si el control tiene < 8 válidos). Pendiente (D): preespecificar el estimando. |
| MP2-16 | Pendiente (D) | Regla de recorte de TR (150 ms mínimo, sin máximo, configurable). Decidir y preinscribir antes del campo. |
| MP2-17 | Parcial | Contraste NA con celdas insuficientes. Pendiente (D): denominadores separados y mínimo proporcional por celda. |
| MP2-18 | Aplicada | `n_anticipados` usa el mínimo configurado; `n_errores_respuesta` y `n_omisiones` separados; la UI cita el umbral real. |
| MP2-19 | Parcial | La clasificación individual solo se muestra en sesiones elegibles. Pendiente (D): retirarla del modo investigación. |
| MP2-20 | Pendiente (D) | Piloto de fiabilidad. |
| MP2-21 | Pendiente (D) | Listas permutadas por estratos. «Alternado al azar por sesión» describe lo que hace; `por-codigo` da 50/50 con códigos consecutivos. |
| MP2-22 a 27 | Pendiente (D) | Balance de posturas, validez de identidad, frecuencia léxica de las palabras, instrucciones y práctica, diferencial semántico, modelo inferencial y potencia. |
| MP2-28 | Aplicada | Bucle infinito de identificadores corregido con prueba. |
| MP2-29 | Parcial | Paquete canónico `.json` (configuración efectiva, todos los ensayos, interrupciones, hashes), CSV derivados y columnas de trazabilidad. Pendiente: diccionario de variables. |
| MP2-30 | Parcial | Identificador de sesión con `crypto.randomUUID`. Pendiente (D): códigos preasignados y conciliación entre equipos. |
| MP2-31 | Pendiente (R) | Preflight completo y medición de memoria. |
| MP2-32 | Aplicada | El despliegue solo corre si pasan la comprobación de fotos, sintaxis, unitarias y E2E del mismo commit. Pendiente (en GitHub): protección de rama y aprobación humana. |
| MP2-33 | Parcial | Prueba del preset real (2 categorías, 96 ensayos) separada de la variante de tres categorías; E2E acorde con la insignia nueva. |
| MP2-34 | Aplicada | Límites de tiempo coherentes, ventana frente a mínimo y tope de 1200 ensayos. |
| MP2-35 | Parcial | Errores previos al bloque protegido restablecen el estado. Pendiente: máquina de estados completa y fondo `inert`. |
| MP2-36 | Parcial | Modo participante implementado. Pendiente (D): flujo del investigador por pasos. |
| MP2-37 | Aplicada | Cerrar sin aplicar descarta los cambios; «Aplicar y cerrar» los confirma. |
| MP2-38 | Aplicada | Campo numérico exacto junto a cada deslizador, ajustado a rango y paso. |
| MP2-39 | Parcial | Pantalla completa solicitada al iniciar; tamaño de ventana, DPR y modo registrados; un cambio de tamaño durante un ensayo vuelve la sesión inelegible. Pendiente (R): caja de estímulos de tamaño físico fijo y medidas en el aula. |
| MP2-40 | Aplicada | Barra y contador de progreso ocultos por defecto durante la tarea (opción en Configuración); el bloque se indica en las pausas. |
| MP2-41 | Pendiente (R) | Auditoría de accesibilidad WCAG 2.2 AA con lector de pantalla y teclado en equipos reales; el código no puede certificarla. |
| MP2-42 | Parcial | Lista de comprobación previa con estado real (protocolo, estímulos, consentimiento, refresco, copia local). Pendiente: borrado con revisión de exportaciones verificadas. |
| MP2-43 | Pendiente (D) | Reordenar los resultados (estado técnico, recuentos, índice bruto y contrastes, distribución, exportación) y retirar el titular de actitud individual en modo investigación. |
| MP2-44 | Pendiente (D) | Prueba de usabilidad con personas en el aula (cinco por rol como mínimo orientativo). |

## Pendientes exactos

**Acciones suyas fuera del código.** (1) Proteger la rama `main` y exigir aprobación humana en GitHub (Settings → Branches). (2) Las referencias internas de los PR cerrados (`refs/pull/*`) y las vistas en caché de GitHub pueden conservar los commits antiguos con las fotos: solo el soporte de GitHub puede purgarlas; se solicita en https://support.github.com/contact (motivo: datos personales en commits antiguos). (3) Comprobar con Cristina que acepta que sus fotografías hayan estado visibles públicamente durante unas horas.

**Decisiones científicas y éticas (D) que solo usted o el comité pueden tomar.** Diseño de estímulos (pareja real por participante frente a estímulos comunes) y manifiesto por participante (MP2-02, 23); regla de recorte de tiempos de reacción y estimando primario (MP2-15, 16, 17); contrabalanceo por listas permutadas y política de interrupciones (MP2-05, 21, 22); control de frecuencia léxica de las palabras (MP2-24); instrucciones, práctica y diferencial semántico validado (MP2-25, 26); modelo inferencial, potencia y preinscripción (MP2-27); hoja informativa y consentimiento aprobados por el comité; flujo del investigador y prueba de usabilidad (MP2-36, 43, 44).

**Trabajo con instrumental o personas (R).** Calibración con fotodiodo y teclado instrumentado por configuración de aula (MP2-07); piloto de fiabilidad (MP2-20); receptor de datos autenticado con confirmación de recepción (MP2-04); accesibilidad WCAG real (MP2-41); caja de estímulos de tamaño físico fijo (MP2-39); consulta del suplemento de Science y de la escala original de 15 pares (MP2-12, 26).

**Código todavía no escrito.** Rasterizar SVG y eliminar EXIF al importar imágenes, fuzzing del lector ZIP (MP2-14); máquina de estados completa con fondo `inert` (MP2-35); denominadores separados y mínimo proporcional por celda (MP2-17); diccionario de variables de la exportación (MP2-29); códigos de participante preasignados y conciliación entre equipos (MP2-30); preflight de memoria y tiempo de carga (MP2-31).

## Cambios de comportamiento que el investigador debe conocer

Las sesiones con interrupciones, refresco no verificado, prime fuera de tolerancia o mezcla de teclado y táctil aparecen ahora como **no elegibles** y no entran en el análisis agrupado. La exportación de resumen ya no contiene `indice_principal_z`. La lista de palabras editada se declara sin respaldo normativo.
