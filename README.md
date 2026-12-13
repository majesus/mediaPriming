# mediaPriming

Laboratorio de **priming afectivo evaluativo**, configurable y ajustado al procedimiento de McNulty, Olson, Meltzer y Shaffer (2013, *Science*, 342, 1119-1120). Se ejecuta íntegramente en el navegador (HTML, CSS y JavaScript puros, sin servidor, sin red y con una política CSP restrictiva). Interfaz *mobile-first* con estética de mediaESS y mediaINE, y menú de configuración idéntico al de mediaVOZ.

## Uso

Abra `index.html` desde cualquier alojamiento estático (o `python3 -m http.server`). Flujo: **01 Estudio** (anatomía del ensayo y tabla de fidelidad con el estudio) → **02 Tarea** (identificador, consentimiento, ejecución a pantalla completa) → **03 Resultados** (índices, gráfico, control de calidad y exportación).

## Procedimiento por defecto (adaptación)

| Elemento | Valor |
|---|---|
| Bloques | 1 de orientación (prime neutro de asteriscos, 315 ms) + 2 con primes fotográficos |
| Ensayos | 16 palabras × número de categorías activas por bloque: 48 con tres categorías (referencia de McNulty et al., 2014) y 32 con las dos activas por defecto (pareja y desconocidos); 96 ensayos en total |
| Palabras | 8 positivas + 8 negativas, en orden aleatorio |
| Primes | Pareja y desconocidos atractivos de sexo opuesto como control; «uno mismo» es opcional (el artículo no lo describe como prime); 4 orientaciones (rostro frontal, de perfil, cuerpo de pie y sentado), 300 ms |
| Tarea | Clasificar la palabra como positiva o negativa lo más rápido posible |
| Índice | TR(negativas) − TR(positivas) tras la pareja; más positivo = evaluación automática más positiva |
| Exclusión | Errores ≥ 20 % de los ensayos; respuestas anticipadas (< 150 ms), no puntúan en el índice (configurable) |
| Medida explícita | Diferencial semántico de 15 pares de adjetivos |

El artículo de *Science* describe el prime de 300 ms, el índice y el diferencial semántico; el detalle de bloques, ensayos, palabras por bloque, orientaciones y exclusión procede de la descripción del mismo procedimiento por el mismo laboratorio (McNulty, Baker y Olson, 2014; Hicks et al., 2016). **No se publican** la lista de palabras, el intervalo prime-palabra (ISI), el intervalo entre ensayos, la ventana de respuesta, las teclas ni, en el artículo y su suplemento, los 15 pares de adjetivos (que sí figuran en un apéndice en línea posterior; la aplicación los usa en traducción literal provisional): se ofrecen valores por defecto editables, señalados como «Libre» en la tabla de fidelidad. Las imágenes por defecto son **siluetas ilustrativas**: para replicar el estudio, suba fotografías reales desde la configuración.

## Configuración (botón «Configuración ⚙»)

Panel lateral que se desliza desde la izquierda. Los desplegables son selectores de opciones con casilla (patrón de mediaESS) y todo valor numérico es un *slider* con rango metodológicamente acotado, el valor de McNulty señalado en la barra y una explicación de qué decide y por qué importa. Las casillas «Usar en la tarea» y «Diana del índice» se explican con un ejemplo.

Estructura (bloques, repeticiones, práctica, aleatorización con semilla reproducible), temporización (prime, prime neutro, máscara, ISI, intervalo entre ensayos, ventana de respuesta), primes (por categoría, por defecto o subidos; categorías añadibles; diana del índice), dianas (listas de palabras), respuesta (teclas, lado positivo fijo o alternado, botones táctiles, umbral de errores, recorte de TR, solo aciertos, retroalimentación), medida explícita, textos y archivos de ajustes `.json`. Presets: réplica de McNulty (2013), SOA clásico de Fazio et al. (1995) y demostración breve.

## Limitaciones y estado de validación

Es una **adaptación** de la tarea, no una réplica certificada: la traducción de los 15 pares, ITI, ventana de respuesta y las imágenes de prueba (sintéticas) no proceden del estudio original ni están validados psicométricamente. Los tiempos se estiman con `requestAnimationFrame` y no se han calibrado con instrumental externo (fotodiodo). El índice individual es un contraste de latencias, no un diagnóstico. La auditoría externa (13/12/2026) y el estado de cada incidencia están en [`docs/auditoria-2026-12-13.md`](docs/auditoria-2026-12-13.md). Las decisiones, reglas de uso y pendientes están en [`docs/registro-de-decisiones.md`](docs/registro-de-decisiones.md).

## Datos y exportación

Los datos permanecen en la pestaña hasta su descarga. `mediapriming-ensayos.csv` (un registro por ensayo, con duraciones reales de prime/máscara/ISI y SOA), `mediapriming-resumen.csv` (una fila por sesión, con índices por categoría, índice de orientación, índice principal analítico (solo en sesiones elegibles) y puntuación explícita) y una ficha `.json` por sesión. Las duraciones se cuantifican en fotogramas (`requestAnimationFrame`) y se registra la duración real y la frecuencia de pantalla.

## Pruebas

```
node --test tests/motor.test.js      # motor: ensayos, puntuación, elegibilidad, CSV, importación, fidelidad
node tests/e2e.mjs [capturas]        # Chrome: escritorio y móvil, sesión completa y exportación (requiere playwright)
node tests/visual.mjs [capturas]     # capturas de resultados y configuración con una sesión sintética
```

Licencia MIT. Tipografías Inter y Bebas Neue bajo OFL (`assets/fonts`).

## Fuentes de datos y licencias

Las 16 palabras por defecto proceden de las normas de valencia y activación de Stadthagen-Gonzalez, H., Imbault, C., Pérez Sánchez, M. A., & Brysbaert, M. (2017), *Behavior Research Methods, 49*(1), 111–123, https://doi.org/10.3758/s13428-015-0700-2. La licencia del archivo suplementario no consta en las fuentes consultadas; el archivo completo no se redistribuye aquí. Criterios, valores y limitaciones en [`docs/palabras-normas.md`](docs/palabras-normas.md).
