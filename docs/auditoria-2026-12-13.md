# Estado de la auditoría externa (13/12/2026, revisión b87f013)

Resumen de la respuesta a cada incidencia. «Aplicada» = corregida en `main`; «Parcial» = corregido el defecto de código, resta trabajo científico o de infraestructura; «Pendiente (D)» = decisión del equipo investigador; «Pendiente (R)» = requiere medios o diseño fuera del alcance de una corrección de código.

| ID | Estado | Nota |
|---|---|---|
| MP-01 | Parcial | El preset se renombra «Adaptación»; la tabla de fidelidad aclara 48 ensayos/bloque con tres categorías y 32 con dos. Pendiente (D): decidir si el preset de referencia activa tres categorías. |
| MP-02 | Pendiente (D) | Roles semánticos y validación de identidad real de la pareja por participante. |
| MP-03 | Parcial | Balance por persona y postura implementado y probado; falta manifest con hashes y plan de cuotas por bloque. |
| MP-04 | Aplicada | `clasificaEnsayo` única, anticipaciones < 150 ms excluidas por defecto, mediana corregida, n válido coherente. |
| MP-05 | Aplicada | Solo sesiones elegibles entran en z; se exporta el motivo. |
| MP-06 | Aplicada | t exacta, IC solo exploratorio, textos descriptivos. Pendiente (D): ocultar el IC individual en modo investigación. |
| MP-07 | Parcial | Se exportan contrastes principal − categoría y latencias de orientación. Pendiente (D): modelo multinivel y análisis preespecificado (sección 8 de la auditoría). |
| MP-08 | Aplicada | Precarga estricta; sesión bloqueada con estímulos rotos. Pendiente: hash/manifest y rasterizado de SVG. |
| MP-09 | Parcial | Se avisa si no se midió el refresco. Pendiente (R): calibración con fotodiodo. |
| MP-10 | Aplicada | Cancelación en todas las fases e historial de interrupciones. |
| MP-11 | Parcial | Filtros de modificadores, puntero primario y vía por ensayo. Pendiente: bloqueo de modalidad en modo investigación y estados formales. |
| MP-12 | Parcial | El aviso de datos sin guardar solo se limpia al descargar los ensayos. Pendiente (D): persistencia local (IndexedDB) y conciliación. |
| MP-13 | Aplicada | Consentimiento y participante se reinician; identificadores aleatorios; versión y momento del consentimiento en la ficha. Pendiente (D): hoja informativa aprobada por el comité. |
| MP-14 | Aplicada (parcial) | Corregido el supuesto erróneo de repositorio privado: es público. Fotos retiradas de `main` y bloqueadas por CI (ver `docs/auditoria-integral-2026-12-13.md`, MP2-01). Pendiente: purga del historial. |
| MP-15 | Pendiente (D) | Separación investigador/participante/demo. |
| MP-16 | Parcial | Nuevo flujo `ci.yml` (sintaxis, unitarias y E2E en cada PR). Pendiente: protección de rama y aprobación humana previa al despliegue. |
| MP-17, MP-18, MP-20, MP-21 | Pendiente (D) | Validación de palabras, instrucciones, medida explícita y preinscripción. |
| MP-19 | Pendiente (D) | Contrabalanceo por lista permutada. |
| MP-22 | Pendiente | Escenario de tamaño fijo y fullscreen real. |
| MP-23 | Parcial | CSV con id de imagen, respondido, inclusión y motivo; `__mediaPriming` solo en localhost o con `?depuracion`. Pendiente: esquema versionado y paquete JSON canónico. |
| MP-24 | Aplicada | Importación robusta (nulos, ids reservados y duplicados, enums, pares, límites) con pruebas. |
| MP-25 | Parcial | Orden de detección de posturas y guardas de estado del modal. Pendiente: CRC, límites de salida y manifest explícito en el ZIP. |
| MP-26 a MP-30 | Pendiente | Flujo guiado, borrador de configuración, accesibilidad y evaluación de usabilidad. |
