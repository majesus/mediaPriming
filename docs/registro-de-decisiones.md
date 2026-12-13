# Registro de decisiones, reglas de uso y pendientes

Documento vivo. Última actualización: 13/12/2026. Reúne en un solo lugar lo decidido por el investigador responsable (majesus), las reglas que la interfaz impone y lo que sigue abierto. Los detalles de cada incidencia de auditoría están en [`auditoria-2026-12-13.md`](auditoria-2026-12-13.md) y el registro bibliográfico en [`recomendaciones-y-referencias.md`](recomendaciones-y-referencias.md).

## 1. Decisiones del investigador responsable

| Decisión | Consecuencia en la aplicación |
|---|---|
| La categoría 3 (desconocidos) es una **categoría de control** y debe coincidir en sexo con la pareja. | El texto de ayuda de la categoría y el modal de subida lo indican; el sexo de las personas de la categoría 3 es el de la categoría 1, no el del participante. |
| La categoría 2 («uno mismo») es **opcional** y está inactiva por defecto. | El preset por defecto usa pareja (principal) y desconocidos; «uno mismo» se activa a voluntad. |
| Imágenes por defecto: lote A (Mujer A = pareja, Hombre A = uno mismo, Mujer B = desconocidos). | `imagenesPorDefecto` en `assets/js/motor.js`. |
| Las fotografías personales del investigador se conservan en `assets/primes/propias/`. | Se excluyen del despliegue de GitHub Pages (`pages.yml`) y del selector fuera de `localhost`. |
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

## 3. Palabras del estímulo: estado y procedimiento

**Estado.** La lista actual de 8 palabras positivas y 8 negativas es propia y no está validada. La fuente elegida para sustituirla es Stadthagen-González, Imbault, Pérez Sánchez y Brysbaert (2017), *Behavior Research Methods, 49*(1), 111–123, https://doi.org/10.3758/s13428-015-0700-2 (valencia y activación, escalas de 9 puntos, 14 031 palabras). El artículo (PDF aportado el 13/12/2026) declara que el conjunto completo de normas se distribuye como **archivo CSV suplementario** y remite a https://aquila.usm.edu/fac_pubs/16655. El PDF no contiene la tabla de palabras, por lo que **no se ha seleccionado ninguna palabra** y la lista sigue siendo `[GAP-DATO]`.

**Acción pendiente del investigador.** Descargar el CSV desde la página del repositorio (enlace de archivo suplementario) o desde el apartado «Electronic supplementary material» de la página del artículo en la editorial y subirlo al proyecto.

**Procedimiento previsto cuando exista el CSV** (sin valores inventados):

1. Comprobar la licencia del archivo y registrarla aquí.
2. Filtrar por palabras conocidas por casi todos los participantes (prevalencia alta) y de uso común.
3. Elegir 8 positivas con valencia alta y 8 negativas con valencia baja, con desviación típica de valencia reducida (poca ambigüedad).
4. Igualar entre grupos la activación media, la longitud en letras y la frecuencia; descartar palabras con connotación de pareja o sexual que contaminen la categoría.
5. Mostrar al investigador la tabla con valencia, activación, longitud y frecuencia de las 16 palabras y fijar la lista como valor por defecto configurable (`PALABRAS_POS`, `PALABRAS_NEG`), con la referencia exacta en la interfaz y en la fila «Lista de palabras» de la tabla de fidelidad.
6. Añadir una prueba unitaria que compruebe 8 + 8 palabras y ausencia de duplicados.

## 4. Pendientes que requieren decisión del investigador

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

## 6. Pruebas y despliegue

`node --test tests/motor.test.js` (unitarias), `node tests/e2e.mjs` (Chrome, escritorio y móvil) y el flujo `.github/workflows/ci.yml` en cada PR. Despliegue en https://majesus.github.io/mediaPriming (repositorio privado; se excluye `assets/primes/propias/`).
