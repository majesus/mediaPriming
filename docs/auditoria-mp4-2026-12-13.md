# Auditoría MP4 (pre-campo, 13/12/2026): estado por incidencia

Informe contrastado con `main`. Dictamen del informe: **NO-GO confirmatorio en aula** y **GO condicionado** a un piloto técnico con estímulos ficticios. Este dictamen se mantiene: persisten decisiones del investigador (D), validaciones (V) e instrumental (R) que ningún cambio de código resuelve. El alcance vigente es **estudio de caso** (decisión del usuario).

Tandas aplicadas: PR 47 (puntuación y exportación) y PR 48 (puesto y persistencia). Pruebas: `node --test tests/motor.test.js` (43 correctas) y `node tests/e2e.mjs` (escritorio y móvil). No se modificó el procedimiento por defecto de McNulty ni la estética.

Leyenda: C = código; D = decisión del investigador; V = validación empírica; R = instrumental u operativo.

| Código | Prioridad | Tipo | Título | Estado |
|---|---|---|---|---|
| MP4-01 | P0 | D | Elegir el diseño del aula y bloquear mezclas | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-02 | P0 | D | Control adecuado y alcance de la inferencia | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-03 | P0 | D | Estimando primario antes de obtener datos | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-04 | P1 | D | Línea base no es equivalente a un prime neutro intercalado | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-05 | P1 | D | Conciencia, automaticidad y demanda | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-06 | P1 | D/V | Validez discriminante y convergente | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-07 | P0 | D/V | Fiabilidad y potencia | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-08 | P0 | C | Contaminación por fotografías de la persona anterior | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-09 | P0 | C | Etiqueta de dataset no refleja el diseño | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-10 | P0 | C | No existe trazabilidad por contenido de imagen ni plan completo | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-11 | P0 | C/D | Validación insuficiente de cuatro posturas e identidades | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-12 | P1 | D/V | Estandarización fotográfica | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-13 | P1 | C/D | Balance cruzado incompleto | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-14 | P1 | C/D | Orden aleatorio no equivale a orden controlado | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-15 | P1 | C/D | Contrabalanceo de mano | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-16 | P1 | D/V | Dianas españolas y valencia/arousal | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-17 | P1 | C/D | Práctica con material de investigación | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-18 | P0 | V | No hay calibración física | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-19 | P0 | C | Calidad temporal parcial | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-20 | P0 | C/R | Pérdida de foco, fullscreen y cambio de geometría solo bajo `enEnsayo` | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-21 | P0 | C | Modalidad de entrada no congelada | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-22 | P1 | C/R | Eventos anticipados, tecla mantenida y modificadores | Aplicada (PR 47): se ignoran Shift, modificadores y repetición de tecla. |
| MP4-23 | P1 | R | Deadline y orden de eventos | Pendiente: operativo/instrumental (R). |
| MP4-24 | P1 | C/R | Interrupción y repetición sesgan la exposición | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-25 | P1 | R/C | Precarga, tiempo de preparación y trabajo en fase sensible | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-26 | P1 | C/V | Tamaño y aspecto de estímulos dependientes de viewport | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-27 | P0 | C | Denominadores «previstos» derivados de observaciones | Aplicada (PR 47): denominadores previstos derivados del protocolo; motivo de inelegibilidad si el recuento difiere. |
| MP4-28 | P0 | C | Inclusión inconsistente entre resultado, CSV y JSON | Aplicada (PR 47): `incluido_en_indice`, contrastes del resumen y `paquete.json` condicionados a elegibilidad; nueva columna `indice_principal_analitico_ms`. |
| MP4-29 | P0 | C/D | Elegibilidad global no equivale a elegibilidad del contraste elegido | Parcial (PR 47): el índice analítico exige elegibilidad de sesión; la elegibilidad por contraste elegido queda pendiente. |
| MP4-30 | P1 | C/D | Error global, omisiones y orientación | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-31 | P1 | D | Recorte de RT no verificado | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-32 | P1 | C/D | Clasificación exclusiva y anticipaciones solapadas | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-33 | P1 | D | Sesgo por speed–accuracy trade-off | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-34 | P1 | C/D | IC de Welch exploratorio y clasificación individual | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-35 | P1 | C/D | Medida explícita sin validación del instrumento importado | Aplicada (PR 47): la puntuación explícita valida un ítem por par, ítems únicos y enteros dentro de la escala (si no, NaN). |
| MP4-36 | P1 | D/V | Traducción y objeto de medida | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-37 | P1 | D | Plan inferencial de aula y dependencia | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-38 | P1 | C/D | Estandarización y agregación | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-39 | P0 | C | Inicio sin preflight de almacenamiento | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-40 | P0 | C | Guardado final no confirmado | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-41 | P0 | C/R | Borrado no serializado con la cola de escritura | Aplicada (PR 48): `Almacen.vacia` se serializa en la cola de escritura. |
| MP4-42 | P0 | C | Descarga iniciada no significa entrega verificada | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-43 | P0 | C | Códigos libres, duplicidad y falta de conciliación | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-44 | P0 | C/R | Recuperación y múltiples pestañas | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-45 | P0 | C | Borrado de datos no borra los estímulos en memoria | Parcial (PR 48): botón «Limpiar puesto» libera fotografías en memoria y restablece el código; el protocolo se corrige. «Borrar datos» no las libera por diseño. |
| MP4-46 | P0 | C/D | Exposición histórica de fotografías identificables | Registrada: T-01/T-02 de `docs/tareas-pendientes.md` (ramas y refs/pull con rastros; requiere orden expresa o soporte de GitHub). |
| MP4-47 | P1 | C | Seudonimización insuficiente y datos almacenados localmente | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-48 | P0 | C/D | Modo participante es ocultación visual, no aislamiento | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-49 | P1 | C/R | Importación de imágenes sin normalización | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-50 | P1 | R | Límites y fuzzing de ZIP | Pendiente: operativo/instrumental (R). |
| MP4-51 | P1 | C/R | Esquema de datos, configuración y CSV | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-52 | P0 | C/D | Flujo de investigación no bloqueante | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-53 | P1 | C | Etiquetas y documentación contradictorias | Parcial (PR 48): README y protocolo corregidos; resto de etiquetas pendiente de revisión. |
| MP4-54 | P0 | C/D | Filtración de finalidad y resultados al participante | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-55 | P1 | C/R | Selector personalizado incompleto en accesibilidad | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-56 | P1 | C/R | Navegación, foco y diálogos | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-57 | P1 | C/R | Configuración editable y validación tardía | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-58 | P1 | C/R | Resultados priorizan índice y visualización, no calidad | Pendiente (código): tratar `refresco = null` como «no medida» en Resultados. |
| MP4-59 | P0 | C/R | Estado final permite reinicio sin intervención | Pendiente (código): planificada; no aplicada en esta tanda. |
| MP4-60 | P1 | R/V | Accesibilidad y equivalencia de modalidades | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-61 | P1 | R/V | Usabilidad del aula y tiempos | Pendiente: validación o instrumental (V/R); no resoluble por software. |
| MP4-62 | P0 | D | Consentimiento, coerción y protección de datos | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-63 | P0 | D/R | Protocolo operativo multi-puesto | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-64 | P0 | D/R | Release de campo inmutable y verificación del despliegue | Pendiente: decisión del investigador (D); sin respaldo académico no se decide. |
| MP4-65 | P1 | R | CI y pruebas de regresión insuficientes para ciencia | Pendiente: operativo/instrumental (R). |
| MP4-66 | P2 | C/R | Observabilidad y soporte | Pendiente (código): planificada; no aplicada en esta tanda. |
