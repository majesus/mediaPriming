/* mediaPriming · motor puro (sin DOM): configuración, generación de ensayos, puntuación y CSV.
   Referencia: McNulty, Olson, Meltzer & Shaffer (2013), Science 342, 1119-1120, con el
   procedimiento detallado en McNulty, Baker & Olson (2014) y Hicks et al. (2016). */
(function (root) {
  "use strict";

  const ORIENTACIONES = [
    { id: "frontal", nombre: "Rostro frontal" },
    { id: "perfil", nombre: "Rostro de perfil" },
    { id: "pie", nombre: "Cuerpo entero de pie" },
    { id: "sentado", nombre: "Cuerpo entero sentado" },
  ];

  const clone = o => JSON.parse(JSON.stringify(o));

  /* Personas de las imágenes de prueba (generadas con IA). Las fotografías personales no se versionan ni se publican: se cargan localmente con el modal de subida. */
  const PERSONAS = Object.freeze({
    mujerA: { nombre: "Mujer A", dir: "ia" }, hombreA: { nombre: "Hombre A", dir: "ia" },
    mujerB: { nombre: "Mujer B", dir: "ia" }, hombreB: { nombre: "Hombre B", dir: "ia" },
  });
  const LEGADO = { mujer: "mujerA", hombre: "hombreA", mujer2: "mujerB", hombre2: "hombreB", desconocidos: "mujerB" };

  function imagenesPorDefecto(id, origen, juego) {
    if (origen === "ia") {
      const p = PERSONAS[juego] ? juego : "mujerA";
      return ORIENTACIONES.map(o => ({
        id: `${id}-${p}-${o.id}`, persona: p, postura: o.id, nombre: `${o.nombre} (${PERSONAS[p].nombre})`, url: `assets/primes/${PERSONAS[p].dir}/${p}-${o.id}.jpg`, defecto: true,
      }));
    }
    return ORIENTACIONES.map(o => ({
      id: `${id}-${o.id}`, persona: id, postura: o.id, nombre: o.nombre, url: `assets/primes/${id}-${o.id}.svg`, defecto: true,
    }));
  }

  // Seleccionadas de las normas de Stadthagen-González et al. (2017); criterios y valores en docs/palabras-normas.md.
  const PALABRAS_POS = ["éxito", "genial", "magnífico", "diversión", "contento", "excelente", "alegre", "optimismo"];
  const PALABRAS_NEG = ["infeliz", "fracaso", "pobreza", "amargura", "doloroso", "depresión", "funeral", "náusea"];

  // Quince pares del «Semantic Differential Measure of Marital Satisfaction» (apéndice en línea aportado por el usuario,
  // 2026-12-13): interesting–boring, bad–good, unpleasant–pleasant, full–empty, weak–strong, satisfied–dissatisfied,
  // lonely–friendly, sturdy–fragile, rewarding–disappointing, discouraging–hopeful, enjoyable–miserable, tense–relaxed,
  // stable–unstable, happy–sad, stressful–peaceful. Aquí cada par se ordena «positivo | negativo». La TRADUCCIÓN es
  // literal y provisional: no está validada psicométricamente en español [GAP-CITA]. Escala de 7 puntos (suplemento de Science).
  const PARES_EXPLICITOS = [
    ["interesante", "aburrido"], ["bueno", "malo"], ["agradable", "desagradable"],
    ["lleno", "vacío"], ["fuerte", "débil"], ["satisfecho", "insatisfecho"],
    ["amistoso", "solitario"], ["robusto", "frágil"], ["gratificante", "decepcionante"],
    ["esperanzador", "desalentador"], ["placentero", "desdichado"], ["relajado", "tenso"],
    ["estable", "inestable"], ["feliz", "triste"], ["apacible", "estresante"],
  ];

  // Lado del polo POSITIVO en el cuestionario original (apéndice en línea): true = positivo a la izquierda.
  // Orden: interesting, good, pleasant, full, strong, satisfied, friendly, sturdy, rewarding, hopeful, enjoyable, relaxed, stable, happy, peaceful.
  const POLARIDAD_ORIGINAL = [true, false, false, true, false, true, false, true, true, false, true, false, true, true, false];

  const TEXTO_CONSENTIMIENTO =
    "He sido informado/a de la finalidad de la tarea, de que mis respuestas se registran únicamente en este navegador hasta que la persona investigadora las descargue, y de que puedo abandonar la sesión en cualquier momento.";
  const TEXTO_INSTRUCCIONES =
    "En cada ensayo verá una imagen y, a continuación, una palabra. Su tarea consiste en indicar, lo más rápido y exactamente que pueda, si el significado de la palabra es positivo o negativo. Preste atención a las imágenes, pero responda siempre al significado de la palabra.";

  const DEFAULTS = Object.freeze({
    v: 1,
    preset: "mcnulty2013",
    estudio: { consentimiento: TEXTO_CONSENTIMIENTO, instrucciones: TEXTO_INSTRUCCIONES, mostrarResultados: true, mostrarProgreso: false },
    estructura: {
      bloquesOrientacion: 1, bloquesMedida: 2, repeticionesMedida: 1, repeticionesOrientacion: 0,
      practica: 0, aleatorizacion: "completa", semilla: "", pausaBloques: true,
    },
    tiempos: { primeMs: 300, primeOrientMs: 315, mascaraMs: 0, isiMs: 0, itiMs: 1000, ventanaMs: 3000 },
    respuesta: {
      teclaIzq: "f", teclaDer: "j", asignacion: "alternar", botones: "auto",
      retroalimentacion: false, soloAciertos: true, umbralErrores: 20, tiempoMinMs: 150, tiempoMaxMs: 0,
    },
    palabras: { positivas: PALABRAS_POS, negativas: PALABRAS_NEG },
    categorias: [
      { id: "pareja", nombre: "Pareja", principal: true, activa: true, origen: "ia", juego: "mujerA" },
      { id: "yo", nombre: "Uno mismo", principal: false, activa: false, origen: "ia", juego: "hombreA" },
      { id: "desconocidos", nombre: "Desconocidos atractivos de sexo opuesto", principal: false, activa: true, origen: "ia", juego: "mujerB" },
    ],
    explicita: { activa: true, objeto: "su matrimonio", puntos: 7, polaridadOriginal: true, aleatorizarPolaridad: true, pares: PARES_EXPLICITOS },
  });

  /* Rangos admisibles de cada parámetro numérico (única fuente para sliders y normalización). */
  const RANGOS = Object.freeze({
    "estructura.bloquesOrientacion": [0, 2, 1],
    "estructura.bloquesMedida": [1, 6, 1],
    "estructura.repeticionesMedida": [1, 4, 1],
    "estructura.repeticionesOrientacion": [0, 6, 1],
    "estructura.practica": [0, 24, 4],
    "tiempos.primeMs": [17, 600, 1],
    "tiempos.primeOrientMs": [17, 600, 1],
    "tiempos.mascaraMs": [0, 200, 10],
    "tiempos.isiMs": [0, 500, 5],
    "tiempos.itiMs": [200, 3000, 100],
    "tiempos.ventanaMs": [0, 5000, 100],
    "respuesta.umbralErrores": [0, 50, 1],
    "respuesta.tiempoMinMs": [0, 500, 10],
    "respuesta.tiempoMaxMs": [0, 5000, 100],
    "explicita.puntos": [5, 9, 2],
  });

  const PRESETS = {
    mcnulty2013: { nombre: "Adaptación de McNulty et al. (2013)", cambios: {} },
    fazio1995: {
      nombre: "SOA clásico de Fazio et al. (1995): 315 ms + 135 ms",
      cambios: { tiempos: { primeMs: 315, primeOrientMs: 315, isiMs: 135 } },
    },
    demo: {
      nombre: "Demostración breve (≈ 2 min)",
      cambios: {
        estructura: { bloquesOrientacion: 1, bloquesMedida: 1 },
        palabras: { positivas: PALABRAS_POS.slice(0, 4), negativas: PALABRAS_NEG.slice(0, 4) },
        explicita: { activa: false },
      },
    },
  };

  function fusiona(base, extra) {
    for (const k of Object.keys(extra || {})) {
      const v = extra[k];
      if (v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) fusiona(base[k], v);
      else base[k] = clone(v);
    }
    return base;
  }

  function crearConfig(preset = "mcnulty2013") {
    const cfg = fusiona(clone(DEFAULTS), (PRESETS[preset] || PRESETS.mcnulty2013).cambios);
    cfg.preset = PRESETS[preset] ? preset : "mcnulty2013";
    return cfg;
  }

  /* Teclas no admitidas como respuesta: modificadores, navegación, edición y las que usa la propia interfaz (Enter, espacio, Escape). */
  const TECLAS_NO_VALIDAS = new Set(["control", "alt", "altgraph", "shift", "meta", "os", "capslock", "numlock", "scrolllock", "fn", "tab", "escape", "enter", " ", "dead", "process", "unidentified", "contextmenu", "backspace", "delete", "insert", "home", "end", "pageup", "pagedown", "arrowup", "arrowdown", "arrowleft", "arrowright", "pause", "printscreen"]);
  function normalizaTecla(k) {
    const t = String(k == null ? "" : k).slice(0, 12);
    if (!t || TECLAS_NO_VALIDAS.has(t.toLowerCase()) || /^f\d{1,2}$/i.test(t) && t.length > 1) return "";
    return t.length === 1 ? t.toLowerCase() : t;
  }

  /* Normaliza un JSON importado sobre los valores por defecto, descartando claves desconocidas. */
  function normalizaConfig(entrada) {
    const cfg = clone(DEFAULTS);
    if (!entrada || typeof entrada !== "object") return cfg;
    for (const sec of Object.keys(DEFAULTS)) {
      if (!(sec in entrada)) continue;
      const d = DEFAULTS[sec], e = entrada[sec];
      if (Array.isArray(d)) { if (Array.isArray(e)) cfg[sec] = clone(e); }
      else if (d && typeof d === "object") {
        if (e && typeof e === "object") for (const k of Object.keys(d)) if (k in e && typeof e[k] === typeof d[k]) cfg[sec][k] = clone(e[k]);
      } else if (typeof e === typeof d) cfg[sec] = e;
    }
    for (const [k, [mn, mx]] of Object.entries(RANGOS)) {
      const [a, b] = k.split(".");
      const v = Number(cfg[a][b]);
      cfg[a][b] = Math.min(mx, Math.max(mn, Number.isFinite(v) ? Math.round(v) : DEFAULTS[a][b]));
    }
    const ENUMS = { "estructura.aleatorizacion": ["completa", "pasadas", "fija"], "respuesta.asignacion": ["alternar", "positivo-derecha", "positivo-izquierda", "por-codigo"], "respuesta.botones": ["auto", "siempre", "nunca"] };
    for (const [k, vals] of Object.entries(ENUMS)) { const [a, b] = k.split("."); if (!vals.includes(cfg[a][b])) cfg[a][b] = DEFAULTS[a][b]; }
    for (const k of ["teclaIzq", "teclaDer"]) cfg.respuesta[k] = normalizaTecla(cfg.respuesta[k]) || DEFAULTS.respuesta[k];
    if (cfg.respuesta.teclaIzq === cfg.respuesta.teclaDer) { cfg.respuesta.teclaIzq = DEFAULTS.respuesta.teclaIzq; cfg.respuesta.teclaDer = DEFAULTS.respuesta.teclaDer; }
    if (![5, 7, 9].includes(cfg.explicita.puntos)) cfg.explicita.puntos = DEFAULTS.explicita.puntos;
    cfg.estudio.consentimiento = String(cfg.estudio.consentimiento).slice(0, 4000); cfg.estudio.instrucciones = String(cfg.estudio.instrucciones).slice(0, 4000);
    cfg.explicita.objeto = String(cfg.explicita.objeto).slice(0, 80);
    const limpia = a => [...new Set((Array.isArray(a) ? a : []).filter(x => typeof x === "string").map(x => x.normalize("NFC").trim().slice(0, 40)).filter(Boolean))].slice(0, 64);
    cfg.palabras.positivas = limpia(cfg.palabras.positivas); cfg.palabras.negativas = limpia(cfg.palabras.negativas);
    cfg.explicita.pares = (Array.isArray(cfg.explicita.pares) ? cfg.explicita.pares : [])
      .filter(p => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === "string" && x.trim())).map(p => p.map(x => x.trim().slice(0, 40))).slice(0, 40);
    const RESERVADOS = new Set(["__proto__", "constructor", "prototype", "neutro", "hasOwnProperty", "toString", "valueOf"]), vistos = new Set();
    cfg.categorias = (Array.isArray(cfg.categorias) ? cfg.categorias : []).filter(c => c && typeof c === "object").slice(0, 6).map((c, i) => {
      let id = String(c.id || `cat${i + 1}`).replace(/[^\w-]/g, "").slice(0, 24) || `cat${i + 1}`;
      if (RESERVADOS.has(id)) id = `cat${i + 1}`;
      if (vistos.has(id)) { const base = id.slice(0, 20); let n = 2; while (vistos.has(`${base}-${n}`)) n++; id = `${base}-${n}`; }
      vistos.add(id);
      return {
        id, nombre: String(c.nombre || `Categoría ${i + 1}`).slice(0, 60),
        principal: !!(c.principal ?? c.diana), activa: c.activa !== false, origen: ["propio", "ia"].includes(c.origen) ? c.origen : "defecto", juego: PERSONAS[LEGADO[c.juego] || c.juego] ? (LEGADO[c.juego] || c.juego) : "mujerA",
      };
    });
    if (!cfg.categorias.length) cfg.categorias = clone(DEFAULTS.categorias);
    const act = cfg.categorias.filter(c => c.activa), pr = act.filter(c => c.principal);
    if (act.length && pr.length !== 1) { const d = pr[0] || act[0]; cfg.categorias.forEach(c => (c.principal = c === d)); }
    cfg.categorias.filter(c => !c.activa).forEach(c => (c.principal = false));
    return cfg;
  }

  /* ---------- Aleatorización reproducible ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSemilla(s) {
    let h = 2166136261;
    for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function baraja(a, rng) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- Estructura derivada ---------- */
  const activas = cfg => cfg.categorias.filter(c => c.activa);
  const todasPalabras = cfg => [
    ...cfg.palabras.positivas.map(p => ({ palabra: p, val: "pos" })),
    ...cfg.palabras.negativas.map(p => ({ palabra: p, val: "neg" })),
  ];
  function ensayosPorBloque(cfg) {
    const nPal = cfg.palabras.positivas.length + cfg.palabras.negativas.length;
    const nCat = activas(cfg).length;
    return {
      medida: nPal * nCat * cfg.estructura.repeticionesMedida,
      orientacion: nPal * (cfg.estructura.repeticionesOrientacion || nCat),
    };
  }
  function ensayosTotales(cfg) {
    const e = ensayosPorBloque(cfg), s = cfg.estructura;
    return e.medida * s.bloquesMedida + e.orientacion * s.bloquesOrientacion + s.practica;
  }
  function soaMs(cfg, tipo = "medida") {
    const t = cfg.tiempos;
    return (tipo === "orientacion" ? t.primeOrientMs : t.primeMs) + t.mascaraMs + t.isiMs;
  }
  function duracionEstimadaS(cfg, rtMedioMs = 800) {
    const t = cfg.tiempos, e = ensayosPorBloque(cfg), s = cfg.estructura;
    const fijo = t.itiMs + t.mascaraMs + t.isiMs + rtMedioMs;
    return Math.round((e.medida * s.bloquesMedida * (fijo + t.primeMs) +
      e.orientacion * s.bloquesOrientacion * (fijo + t.primeOrientMs) + s.practica * (fijo + t.primeMs)) / 1000);
  }

  const MAX_ENSAYOS = 1200;

  /* ---------- Validación ---------- */
  function valida(cfg, imagenesPropias = {}) {
    const errores = [], avisos = [];
    const cats = activas(cfg);
    if (!cats.length) errores.push("Active al menos una categoría de prime.");
    if (!cats.some(c => c.principal)) errores.push("Elija una categoría principal entre las categorías activas.");
    for (const c of cats) if (c.origen === "propio" && !(imagenesPropias[c.id] || []).length)
      errores.push(`La categoría «${c.nombre}» usa imágenes propias, pero no se ha subido ninguna.`);
    for (const c of cats) if (c.origen === "propio") {
      const n = (imagenesPropias[c.id] || []).length;
      if (n === 1) avisos.push(`La categoría «${c.nombre}» tiene una sola imagen: el mismo estímulo se repetirá en todos sus ensayos.`);
      else if (n > 1 && n < 4) avisos.push(`La categoría «${c.nombre}» tiene solo ${n} imágenes; se recomiendan al menos cuatro (las cuatro posturas de McNulty) para limitar la repetición.`);
    }
    if (!cfg.palabras.positivas.length || !cfg.palabras.negativas.length) errores.push("Se necesita al menos una palabra positiva y una negativa.");
    else if (cfg.palabras.positivas.length !== cfg.palabras.negativas.length) avisos.push("Las listas de palabras positivas y negativas tienen distinta longitud; se pierde el equilibrio entre valencias.");
    const dup = new Set(), todas = [...cfg.palabras.positivas, ...cfg.palabras.negativas].map(p => p.toLowerCase());
    for (const p of todas) { if (dup.has(p)) { errores.push(`La palabra «${p}» aparece repetida.`); break; } dup.add(p); }
    if (!cfg.respuesta.teclaIzq || !cfg.respuesta.teclaDer || cfg.respuesta.teclaIzq === cfg.respuesta.teclaDer) errores.push("Las teclas de respuesta deben ser dos teclas distintas.");
    if (cfg.estructura.bloquesMedida < 1) errores.push("Se necesita al menos un bloque con primes.");
    if (cfg.explicita.activa && cfg.explicita.pares.length < 1) errores.push("La medida explícita necesita al menos un par de adjetivos.");
    const rp = cfg.respuesta;
    if (rp.tiempoMaxMs > 0 && rp.tiempoMaxMs <= rp.tiempoMinMs) errores.push("El límite superior de tiempo de respuesta debe ser mayor que el inferior.");
    if (cfg.tiempos.ventanaMs > 0 && rp.tiempoMinMs >= cfg.tiempos.ventanaMs) errores.push("El límite inferior de tiempo de respuesta debe ser menor que la ventana de respuesta: ningún ensayo sería válido.");
    if (cfg.tiempos.ventanaMs > 0 && rp.tiempoMaxMs > cfg.tiempos.ventanaMs) avisos.push("El límite superior de tiempo de respuesta excede la ventana de respuesta; no tendrá efecto.");
    if (cats.length && cats.some(c => c.principal)) {
      const em = ensayosPorBloque(cfg).medida, porCelda = (em / (cats.length * 2)) * cfg.estructura.bloquesMedida;
      if (porCelda < MIN_VALIDOS_CELDA) avisos.push(`Con esta configuración cada celda del índice recibe ${Math.floor(porCelda)} ensayos: ninguna sesión podrá ser elegible para análisis (mínimo de ${MIN_VALIDOS_CELDA} ensayos válidos por valencia). Es adecuada solo como demostración.`);
      else if (porCelda < MIN_VALIDOS_CELDA / (MIN_COBERTURA_CELDA_PCT / 100)) avisos.push(`Cada celda recibe ${Math.floor(porCelda)} ensayos: el mínimo de ${MIN_VALIDOS_CELDA} válidos exigiría una cobertura superior al ${MIN_COBERTURA_CELDA_PCT} %.`);
    }
    if (ensayosTotales(cfg) > MAX_ENSAYOS) errores.push(`La sesión tiene más de ${MAX_ENSAYOS} ensayos; reduzca bloques, repeticiones, palabras o categorías.`);
    if (cfg.tiempos.primeMs < 17) avisos.push("Un prime inferior a un fotograma (≈ 17 ms a 60 Hz) puede no mostrarse.");
    if (cfg.tiempos.ventanaMs && cfg.tiempos.ventanaMs < 500) avisos.push("Una ventana de respuesta inferior a 500 ms generará muchos tiempos agotados.");
    return { errores, avisos };
  }

  /* ---------- Generación de ensayos ---------- */
  function ciclador(pool, rng) {
    let orden = baraja(pool, rng), i = 0;
    return () => { if (i >= orden.length) { orden = baraja(pool, rng); i = 0; } return orden[i++]; };
  }
  /* Ciclador por identidad: elige primero una persona (ciclo barajado de personas) y después una postura de esa persona
     (ciclo barajado propio). Así cada persona aparece equilibrada y sus posturas rotan sin repetirse hasta agotarse.
     Una categoría con una sola persona (p. ej. la pareja) equivale a rotar sus posturas. */
  function cicladorPersonas(pool, rng) {
    const grupos = new Map();
    for (const m of pool || []) { const k = m.persona || "persona-1"; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(m); }
    const porPersona = new Map([...grupos].map(([k, v]) => [k, ciclador(v, rng)]));
    const quien = ciclador([...grupos.keys()], rng);
    return () => porPersona.get(quien())();
  }

  /* tipo: "medida" | "orientacion" | "practica". imagenes: { catId: [{id,nombre,url}] } */
  function construyeBloque(cfg, tipo, imagenes, rng) {
    const palabras = todasPalabras(cfg), cats = activas(cfg), ale = cfg.estructura.aleatorizacion;
    if (tipo === "orientacion") {
      const reps = cfg.estructura.repeticionesOrientacion || cats.length;
      let pasadas = [];
      for (let r = 0; r < reps; r++) {
        let p = palabras.map(w => ({ tipo, cat: "neutro", catNombre: "Asteriscos", img: null, ...w }));
        if (ale === "pasadas") p = baraja(p, rng);
        pasadas = pasadas.concat(p);
      }
      return ale === "completa" ? baraja(pasadas, rng) : pasadas;
    }
    const reps = tipo === "practica" ? 1 : cfg.estructura.repeticionesMedida;
    const cicl = {};
    for (const c of cats) { cicl[c.id + "|pos"] = cicladorPersonas(imagenes[c.id], rng); cicl[c.id + "|neg"] = cicladorPersonas(imagenes[c.id], rng); }
    let pasadas = [];
    for (let r = 0; r < reps; r++) {
      let p = [];
      for (const c of cats) for (const w of palabras)
        p.push({ tipo, cat: c.id, catNombre: c.nombre, img: cicl[`${c.id}|${w.val}`](), ...w });
      if (ale === "pasadas") p = baraja(p, rng);
      pasadas = pasadas.concat(p);
    }
    if (ale === "completa") pasadas = baraja(pasadas, rng);
    if (tipo === "practica") {
      const n = cfg.estructura.practica, out = [];
      while (out.length < n) out.push(...baraja(pasadas, rng));
      return out.slice(0, n).map(t => ({ ...t, tipo }));
    }
    return pasadas;
  }

  /* Secuencia completa de bloques de una sesión. */
  function construyeSesion(cfg, imagenes, rng) {
    const bloques = [], s = cfg.estructura;
    if (s.practica > 0) bloques.push({ tipo: "practica", ensayos: construyeBloque(cfg, "practica", imagenes, rng) });
    for (let i = 0; i < s.bloquesOrientacion; i++) bloques.push({ tipo: "orientacion", ensayos: construyeBloque(cfg, "orientacion", imagenes, rng) });
    for (let i = 0; i < s.bloquesMedida; i++) bloques.push({ tipo: "medida", ensayos: construyeBloque(cfg, "medida", imagenes, rng) });
    return bloques;
  }

  /* "por-codigo": contrabalanceo exacto sin servidor; el lado positivo depende de la paridad de la parte numérica del
     código de participante (si no hay dígitos, de la paridad de su hash). Con códigos consecutivos resulta 50/50. */
  function ladoPorCodigo(codigo) {
    const d = String(codigo || "").match(/\d+/g);
    const n = d ? Number(d[d.length - 1]) : hashSemilla(String(codigo || ""));
    return Number.isFinite(n) && n % 2 === 0;
  }
  function asignaLados(cfg, rng, codigo) {
    const a = cfg.respuesta.asignacion;
    const posDer = a === "positivo-derecha" ? true : a === "positivo-izquierda" ? false : a === "por-codigo" ? ladoPorCodigo(codigo) : rng() < 0.5;
    return { pos: posDer ? "der" : "izq", neg: posDer ? "izq" : "der" };
  }

  /* ---------- Puntuación ---------- */
  const media = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  const dt = a => { if (a.length < 2) return NaN; const m = media(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };

  /* Cuantil t de Student (bilateral 95 %): tabla exacta para df ≤ 30 e interpolación en 1/df hasta el límite normal. */
  const T975 = [NaN, 12.7062, 4.3027, 3.1824, 2.7764, 2.5706, 2.4469, 2.3646, 2.3060, 2.2622, 2.2281, 2.2010, 2.1788, 2.1604, 2.1448, 2.1314, 2.1199, 2.1098, 2.1009, 2.0930, 2.0860,
    2.0796, 2.0739, 2.0687, 2.0639, 2.0595, 2.0555, 2.0518, 2.0484, 2.0452, 2.0423];
  const T975_COLA = [[30, 2.0423], [40, 2.0211], [60, 2.0003], [120, 1.9799], [Infinity, 1.9600]];
  function t975(df) {
    if (!Number.isFinite(df) || df < 1) return NaN;
    if (df <= 30) { const a = Math.floor(df), f = df - a; return a >= 30 ? T975[30] : T975[a] + f * (T975[a + 1] - T975[a]); }
    for (let k = 1; k < T975_COLA.length; k++) {
      const [d0, t0] = T975_COLA[k - 1], [d1, t1] = T975_COLA[k];
      if (df <= d1) { const x0 = 1 / d0, x1 = d1 === Infinity ? 0 : 1 / d1, x = 1 / df; return t0 + (t1 - t0) * (x0 - x) / (x0 - x1); }
    }
    return 1.96;
  }

  /* Clasificación única de un ensayo respecto del índice: mismo criterio para UI, resumen y exportación. */
  function clasificaEnsayo(t, r) {
    if (!t.respondido) return t.agotado ? "tiempo_agotado" : "sin_respuesta";
    if (!Number.isFinite(t.rt) || t.rt <= 0) return "tiempo_invalido";
    if (r.soloAciertos && !t.acierto) return "error";
    if (r.tiempoMinMs > 0 && t.rt < r.tiempoMinMs) return "anticipado";
    if (r.tiempoMaxMs > 0 && t.rt > r.tiempoMaxMs) return "demasiado_lento";
    return "";
  }
  const mediana = a => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const MIN_VALIDOS_CELDA = 8;
  /* Cobertura mínima de cada celda del estimando (criterio provisional de ingeniería, no norma psicométrica; ajustable tras el piloto). */
  const MIN_COBERTURA_CELDA_PCT = 75;
  const celdaOk = (n, esperados) => n >= MIN_VALIDOS_CELDA && (!esperados || (100 * n) / esperados >= MIN_COBERTURA_CELDA_PCT);
  /* «investigacion_propias» solo si todas las categorías activas usan imágenes subidas por el investigador; en otro caso la sesión es de demostración o de estímulos de prueba. */
  const datasetTipo = cfg => cfg.categorias.filter(c => c.activa).every(c => c.origen === "propio") ? "investigacion_propias" : "demo_o_prueba";
  const origenPropio = (cfg, cat) => { const c = cfg.categorias.find(x => x.id === cat); return !!c && c.origen === "propio"; };
  /* Criterios de calidad temporal fijados a priori (ingeniería, no norma publicada): desviación del prime > 1,5 fotogramas (mínimo 20 ms) en más del 5 % de los ensayos de medida. */
  const TOL_FOTOGRAMAS = 1.5, MAX_PCT_FUERA_TOLERANCIA = 5;

  function indice(ts, r) {
    const ok = t => clasificaEnsayo(t, r) === "";
    const neg = ts.filter(t => t.val === "neg" && ok(t)).map(t => t.rt);
    const pos = ts.filter(t => t.val === "pos" && ok(t)).map(t => t.rt);
    const vN = dt(neg) ** 2, vP = dt(pos) ** 2;
    const se = Math.sqrt(vN / neg.length + vP / pos.length);
    const df = (vN / neg.length + vP / pos.length) ** 2 / ((vN / neg.length) ** 2 / (neg.length - 1) + (vP / pos.length) ** 2 / (pos.length - 1));
    const ic = Number.isFinite(se) && se > 0 && Number.isFinite(df) ? t975(df) * se : NaN;
    return { trNeg: media(neg), trPos: media(pos), nNeg: neg.length, nPos: pos.length, indice: media(neg) - media(pos),
      sdNeg: dt(neg), sdPos: dt(pos), se, ic95: ic, seNeg: Math.sqrt(vN / neg.length), sePos: Math.sqrt(vP / pos.length) };
  }

  /* MP4-35: puntúa solo si hay exactamente una respuesta por par (si se conoce el número de pares), sin ítems repetidos y con valores enteros dentro de la escala. */
  function puntuaExplicita(exp, puntos, nPares) {
    if (!exp || !Array.isArray(exp.respuestas) || !exp.respuestas.length) return NaN;
    const rs = exp.respuestas;
    if (Number.isFinite(nPares) && rs.length !== nPares) return NaN;
    if (new Set(rs.map(x => x && x.item)).size !== rs.length && rs.every(x => x && x.item !== undefined)) return NaN;
    if (!rs.every(x => x && Number.isInteger(x.valor) && x.valor >= 1 && x.valor <= puntos)) return NaN;
    return media(rs.map(x => (x.invertido ? puntos + 1 - x.valor : x.valor)));
  }

  function resume(s) {
    const r = s.cfg.respuesta;
    const ts = s.trials.filter(t => t.tipo !== "practica");
    const crit = ts.filter(t => t.tipo === "medida"), ori = ts.filter(t => t.tipo === "orientacion");
    const porCategoria = {};
    /* MP4-27: los ensayos previstos salen del protocolo congelado (palabras × repeticiones × bloques), no de lo observado. */
    const prevNeg = s.cfg.palabras.negativas.length * s.cfg.estructura.repeticionesMedida * s.cfg.estructura.bloquesMedida;
    const prevPos = s.cfg.palabras.positivas.length * s.cfg.estructura.repeticionesMedida * s.cfg.estructura.bloquesMedida;
    const activasCfg = s.cfg.categorias.filter(c => c.activa);
    for (const c of activasCfg) {
      const tc = crit.filter(t => t.cat === c.id);
      porCategoria[c.id] = { id: c.id, nombre: c.nombre, principal: c.principal, ...indice(tc, r), esperadosNeg: prevNeg, esperadosPos: prevPos };
    }
    const errores = ts.filter(t => !t.acierto).length;
    const tasaErrores = ts.length ? (100 * errores) / ts.length : NaN;
    const excluido = r.umbralErrores > 0 && tasaErrores >= r.umbralErrores;
    const principal = Object.values(porCategoria).find(c => c.principal) || null;
    const rtOk = ts.filter(t => clasificaEnsayo(t, r) === "").map(t => t.rt);
    const motivos = {};
    for (const t of ts) { const m = clasificaEnsayo(t, r); if (m) motivos[m] = (motivos[m] || 0) + 1; }
    const elegibilidad = [];
    if (!s.completa) elegibilidad.push("sesión incompleta");
    if (excluido) elegibilidad.push(`errores ≥ ${r.umbralErrores} %`);
    if (!principal || !Number.isFinite(principal.indice)) elegibilidad.push("sin índice principal");
    else if (Math.min(principal.nNeg, principal.nPos) < MIN_VALIDOS_CELDA) elegibilidad.push(`menos de ${MIN_VALIDOS_CELDA} ensayos válidos por valencia`);
    else if (!celdaOk(principal.nNeg, principal.esperadosNeg) || !celdaOk(principal.nPos, principal.esperadosPos))
      elegibilidad.push(`cobertura inferior al ${MIN_COBERTURA_CELDA_PCT} % de los ensayos previstos en una celda del índice principal`);
    const prevMedida = (prevNeg + prevPos) * activasCfg.length;
    if (s.completa && crit.length !== prevMedida) elegibilidad.push(`recuento de ensayos de medida (${crit.length}) distinto del previsto (${prevMedida})`);
    const ids = ts.map(t => t.global).filter(Number.isFinite);
    if (new Set(ids).size !== ids.length) elegibilidad.push("identificadores de ensayo duplicados");
    const reales = crit.map(t => t.primeMsReal).filter(Number.isFinite);
    const sinTiempo = crit.length - reales.length;
    const p = s.refrescoMs || 16.7;
    const tol = Math.max(TOL_FOTOGRAMAS * p, 20), fuera = reales.length ? (100 * reales.filter(x => Math.abs(x - s.cfg.tiempos.primeMs) > tol).length) / reales.length : 0;
    if (s.refrescoFiable !== true) elegibilidad.push("refresco de pantalla no verificado o inestable");
    if (sinTiempo > 0) elegibilidad.push(`${sinTiempo} ensayo(s) de medida sin tiempos de presentación registrados`);
    if (fuera > MAX_PCT_FUERA_TOLERANCIA) elegibilidad.push(`temporización del prime fuera de tolerancia en el ${Math.round(fuera)} % de los ensayos`);
    if ((s.interrupciones || []).length) elegibilidad.push(`${s.interrupciones.length} interrupción(es) durante la tarea`);
    if (new Set(s.vias || []).size > 1) elegibilidad.push("mezcla de modalidades de respuesta");
    if (s.cambiosTamano > 0) elegibilidad.push(`${s.cambiosTamano} cambio(s) de tamaño de la ventana durante un ensayo`);
    return {
      porCategoria, principal, orientacion: indice(ori, r), nEnsayos: ts.length, errores, tasaErrores, excluido,
      trMedio: media(rtOk), trMediana: mediana(rtOk), nValidos: rtOk.length, motivos, elegible: !elegibilidad.length, motivoNoElegible: elegibilidad.join("; "),
      agotados: ts.filter(t => t.agotado).length, anticipados: ts.filter(t => t.respondido && Number.isFinite(t.rt) && r.tiempoMinMs > 0 && t.rt < r.tiempoMinMs).length,
      erroresRespuesta: ts.filter(t => t.respondido && !t.acierto).length, omisiones: ts.filter(t => !t.respondido).length,
      tiempoFueraDeTolerancia: fuera, ensayosSinTiempo: sinTiempo, datasetTipo: datasetTipo(s.cfg),
      explicita: puntuaExplicita(s.explicita, s.cfg.explicita.puntos, s.cfg.explicita.pares.length),
      temporizacion: {
        medianaPrimeMs: mediana(reales),
        dentroDeUnFotograma: reales.length ? (100 * reales.filter(x => Math.abs(x - s.cfg.tiempos.primeMs) <= p).length) / reales.length : NaN,
      },
    };
  }

  /* ---------- CSV ---------- */
  function celda(v) {
    if (v === null || v === undefined || (typeof v === "number" && !Number.isFinite(v))) return "";
    let s = typeof v === "number" ? String(Math.round(v * 1000) / 1000) : String(v);
    if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = "'" + s;
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  const fila = a => a.map(celda).join(",");

  /* Las exportaciones analíticas no llevan los nombres de las personas fotografiadas: las categorías con imágenes propias se seudonimizan por orden de aparición. */
  function seudonimosPersonas(s) {
    const m = {}; let n = 0;
    for (const t of s.trials) if (t.img && t.img.persona && origenPropio(s.cfg, t.cat) && !(t.cat + "|" + t.img.persona in m)) m[t.cat + "|" + t.img.persona] = `persona_${++n}`;
    return m;
  }
  const personaExport = (s, t, ps) => origenPropio(s.cfg, t.cat) ? (ps[t.cat + "|" + (t.img.persona || "")] || "") : (t.img.persona || "");
  function csvEnsayos(sesiones) {
    const cab = ["sesion_id", "participante", "fecha_iso", "ensayo_global", "bloque", "tipo_bloque", "ensayo_en_bloque", "categoria_prime", "persona_prime", "postura_prime", "imagen_id", "imagen_prime",
      "palabra", "valencia", "lado_correcto", "lado_respondido", "via", "acierto", "tr_ms", "tiempo_agotado", "prime_ms_solicitado", "prime_ms_real",
      "mascara_ms_real", "isi_ms_real", "soa_ms_real", "lado_positivo", "semilla", "respondido", "incluido_en_indice", "motivo_exclusion", "dataset_tipo", "sesion_elegible", "pulsaciones_previas", "respuesta_tardia_ms", "valido_rt"];
    const f = [fila(cab)];
    for (const s of sesiones) { const elegible = resume(s).elegible ? 1 : 0, dt = datasetTipo(s.cfg), ps = seudonimosPersonas(s); s.trials.forEach(t => f.push(fila([
      s.id, s.participante, s.inicio, t.global, t.bloque, t.tipo, t.n, t.cat, t.img ? personaExport(s, t, ps) : "", t.img ? (t.img.postura || "") : "", t.img ? t.img.id : "", t.img ? (origenPropio(s.cfg, t.cat) ? "foto_propia" : t.img.nombre) : "asteriscos", t.palabra,
      t.val === "pos" ? "positiva" : "negativa", t.ladoCorrecto, t.ladoRespondido, t.via, t.acierto ? 1 : 0, t.rt, t.agotado ? 1 : 0,
      t.primeMsSolicitado, t.primeMsReal, t.mascaraMsReal, t.isiMsReal, t.soaMsReal, s.lados && s.lados.pos, s.semilla,
      t.respondido ? 1 : 0, t.tipo === "medida" && elegible && !clasificaEnsayo(t, s.cfg.respuesta) ? 1 : 0, t.tipo === "practica" ? "practica" : clasificaEnsayo(t, s.cfg.respuesta), dt, elegible, t.pulsacionesPrevias ?? "", t.rtTardio ?? "", t.tipo === "practica" ? "" : (clasificaEnsayo(t, s.cfg.respuesta) ? 0 : 1)]))); }
    return "﻿" + f.join("\r\n") + "\r\n";
  }

  function csvResumen(sesiones) {
    const res = sesiones.map(s => ({ s, r: resume(s) }));
    const idsCat = [...new Set(sesiones.flatMap(s => s.cfg.categorias.filter(c => c.activa).map(c => c.id)))];
    const cab = ["sesion_id", "participante", "fecha_iso", "completa", "elegible_analisis", "motivo_no_elegible", "excluido_por_errores", "tasa_errores_pct", "n_anticipados", "n_errores_respuesta", "n_omisiones", "n_interrupciones", "indice_orientacion_ms", "orientacion_tr_neg_ms", "orientacion_tr_pos_ms",
      ...idsCat.flatMap(id => [`${id}_tr_neg_ms`, `${id}_tr_pos_ms`, `${id}_indice_ms`, `${id}_n_neg`, `${id}_n_pos`, `${id}_n_previstos_neg`, `${id}_n_previstos_pos`]),
      ...idsCat.map(id => `contraste_principal_menos_${id}_ms`),
      "indice_principal_ms", "indice_principal_ic95_ms", "explicita_media", "prime_mediana_ms", "prime_dentro_1_fotograma_pct", "refresco_hz", "refresco_fiable", "navegador", "vias", "tactil", "semilla", "lado_positivo", "cambios_tamano", "pantalla_px", "dpr", "pantalla_completa", "esquema", "version_app", "protocolo_sha256", "consentimiento_sha256", "consentimiento_momento", "dataset_tipo", "n_ensayos_medida_sin_tiempo", "indice_principal_analitico_ms"];
    const f = [fila(cab)];
    for (const { s, r } of res) {
      f.push(fila([s.id, s.participante, s.inicio, s.completa ? 1 : 0, r.elegible ? 1 : 0, r.motivoNoElegible, r.excluido ? 1 : 0, r.tasaErrores, r.anticipados, r.erroresRespuesta, r.omisiones, (s.interrupciones || []).length, r.orientacion.indice, r.orientacion.trNeg, r.orientacion.trPos,
        ...idsCat.flatMap(id => { const c = r.porCategoria[id]; return c ? [c.trNeg, c.trPos, c.indice, c.nNeg, c.nPos, c.esperadosNeg, c.esperadosPos] : ["", "", "", "", "", "", ""]; }),
        ...idsCat.map(id => { const c = r.porCategoria[id]; return r.elegible && r.principal && c && c !== r.principal && celdaOk(c.nNeg, c.esperadosNeg) && celdaOk(c.nPos, c.esperadosPos) && celdaOk(r.principal.nNeg, r.principal.esperadosNeg) && celdaOk(r.principal.nPos, r.principal.esperadosPos) ? r.principal.indice - c.indice : ""; }),
        r.principal ? r.principal.indice : "", r.principal ? r.principal.ic95 : "", r.explicita, r.temporizacion.medianaPrimeMs, r.temporizacion.dentroDeUnFotograma,
        s.refrescoMs ? 1000 / s.refrescoMs : "", s.refrescoFiable === true ? 1 : s.refrescoFiable === false ? 0 : "", s.agente || "", (s.vias || []).join("|"), s.tactil ? 1 : 0, s.semilla, s.lados && s.lados.pos,
        s.cambiosTamano || 0, s.pantalla ? `${s.pantalla.w}x${s.pantalla.h}` : "", s.pantalla ? s.pantalla.dpr : "", s.pantalla ? (s.pantalla.completa ? 1 : 0) : "",
        s.esquema || "", s.versionApp || "", s.protocoloSha256 || "", (s.consentimiento && s.consentimiento.sha256) || "", (s.consentimiento && s.consentimiento.momento) || "", r.datasetTipo, r.ensayosSinTiempo, r.elegible && r.principal ? r.principal.indice : ""]));
    }
    return "﻿" + f.join("\r\n") + "\r\n";
  }

  /* Intentos interrumpidos: un registro por interrupción, con la fase en que ocurrió y si el prime pudo verse. */
  function csvInterrupciones(sesiones) {
    const f = [fila(["sesion_id", "participante", "ensayo_global_previo", "bloque", "fase", "motivo", "prime_visto", "momento_iso"])];
    for (const s of sesiones) for (const x of s.interrupciones || []) f.push(fila([s.id, s.participante, x.ensayo, x.bloque, x.fase, x.motivo, x.prime_visto ? 1 : 0, x.momento]));
    return "﻿" + f.join("\r\n") + "\r\n";
  }

  /* Paquete canónico: un registro por sesión con configuración efectiva, hashes, todos los ensayos e interrupciones (sin nombres ni URL de imagen). */
  const ps_ = (() => { let c = null, k = null; return s => (k === s ? c : (k = s, c = seudonimosPersonas(s))); })();
  const elegibleSes = (() => { let k = null, v = false; return s => (k === s ? v : (k = s, v = resume(s).elegible)); })();
  function paqueteJson(sesiones, meta = {}) {
    const lim = v => (typeof v === "number" && !Number.isFinite(v) ? null : v);
    const ses = sesiones.map(s => ({
      id: s.id, participante: s.participante, inicio: s.inicio, fin: s.fin || null, completa: !!s.completa, recuperada: !!s.recuperada, esquema: s.esquema || null, version_app: s.versionApp || null,
      protocolo_sha256: s.protocoloSha256 || null, consentimiento: s.consentimiento || null, semilla: s.semilla, lados: s.lados, cfg: s.cfg,
      dispositivo: { pantalla: s.pantalla || null, cambiosTamano: s.cambiosTamano || 0, refrescoMs: s.refrescoMs || null, refrescoFiable: s.refrescoFiable === true ? true : s.refrescoFiable === false ? false : null, refrescoDetalle: s.refrescoDetalle || null, tactil: !!s.tactil, vias: s.vias || [], agente: s.agente || "" },
      interrupciones: s.interrupciones || [], explicita: s.explicita || null,
      dataset_tipo: datasetTipo(s.cfg),
      ensayos: s.trials.map((t, i, arr) => ({ ...t, incluido_en_estimando: t.tipo === "medida" && elegibleSes(s) && !clasificaEnsayo(t, s.cfg.respuesta), img: t.img ? { id: t.img.id, persona: personaExport(s, t, ps_(s)) || null, postura: t.img.postura || null } : null, clasificacion: t.tipo === "practica" ? "practica" : clasificaEnsayo(t, s.cfg.respuesta) || "incluido" })),
      resumen: resume(s),
    }));
    return JSON.stringify({ app: "mediaPriming", esquema: 2, exportado: new Date().toISOString(), ...meta, sesiones: ses }, (k, v) => lim(v), 1);
  }

  /* ---------- Fidelidad con el estudio de referencia ---------- */
  const mismaLista = cfg => JSON.stringify([cfg.palabras.positivas, cfg.palabras.negativas]) === JSON.stringify([PALABRAS_POS, PALABRAS_NEG]);
  function fidelidad(cfg, imagenesPropias = {}) {
    const e = ensayosPorBloque(cfg), s = cfg.estructura, t = cfg.tiempos, r = cfg.respuesta;
    const cats = activas(cfg), aleat = s.aleatorizacion !== "fija";
    const propias = cats.filter(c => c.origen === "propio").length;
    const filas = [
      ["Bloque de orientación (asteriscos)", "1 bloque con prime neutro (protocolo del laboratorio; no consta en el artículo)", `${s.bloquesOrientacion} bloque(s)`, s.bloquesOrientacion === 1],
      ["Bloques con primes fotográficos", "2 bloques (protocolo del laboratorio; no consta en el artículo)", `${s.bloquesMedida} bloque(s)`, s.bloquesMedida === 2],
      ["Ensayos por bloque", "No se especifica en el artículo; el laboratorio (McNulty et al., 2014) emplea 48 por bloque con tres categorías (con dos categorías activas, 32: adaptación)", `${e.orientacion} (orientación) · ${e.medida} (primes)`, null],
      ["Palabras por bloque", "8 positivas + 8 negativas (protocolo del laboratorio; no consta en el artículo)", `${cfg.palabras.positivas.length} + ${cfg.palabras.negativas.length}`, cfg.palabras.positivas.length === 8 && cfg.palabras.negativas.length === 8],
      ["Categorías de prime", "Fotografías de la pareja y de «diversos individuos de control». El artículo no menciona imágenes de uno mismo", `${cats.map(c => c.nombre).join(" · ")}`, null],
      ["Imágenes por categoría", "La pareja como una sola persona en cuatro posturas (rostro frontal, de perfil, de pie y sentada); controles comparables", propias ? `${propias} categoría(s) con imágenes propias` : "Imágenes de prueba o siluetas, 4 orientaciones", null],
      ["Duración del prime fotográfico", "300 ms", `${t.primeMs} ms`, t.primeMs === 300],
      ["Duración del prime neutro", "315 ms (protocolo del laboratorio; no consta en el artículo)", `${t.primeOrientMs} ms`, t.primeOrientMs === 315],
      ["Máscara posterior al prime", "No se describe", t.mascaraMs ? `${t.mascaraMs} ms` : "Sin máscara", t.mascaraMs === 0],
      ["Orden de presentación", "Aleatorio", s.aleatorizacion === "fija" ? "Orden fijo" : "Aleatorio", aleat],
      ["Respuesta", "Tecla designada: positiva o negativa, lo más rápido posible", `Teclas ${r.teclaIzq.toUpperCase()} / ${r.teclaDer.toUpperCase()}`, null],
      ["Índice de actitud automática", "TR negativas − TR positivas tras la pareja", "TR negativas − TR positivas tras la categoría principal (prime que se destaca)", true],
      ["Exclusión por errores", "≥ 20 % de los ensayos (protocolo del laboratorio; no consta en el artículo)", r.umbralErrores ? `≥ ${r.umbralErrores} %` : "Sin exclusión", r.umbralErrores === 20],
      ["Medida explícita", "Diferencial semántico de 15 pares de adjetivos", cfg.explicita.activa ? `${cfg.explicita.pares.length} pares` : "Desactivada", cfg.explicita.activa && cfg.explicita.pares.length === 15],
      ["Respuestas anticipadas", "No se especifica", r.tiempoMinMs ? `Se descartan las inferiores a ${r.tiempoMinMs} ms` : "No se descartan", null],
      ["Intervalo prime-palabra (ISI)", "No se especifica", `${t.isiMs} ms (SOA ${soaMs(cfg)} ms)`, null],
      ["Intervalo entre ensayos y ventana de respuesta", "No se especifican", `${t.itiMs} ms · ${t.ventanaMs || "sin límite"} ms`, null],
      ["Lista de palabras", "No se publica", mismaLista(cfg) ? "8 + 8 palabras españolas seleccionadas con normas de valencia y activación (Stadthagen-González et al., 2017)" : "Lista editada por el investigador: sin respaldo normativo declarado", null],
    ];
    return filas.map(([parametro, referencia, actual, ok]) => ({ parametro, referencia, actual, estado: ok === null ? "libre" : ok ? "coincide" : "difiere" }));
  }

  const API = {
    ORIENTACIONES, PERSONAS, POLARIDAD_ORIGINAL, DEFAULTS, PRESETS, crearConfig, normalizaConfig, clone, imagenesPorDefecto, mulberry32, hashSemilla, baraja,
    activas, ensayosPorBloque, ensayosTotales, soaMs, duracionEstimadaS, valida, construyeBloque, construyeSesion, cicladorPersonas, asignaLados, ladoPorCodigo,
    RANGOS, TOL_FOTOGRAMAS, MAX_PCT_FUERA_TOLERANCIA, MAX_ENSAYOS, normalizaTecla, t975, clasificaEnsayo, mediana, MIN_VALIDOS_CELDA, MIN_COBERTURA_CELDA_PCT, celdaOk, datasetTipo, indice, resume, csvEnsayos, csvResumen, csvInterrupciones, paqueteJson, fidelidad, puntuaExplicita, media,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.Motor = Object.freeze(API);
})(typeof globalThis !== "undefined" ? globalThis : this);
