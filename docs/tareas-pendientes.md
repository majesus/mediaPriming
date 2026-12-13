# Tareas pendientes

Documento de seguimiento para retomar el trabajo. Estado a 2026-12-13, después del PR 44. Alcance vigente: **estudio de caso** (una pareja), ilustrativo o docente. Responsable: **U** = usuario; **C** = Claude; **T** = terceros (comité, soporte de GitHub, persona bilingüe). Las decisiones científicas se detallan con sus fuentes en `docs/pendientes-y-recomendaciones.md`; las decisiones ya tomadas, en `docs/registro-de-decisiones.md`.

## 1. Trazas de imágenes personales (prioridad máxima)

La rama `main` está purgada y la comprobación de CI impide versionar fotografías fuera de `assets/primes/ia/`. **Quedan estas trazas, comprobadas el 13/12/2026:**

**T-01 (U, requiere aprobación expresa).** **18 ramas remotas ya fusionadas** conservan las fotografías en su historial (`docs/normas-stadthagen`, `docs/registro-decisiones`, `feat/cita-normas-interfaz`, `feat/guia-modal-estudios`, `feat/instrucciones-modal`, `feat/modal-subida-defectos`, `feat/palabras-normas`, `feat/recomendaciones-referencias`, `fix/auditoria-datos-ci`, `fix/auditoria-ejecucion`, `fix/auditoria-puntuacion`, `fix/auditoria2-motor`, `fix/auditoria2-sesion`, `fix/cita-visible-tarea`, `fix/modal-bloques`, `fix/privacidad-fotos`, `fix/quita-cita-tarea`, `fix/tarjeta-negra`). Los 18 PR correspondientes están fusionados. Borrarlas es la acción que falta; el sistema de permisos la bloqueó y requiere que usted la autorice (o que las borre en GitHub: Code, Branches, papelera). Después conviene activar «Automatically delete head branches» en Settings, General.

**T-02 (T).** **18 de las 44 referencias `refs/pull/*/head`** (cabezas de los PR) contienen las fotografías y no pueden borrarse desde la API ni desde la web: solo el **soporte de GitHub** puede eliminarlas (solicitud de eliminación de datos sensibles en caché del repositorio, con los identificadores de los PR). Mientras no ocurra, quien conozca los SHA puede recuperarlas.

**T-03 (U).** Copias fuera del repositorio: los ZIP `Manolo.zip` y `Cristina.zip` en la carpeta compartida del proyecto (`pruebas-privadas/`), las fotografías subidas a esta conversación (carpeta de cargas de la sesión) y cualquier copia en su móvil, correo o nube. Decida cuáles conservar y bórrelas cuando termine; yo no las borro sin su orden.

**T-04 (U).** Cualquier **fork o clon** hecho por terceras personas antes de la purga, y la caché de GitHub Pages: no son comprobables desde aquí. El repositorio es público desde el principio, así que no puede descartarse que alguien conserve copias.

**T-05 (U).** Proteger la rama `main` (Settings, Branches, regla con revisión y comprobaciones obligatorias).

## 2. Documentación ética y legal (la aporta el comité o la persona delegada de protección de datos)

**E-01 (U/T).** Consentimiento informado **específico para el uso de la imagen** de Cristina y de Manolo: es un documento aparte, que redacta o aprueba el comité de ética de su institución; no se genera en la aplicación. La aplicación solo muestra un texto breve de consentimiento antes de la tarea.

**E-02 (U/T).** Decisión del comité sobre si un estudio de caso con personas conocidas requiere informe, y bajo qué condiciones se puede **difundir** (docencia, comunicación, publicación). `[GAP-CITA]` no se cita normativa en este repositorio; la valida la persona delegada de protección de datos.

**E-03 (U).** Plazo de conservación y destino de las fotografías y de los datos de respuesta tras la sesión (borrado, custodia cifrada o publicación).

## 3. Decisiones científicas pendientes del usuario (detalle en `pendientes-y-recomendaciones.md`)

**D-01.** Criterio de exclusión y recorte de tiempos de reacción, **escrito antes de la sesión** (no hay umbral publicado).
**D-02.** Aceptar o no la traducción provisional de la escala explícita, o pedir retrotraducción independiente y entrevistas cognitivas; alternativa: usar los pares en inglés.
**D-03.** Decidir si la medida de satisfacción conyugal (Quality Marriage Index, 6 ítems, publicada en el apéndice de McNulty) se añade como contraste; hoy no está implementada.
**D-04.** Equipo único y calibración de pantalla para la sesión (ver `protocolo-de-actuacion.md`).

## 4. Trabajo de Claude, no hecho todavía

**C-01.** Comprobar la **frecuencia léxica** de las 16 palabras con SUBTLEX-ESP o EsPal y anotarla en `docs/palabras-normas.md` (requiere acceso a las bases; hoy bloqueado en este entorno, hay que descargarlas o que usted las suba).
**C-02.** Hash SHA-256 de imágenes y manifiesto de sesión; retirada de metadatos EXIF; rechazo de SVG.
**C-03.** Pruebas de fuzzing del lector ZIP; máquina de estados explícita de la tarea.
**C-04.** Diccionario de variables exportado y verificador independiente en R o Python que recalcule el índice a partir del CSV.
**C-05.** Fiabilidad por división en mitades con remuestreo (una sola sesión permite solo fiabilidad interna) y selectores accesibles.
**C-06.** Retrotraducción de la escala, preparada para su revisión.

## 5. Instrumental o personas (no automatizable)

**R-01.** Calibración de la temporización con **fotodiodo** y pantalla conocida; los criterios de 75 % de cobertura y 5 % de intervalos perdidos son provisionales.
**R-02.** Piloto de fiabilidad y de usabilidad con unas pocas personas.
**R-03.** Revisión de accesibilidad con lector de pantalla.
**R-04.** Libro de Osgood, Suci y Tannenbaum (1957): no consultado.

## 6. Cómo retomarlo

Abra una conversación nueva en este proyecto, indique el código de la tarea (por ejemplo «T-01» o «C-04») y facilite lo que ese código exige. Las dependencias de usted son T-01 a T-05, E-01 a E-03 y D-01 a D-04.

## Auditoría MP4

Estado por incidencia (MP4-01…66) en `docs/auditoria-mp4-2026-12-13.md`. Pendientes de código (C) planificados: MP4-08, 39, 40, 43, 47, 58; el resto son decisiones (D), validaciones (V) o instrumental (R) del investigador.
