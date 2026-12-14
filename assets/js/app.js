/* mediaPriming · interfaz, ejecución de la tarea y resultados. Sin dependencias ni red. */
(function () {
  "use strict";
  const M = globalThis.Motor;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
  const signo = (n, d = 0) => (Number.isFinite(n) ? (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n), d) : "—");

  let cfg = M.crearConfig();
  let consentVisto = null;
  const propias = {};            // { catId: [{id, nombre, url}] } — solo en memoria
  /* Copia local en IndexedDB: se escribe tras cada ensayo (en la fijación del siguiente, fuera de la ventana de medida). No equivale a un envío a un receptor: solo protege frente a recargas o cierres. */
  const Almacen = (() => {
    const abre = () => new Promise((ok, mal) => { if (!globalThis.indexedDB) return mal(new Error("sin IndexedDB")); const r = indexedDB.open("mediaPriming", 1); r.onupgradeneeded = () => r.result.createObjectStore("sesiones", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
    const tx = async (modo, f) => { const db = await abre(); return new Promise((ok, mal) => { const t = db.transaction("sesiones", modo), r = f(t.objectStore("sesiones")); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { db.close(); mal(t.error); }; }); };
    let cola = Promise.resolve();
    const plano = s => structuredClone({ ...s, trials: s.trials.map(t => ({ ...t, img: t.img ? { id: t.img.id, persona: t.img.persona, postura: t.img.postura, nombre: "" } : t.img })) });
    return {
      guarda: s => { try { const copia = plano(s); cola = cola.then(() => tx("readwrite", st => st.put(copia))).then(() => { estadoLocal.ok = true; }, () => { estadoLocal.ok = false; }); return cola; } catch { estadoLocal.ok = false; return Promise.resolve(); } },
      lista: () => tx("readonly", st => st.getAll()).catch(() => []),
      vacia: () => { const p = cola.then(() => tx("readwrite", st => st.clear())).then(() => true, () => false); cola = p.then(() => {}); return p; },
    };
  })();
  const estadoLocal = { ok: null };
  const sesiones = [];           // sesiones de esta pestaña
  let ejecutando = false, sinGuardar = false, refrescoMs = 1000 / 60, refrescoFiable = null, refrescoDetalle = null, consentMomento = null; // refrescoFiable: null = sin medir

  /* ================= Configuración: enlace con el formulario ================= */
  const get = (o, p) => p.split(".").reduce((x, k) => x[k], o);
  function set(o, p, v) { const ks = p.split("."); const u = ks.pop(); ks.reduce((x, k) => x[k], o)[u] = v; }
  const R = M.RANGOS;

  /* Textos de cada slider: qué decide, qué hizo McNulty y por qué ese rango. */
  const SLIDERS = {
    "estructura.bloquesOrientacion": { t: "Bloques de orientación (asteriscos)", u: "", cero: "Ninguno",
      ref: { v: 1, txt: "1 bloque, con una fila de asteriscos como prime neutro." },
      why: "Familiariza con la tarea y mide la velocidad de cada persona sin imágenes; esa velocidad sirve de punto de partida para el índice. Más de 2 bloques apenas aportan y cansan. 0 = sin este bloque." },
    "estructura.bloquesMedida": { t: "Bloques con imágenes (primes)", u: "",
      ref: { v: 2, txt: "2 bloques de 48 ensayos." },
      why: "Cada bloque presenta cada palabra una vez con cada categoría de imagen. Más bloques dan más ensayos por celda (con 2 bloques, 16 por categoría y valencia): el índice es más fiable, pero la sesión es más larga y cansa. Rango razonable: de 1 a 6." },
    "estructura.repeticionesMedida": { t: "Repeticiones por bloque", u: "×",
      ref: { v: 1, txt: "Cada combinación palabra-imagen aparece 1 vez por bloque." },
      why: "Cuántas veces se repite cada combinación dentro de un mismo bloque. Repetir las mismas palabras favorece la memoria de las respuestas: suele ser mejor añadir bloques que subir este valor." },
    "estructura.repeticionesOrientacion": { t: "Repeticiones de cada palabra en orientación", u: "×", cero: "Automático",
      ref: { v: 0, txt: "Automático: 3 repeticiones (= nº de categorías), 48 ensayos." },
      why: "Con «Automático» el bloque de orientación tiene tantos ensayos como los bloques con imágenes, como en el estudio. Súbalo solo si quiere un calentamiento más largo." },
    "estructura.practica": { t: "Ensayos de práctica", u: "ensayos", cero: "Sin práctica",
      ref: { v: 0, txt: "El estudio no describe una práctica aparte: el bloque de orientación hace de calentamiento.", libre: true },
      why: "Ensayos de prueba que no se analizan. Añádalos si su público no está familiarizado con las tareas de tiempo de reacción (alumnado, personas mayores). De 0 a 24, de 4 en 4." },
    "tiempos.primeMs": { t: "Duración del prime", u: "ms",
      ref: { v: 300, txt: "300 ms: imagen visible, pero tan breve que activa la actitud sin que la persona la delibere." },
      why: "Entre 17 y 50 ms (con máscara) el prime se considera subliminal; entre 100 y 500 ms es visible pero breve y capta la evaluación automática. A partir de unos 500 ms deja tiempo para reflexionar y el efecto se debilita. Con 300 ms replica el estudio." },
    "tiempos.primeOrientMs": { t: "Duración de los asteriscos (orientación)", u: "ms",
      ref: { v: 315, txt: "315 ms, cercano al prime fotográfico para mantener el mismo ritmo." },
      why: "Tiempo que se ve la fila de asteriscos antes de cada palabra en el bloque de orientación. Conviene que sea parecido a la duración del prime para que ambos tipos de bloque tengan el mismo ritmo." },
    "tiempos.mascaraMs": { t: "Máscara tras el prime", u: "ms", cero: "Sin máscara",
      ref: { v: 0, txt: "El estudio no describe máscara.", libre: true },
      why: "Un patrón en damero que borra la huella visual de la imagen. Solo es necesaria si usa primes subliminales (por debajo de unos 50 ms). Con 300 ms déjela en 0 para no alterar el SOA." },
    "tiempos.isiMs": { t: "Pantalla en blanco entre prime y palabra (ISI)", u: "ms", cero: "Sin intervalo",
      ref: { v: 0, txt: "No se especifica en el artículo; con 0 el SOA coincide con los 300 ms del prime. Fazio et al. (1995) usaron 135 ms (SOA 450 ms).", libre: true },
      why: "Un intervalo breve (≲ 150 ms) mantiene el SOA en el rango de la activación automática; intervalos largos (≳ 1 s) permiten estrategias conscientes y el priming desaparece. Súbalo solo si quiere un SOA mayor." },
    "tiempos.itiMs": { t: "Pausa con cruz de fijación entre ensayos", u: "ms",
      ref: { v: 1000, txt: "No se especifica en el artículo; 1000 ms es un valor habitual.", libre: true },
      why: "Tiempo con una cruz «+» antes de cada imagen. Muy corto, y la respuesta anterior se solapa con el nuevo ensayo; muy largo, y la sesión se alarga y aburre. De 200 ms a 3 s." },
    "tiempos.ventanaMs": { t: "Tiempo máximo para responder", u: "ms", cero: "Sin límite",
      ref: { v: 3000, txt: "No se especifica en el artículo; 2000–3000 ms es lo habitual.", libre: true },
      why: "Pasado ese tiempo el ensayo se anota como «tiempo agotado» (cuenta como error). Un límite evita respuestas deliberadas y sesiones lentas; con «Sin límite» la palabra espera la respuesta. Ajústelo según la población: más holgado para personas mayores." },
    "respuesta.umbralErrores": { t: "Excluir sesiones con errores a partir de", u: "%", cero: "No excluir",
      ref: { v: 20, txt: "20 %: se excluyen las sesiones con errores en 20 % o más de los ensayos." },
      why: "Muchos errores indican que la persona no atendió o respondió al azar, y entonces el tiempo de reacción no mide actitud. 0 desactiva la exclusión." },
    "respuesta.tiempoMinMs": { t: "Descartar respuestas más rápidas de", u: "ms", cero: "No descartar",
      ref: { v: 0, txt: "No se especifica en el artículo. Por defecto se descartan las inferiores a 150 ms (decisión de ingeniería de esta aplicación, sin referencia bibliográfica verificada).", libre: true },
      why: "Una respuesta casi inmediata a la palabra no puede basarse en haberla leído: es una anticipación. El umbral de 150 ms es un criterio de esta aplicación, no una norma publicada; fíjelo antes de recoger datos y aplíquelo igual a todas las personas. 0 desactiva el descarte." },
    "respuesta.tiempoMaxMs": { t: "Descartar respuestas más lentas de", u: "ms", cero: "No descartar",
      ref: { v: 0, txt: "No se especifica en el artículo. Por defecto no se descarta ninguna por lentitud.", libre: true },
      why: "Las respuestas muy lentas pueden deberse a distracciones. No hay un valor único establecido: si activa un límite, decídalo antes de ver los datos y aplíquelo por igual a todas las personas; la ventana de respuesta ya limita el máximo." },
    "explicita.puntos": { t: "Puntos de la escala explícita", u: "puntos",
      ref: { v: 7, txt: "Material suplementario de McNulty et al. (2013): escalas de 7 puntos entre quince pares de adjetivos opuestos (puntuación 15–105; α = .89 en maridos y .91 en esposas).", libre: false },
      why: "5 puntos simplifican la respuesta; 9 añaden matiz a costa de tiempo. 7 es el valor del estudio original; modificarlo se aparta de él." },
  };
  const fmtSlider = (k, v) => { const sp = SLIDERS[k]; return v === 0 && sp.cero ? sp.cero : `${v}${sp.u === "%" ? " %" : sp.u ? " " + sp.u : ""}`; };

  function construyeSliders() {
    $$("[data-slider]").forEach(host => {
      const k = host.dataset.slider, sp = SLIDERS[k], [mn, mx, st] = R[k], id = "sl-" + k.replace(/\./g, "-");
      host.innerHTML = `<div class="sl-top"><label for="${id}">${esc(sp.t)}</label><output id="${id}-o" for="${id}"></output><input type="number" class="sl-num" id="${id}-n" min="${mn}" max="${mx}" step="${st}" aria-label="${esc(sp.t)}: valor exacto"></div>
        <div class="sl-track"><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}" data-k="${k}" data-t="int" aria-describedby="${id}-w"></div>
        <div class="sl-esc" aria-hidden="true"><span>${esc(fmtSlider(k, mn))}</span><span>${esc(fmtSlider(k, mx))}</span></div>
        <div class="sl-estudio"><span>${sp.ref.libre ? "" : "En McNulty: "}${esc(sp.ref.txt)}</span></div>
        <p class="sl-why" id="${id}-w">${esc(sp.why)}</p>`;
    });
  }
  document.addEventListener("change", e => { // valor exacto escrito en el campo numérico: se ajusta al paso y al rango del control
    const n = e.target.closest && e.target.closest("input.sl-num"); if (!n) return;
    const sl = $("#" + n.id.replace(/-n$/, "")), [mn, mx, st] = R[sl.dataset.k];
    const v = Math.min(mx, Math.max(mn, Math.round((Number(n.value) - mn) / st) * st + mn));
    sl.value = Number.isFinite(v) ? v : sl.value; n.value = sl.value; sl.dispatchEvent(new Event("input", { bubbles: true }));
  });
  function sincSlider(el) {
    const k = el.dataset.k, [mn, mx] = R[k], v = +el.value, r = (v - mn) / (mx - mn);
    el.style.setProperty("--p", `calc(12px + (100% - 24px) * ${r})`);
    const txt = fmtSlider(k, v);
    $("#" + el.id + "-o").textContent = txt; el.setAttribute("aria-valuetext", txt);
    const num = $("#" + el.id + "-n"); if (num && document.activeElement !== num) num.value = v;
  }

  function leeCampo(el) {
    const t = el.dataset.t;
    if (t === "bool") return el.checked;
    if (t === "int") { const n = parseInt(el.value, 10); return Number.isFinite(n) ? n : 0; }
    if (t === "lines") return el.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (t === "pares") return el.value.split(/\r?\n/).map(l => l.split("|").map(s => s.trim())).filter(p => p.length === 2 && p[0] && p[1]);
    return el.value;
  }
  function escribeCampo(el, v) {
    const t = el.dataset.t;
    if (t === "bool") el.checked = !!v;
    else if (t === "lines") el.value = v.join("\n");
    else if (t === "pares") el.value = v.map(p => p.join(" | ")).join("\n");
    else el.value = v;
    if (el.type === "range") sincSlider(el);
  }
  const DESC_PRESET = {
    mcnulty2013: "Reproduce el procedimiento publicado: 1 bloque de orientación y 2 con imágenes, 48 ensayos por bloque, prime de 300 ms.",
    fazio1995: "Igual que la réplica, pero con el SOA clásico de 450 ms (prime de 315 ms + 135 ms en blanco) de la tarea original de Fazio et al.",
    demo: "Versión reducida (8 palabras, 1 bloque de cada tipo, sin medida explícita) para enseñar la tarea en clase. No es una réplica.",
    personalizado: "Ha modificado algún ajuste respecto a los procedimientos de partida.",
  };
  function opcionesPreset() {
    const sel = $("#preset"); sel.replaceChildren();
    Object.entries(M.PRESETS).forEach(([k, v]) => { const o = new Option(v.nombre, k); o.dataset.d = DESC_PRESET[k]; sel.add(o); });
    if (cfg.preset === "personalizado") { const o = new Option("Personalizado", "personalizado"); o.dataset.d = DESC_PRESET.personalizado; sel.add(o); }
  }
  function poblarFormulario() {
    opcionesPreset();
    $$("[data-k]").forEach(el => escribeCampo(el, get(cfg, el.dataset.k)));
    $("#preset").value = cfg.preset;
    pintaCategorias();
    window.Selectores && window.Selectores.refresca();
  }
  const sinPreset = c => { const x = M.clone(c); delete x.preset; return JSON.stringify(x); };
  function marcaPersonalizado() {
    // El selector refleja siempre la realidad: si los valores coinciden con un procedimiento de partida, lo muestra; si no, «Personalizado».
    const act = sinPreset(cfg), k = Object.keys(M.PRESETS).find(p => sinPreset(M.crearConfig(p)) === act) || "personalizado";
    if (cfg.preset === k) return;
    cfg.preset = k; opcionesPreset(); $("#preset").value = k;
    window.Selectores && window.Selectores.refresca();
  }

  $("#preset").addEventListener("change", e => { cfg = M.crearConfig(e.target.value); poblarFormulario(); refresca(); });

  document.addEventListener("input", e => {
    const el = e.target.closest("[data-k]");
    if (!el || !$("#config").contains(el) || el.hasAttribute("data-tecla")) return;
    set(cfg, el.dataset.k, leeCampo(el));
    if (el.type === "range") sincSlider(el);
    marcaPersonalizado(); refresca();
  });

  // Captura de teclas de respuesta
  $$("[data-tecla]").forEach(el => {
    el.addEventListener("keydown", e => {
      if (e.key === "Tab" || e.key === "Escape" || e.key === "Shift") return;
      e.preventDefault(); e.stopPropagation();
      const k = M.normalizaTecla(e.key), otra = el.dataset.k.endsWith("teclaIzq") ? cfg.respuesta.teclaDer : cfg.respuesta.teclaIzq;
      if (!k || k === otra) { el.title = !k ? "Esa tecla no puede usarse como respuesta (modificadores, navegación, Enter, espacio, Escape y teclas de función)." : "Las dos teclas de respuesta deben ser distintas."; el.value = cfg.respuesta[el.dataset.k.split(".")[1]]; avisoCfg(el.title); return; }
      set(cfg, el.dataset.k, k); el.value = k; marcaPersonalizado(); refresca();
    });
    el.addEventListener("focus", () => el.select());
  });

  $("#restPalabras").addEventListener("click", () => {
    cfg.palabras = M.clone(M.DEFAULTS.palabras); poblarFormulario(); marcaPersonalizado(); refresca();
  });
  $("#restReplica").addEventListener("click", () => { cfg = M.crearConfig("mcnulty2013"); poblarFormulario(); refresca(); avisoCfg("Se restableció el procedimiento de la réplica."); });

  Subida.conecta();
  /* ---------- Categorías de prime ---------- */
  /* Borrador transaccional: mientras el panel está abierto, las URL de imágenes sustituidas no se revocan hasta aplicar; al descartar se restaura la copia previa (MP3-27). */
  let snapPropias = null, pendRevocar = [];
  const revoca = url => { if (snapPropias) pendRevocar.push(url); else URL.revokeObjectURL(url); };
  const firmaPropias = () => JSON.stringify(Object.keys(propias).sort().map(k => [k, propias[k].map(m => m.url)]));
  function urlsDe(c) { return c.origen === "propio" ? propias[c.id] || [] : M.imagenesPorDefecto(c.id, c.origen, c.juego); }
  const tieneDefecto = id => ["pareja", "yo", "desconocidos"].includes(id);
  function aseguraPrincipal() {
    const act = cfg.categorias.filter(c => c.activa);
    if (!act.length) { cfg.categorias.forEach(c => (c.principal = false)); return; }
    const n = act.filter(c => c.principal).length;
    if (n !== 1) { const d = act.find(c => c.principal) || act[0]; cfg.categorias.forEach(c => (c.principal = c === d)); }
  }

  const AYUDA_USO = {
    pareja: "Marcar siempre: es la condición de interés; sin ella no hay índice principal.",
    desconocidos: "Marcar siempre: es el control; debe coincidir con la pareja en sexo (el sexo al que se orienta el participante), edad aproximada, encuadre y postura.",
    yo: "Opcional y fuera de McNulty: déjela desmarcada salvo que su diseño compare la actitud hacia uno mismo. Para reproducir el diseño de McNulty et al. (2013), pareja + desconocidos.",
  };
  /* Las miniaturas se recrean en cada repintado; si una carga se interrumpe (p. ej. en móvil) se reintenta una vez. */
  $("#listaCat").addEventListener("error", e => {
    const im = e.target; if (!(im instanceof HTMLImageElement) || im.dataset.reintento || /^blob:/.test(im.src)) return;
    im.dataset.reintento = "1"; const u = new URL(im.src); u.searchParams.set("r", Date.now().toString(36)); setTimeout(() => { im.src = u.href; }, 400);
  }, true);
  function pintaCategorias() {
    const caja = $("#listaCat"); caja.replaceChildren();
    aseguraPrincipal();
    cfg.categorias.forEach((c, i) => {
      const d = document.createElement("div"); d.className = "cat"; d.dataset.i = i;
      const ims = urlsDe(c);
      d.innerHTML = `
        <div class="cat-top"><span class="num">Categoría 0${i + 1}</span></div>
        <label class="cl" for="cn${i}">Nombre de la categoría</label><input id="cn${i}" type="text" maxlength="60" value="${esc(c.nombre)}" data-cat="nombre">
        <label class="cl" for="co${i}">Imágenes</label><select id="co${i}" data-cat="origen">
          <option value="ia"${c.origen === "ia" ? " selected" : ""} data-d="Fotografías sintéticas generadas con IA: cada persona aparece en cuatro posturas (rostro frontal, de perfil, de pie y sentada). Sirven para probar la tarea; no sustituyen a fotografías reales.">Imágenes de prueba (generadas con IA)</option>
          <option value="defecto"${c.origen === "defecto" ? " selected" : ""}${tieneDefecto(c.id) ? "" : " disabled"} data-d="Cuatro siluetas ilustrativas (rostro frontal, de perfil, de pie y sentado).">Siluetas ilustrativas</option>
          <option value="propio"${c.origen === "propio" ? " selected" : ""} data-d="Sus propias fotografías, agrupadas por persona y postura. Para replicar el estudio, suba cuatro por persona: rostro frontal, de perfil, cuerpo de pie y sentado.">Fotografías subidas por el investigador</option></select>
        ${c.origen === "ia" ? `<label class="cl" for="cj${i}">Persona de las imágenes de prueba</label><select id="cj${i}" data-cat="juego">${Object.entries(M.PERSONAS).filter(([, q]) => !q.privada || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)).map(([v, q]) => `<option value="${v}"${c.juego === v ? " selected" : ""}>${q.nombre} (4 posturas)</option>`).join("")}</select>` : ""}
        ${c.origen === "propio" ? `<div class="subir"><button type="button" class="btn-c" data-cat="subir">Subir imágenes…</button><span class="cuenta">JPG, PNG, WebP, SVG o ZIP · por persona y postura</span></div>` : ""}
        <div class="miniaturas">${ims.map(m => `<img src="${esc(m.url)}" alt="${esc(m.nombre)}" title="${esc(m.nombre)}">`).join("")}</div>
        <p class="ayuda">${ims.length} imagen(es) · ${new Set(ims.map(m => m.persona)).size} persona(s)${c.origen === "ia" ? " · sintéticas, solo para probar la tarea" : ""}${c.origen === "propio" && !ims.length ? " · suba al menos una para poder usar esta categoría" : ""}.</p>
        <label class="chk-card"><input type="checkbox" data-cat="activa"${c.activa ? " checked" : ""}><span class="cuad"></span><span class="txt"><b>Usar en la tarea</b><small>${c.activa ? "Se mostrará como prime y se calculará su índice." : "No se mostrará ni se calculará su índice. Los bloques tendrán menos ensayos."} ${AYUDA_USO[c.id] || "Defina su papel en el diseño antes de activarla."}</small></span></label>
        ${tieneDefecto(c.id) ? "" : `<div class="acciones quitar"><button type="button" class="btn-c" data-cat="quitar">Quitar categoría</button></div>`}`;
      caja.append(d);
    });
    const sp = $("#c-principal"), act = cfg.categorias.filter(c => c.activa);
    sp.replaceChildren(...act.map(c => { const o = new Option(c.nombre, c.id); o.selected = !!c.principal; return o; }));
    sp.disabled = act.length < 2;
    $("#addCat").disabled = cfg.categorias.length >= 6;
    window.Selectores && window.Selectores.refresca();
  }

  // El panel no debe desplazarse nunca por sí mismo (solo su cuerpo): evita la pantalla en blanco al volver a pintar las categorías.
  $("#config").addEventListener("scroll", e => { if (e.target.scrollTop) e.target.scrollTop = 0; });
  $("#c-principal").addEventListener("change", e => {
    cfg.categorias.forEach(c => (c.principal = c.id === e.target.value)); marcaPersonalizado(); refresca();
  });
  $("#listaCat").addEventListener("input", e => {
    const el = e.target.closest("[data-cat=nombre]"); if (!el) return;
    cfg.categorias[+el.closest(".cat").dataset.i].nombre = el.value.slice(0, 60); marcaPersonalizado(); refresca();
  });
  $("#listaCat").addEventListener("change", e => {
    const el = e.target.closest("[data-cat]"); if (!el) return;
    const i = +el.closest(".cat").dataset.i, c = cfg.categorias[i], k = el.dataset.cat;
    if (k === "origen") { c.origen = el.value; pintaCategorias(); }
    else if (k === "juego") { c.juego = el.value; pintaCategorias(); }
    else if (k === "activa") { c.activa = el.checked; if (!c.activa) c.principal = false; pintaCategorias(); }
    else return;
    marcaPersonalizado(); refresca();
  });
  $("#listaCat").addEventListener("click", e => {
    const sb = e.target.closest("[data-cat=subir]");
    if (sb) {
      const c = cfg.categorias[+sb.closest(".cat").dataset.i];
      Subida.abre({ categoria: c.nombre, id: c.id, imagenes: propias[c.id], onUsar: nuevas => {
        const quedan = new Set(nuevas.map(m => m.url));
        (propias[c.id] || []).forEach(m => { if (!quedan.has(m.url)) revoca(m.url); });
        propias[c.id] = nuevas; pintaCategorias(); marcaPersonalizado(); refresca();
      } });
      return;
    }
    const b = e.target.closest("[data-cat=quitar]"); if (!b) return;
    const i = +b.closest(".cat").dataset.i, c = cfg.categorias[i];
    (propias[c.id] || []).forEach(m => revoca(m.url)); delete propias[c.id];
    cfg.categorias.splice(i, 1);
    pintaCategorias(); marcaPersonalizado(); refresca();
  });
  $("#addCat").addEventListener("click", () => {
    let n = cfg.categorias.length + 1; while (cfg.categorias.some(c => c.id === `cat${n}`)) n++;
    cfg.categorias.push({ id: `cat${n}`, nombre: `Categoría ${n}`, principal: false, activa: true, origen: "propio" });
    pintaCategorias(); marcaPersonalizado(); refresca();
    const f = $$("#listaCat .cat").pop(); f && $("input", f).focus();
  });

  let notaCfg = null;
  function avisoCfg(txt, err) { notaCfg = { txt, err }; refresca(); }

  /* ---------- Archivos de configuración ---------- */
  function descarga(nombre, texto, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.download = nombre; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  $("#gcfg").addEventListener("click", () => descarga("mediapriming-ajustes.json", JSON.stringify({ app: "mediaPriming", ...cfg }, null, 2), "application/json"));
  $("#lcfg").addEventListener("click", () => $("#fcfg").click());
  $("#fcfg").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      if (f.size > 1024 * 1024) throw new Error("grande");
      const j = JSON.parse(await f.text());
      if (!j || typeof j !== "object" || Array.isArray(j) || j.app !== "mediaPriming" || !Array.isArray(j.categorias) || typeof j.tiempos !== "object" || !j.tiempos) throw new Error("esquema");
      const nueva = M.normalizaConfig(j);
      const ajustados = Object.keys(M.RANGOS).filter(k => { const [a, b] = k.split("."); return j[a] && typeof j[a][b] === "number" && j[a][b] !== nueva[a][b]; });
      nueva.preset = "personalizado";
      Object.keys(propias).forEach(k => { propias[k].forEach(m => revoca(m.url)); delete propias[k]; }); // las imágenes de otra configuración no se reutilizan (MP2-11)
      cfg = nueva;
      poblarFormulario(); refresca();
      avisoCfg(`Ajustes cargados desde «${f.name}». Se han descartado las imágenes subidas: las categorías con imágenes propias requieren volver a subirlas y verificarlas.${ajustados.length ? ` Se ajustaron al rango o paso permitido: ${ajustados.join(", ")}; revíselos.` : ""}`);
    } catch { avisoCfg(`«${f.name}» no es un archivo de ajustes de mediaPriming (se exige el campo app = mediaPriming, categorías y tiempos); no se cargó nada.`, true); }
  });

  /* ================= Resumen derivado ================= */
  function pintaLinea() {
    const t = cfg.tiempos, segs = [];
    if (t.itiMs) segs.push(["s-fij", "Fijación", t.itiMs]);
    segs.push(["s-pri", "Prime", t.primeMs]);
    if (t.mascaraMs) segs.push(["s-mas", "Máscara", t.mascaraMs]);
    if (t.isiMs) segs.push(["s-isi", "ISI", t.isiMs]);
    segs.push(["s-dia", "Palabra", 0]);
    const total = segs.reduce((a, s) => a + s[2], 0) || 1;
    $("#linea").innerHTML = segs.map(([c, n, ms]) =>
      `<div class="seg ${c}" style="${ms ? `flex:${Math.max(ms / total, .04)} 0 0` : ""}"><span>${n}</span><b>${ms ? ms + " ms" : "→ respuesta"}</b></div>`).join("");
  }

  function refresca() {
    const e = M.ensayosPorBloque(cfg), soa = M.soaMs(cfg), v = M.valida(cfg, propias);
    const dur = M.duracionEstimadaS(cfg);
    const fr = n => `${Math.round(n / refrescoMs)} fotogramas`;
    pintaLinea();
    $("#badgeSOA").textContent = `SOA ${soa} ms`;
    $("#txtPrime").textContent = cfg.estructura.bloquesOrientacion
      ? `Durante ${cfg.tiempos.primeMs} ms se muestra una fotografía (de la pareja o de otras personas) o, en el bloque de orientación, una fila de asteriscos (${cfg.tiempos.primeOrientMs} ms).`
      : `Durante ${cfg.tiempos.primeMs} ms se muestra una fotografía.`;
    $("#txtResp").textContent = `Clasificar la palabra como positiva o negativa lo más rápido posible${cfg.tiempos.ventanaMs ? ` (máximo ${cfg.tiempos.ventanaMs} ms)` : ""}.`;
    $("#cifras").innerHTML = [
      [M.ensayosTotales(cfg), "ensayos totales"], [`${cfg.estructura.bloquesOrientacion} + ${cfg.estructura.bloquesMedida}`, "bloques"],
      [`${e.orientacion} · ${e.medida}`, "ensayos por bloque"], [`${cfg.palabras.positivas.length} + ${cfg.palabras.negativas.length}`, "palabras"],
      [`≈ ${Math.max(1, Math.round(dur / 60))} min`, "duración estimada"],
    ].map(([a, b]) => `<div><b>${esc(a)}</b><span>${b}</span></div>`).join("");
    $("#infoEstructura").textContent = `Ensayos por bloque: ${e.orientacion} (orientación) y ${e.medida} (con primes) · ${M.ensayosTotales(cfg)} en total.`;
    $("#infoSOA").textContent = `SOA (inicio del prime → inicio de la palabra): ${soa} ms ≈ ${fr(soa)} a ${fmt(1000 / refrescoMs, 0)} Hz.`;
    $("#infoPalabras").textContent = `${cfg.palabras.positivas.length} positivas y ${cfg.palabras.negativas.length} negativas.`;
    $("#badgeDur").textContent = `≈ ${Math.max(1, Math.round(dur / 60))} min`;

    const fid = M.fidelidad(cfg, propias), dif = fid.filter(f => f.estado === "difiere").length;
    $("#badgeFid").textContent = dif ? `Adaptación no certificada · ${dif} desviación(es)` : "Adaptación no certificada · sin desviaciones declaradas";
    $("#tablaFid tbody").innerHTML = fid.map(f => `<tr><td>${esc(f.parametro)}</td><td>${esc(f.referencia)}</td><td>${esc(f.actual)}</td><td><span class="est ${f.estado}">${f.estado}</span></td></tr>`).join("");

    const msgs = [...v.errores.map(t => `<p class="err">${esc(t)}</p>`), ...v.avisos.map(t => `<p>${esc(t)}</p>`)];
    if (!v.errores.length && !v.avisos.length) msgs.push(`<p>Configuración válida.</p>`);
    $("#avisosCfg").innerHTML = msgs.join("");
    const dif2 = M.fidelidad(cfg, propias).filter(f => f.estado === "difiere").length;
    const nomProc = cfg.preset === "personalizado" ? "Personalizado" : M.PRESETS[cfg.preset].nombre;
    const mh = $(".masthead-text"); if (mh) mh.innerHTML = `Laboratorio de priming afectivo<br>${esc(cfg.preset === "mcnulty2013" ? "Adaptación de McNulty et al. (2013)" : nomProc)}`;
    $("#cfgEstado").innerHTML = (dif2 ? `<p><b>Procedimiento: ${esc(nomProc)}</b>${dif2} diferencia(s) con el estudio de McNulty et al. (2013). Son legítimas si son intencionadas; la pestaña «Estudio» detalla cada una.</p>` : `<p><b>Adaptación no certificada</b>Parámetros no publicados y estímulos de prueba propios; véase «Estudio».</p>`)
      + v.errores.map(t => `<p class="err">${esc(t)}</p>`).join("") + v.avisos.map(t => `<p>${esc(t)}</p>`).join("")
      + (notaCfg ? `<p class="${notaCfg.err ? "err" : ""}">${esc(notaCfg.txt)}</p>` : "");
    if (consentVisto !== null && consentVisto !== cfg.estudio.consentimiento) $("#consent").checked = false; // un texto distinto exige nueva confirmación (MP2-09)
    consentVisto = cfg.estudio.consentimiento;
    $("#txtConsent").textContent = cfg.estudio.consentimiento;
    $("#fases").innerHTML = [
      ["Instrucciones", "Se explican la tarea y las teclas de respuesta."],
      cfg.estructura.practica ? ["Práctica", `${cfg.estructura.practica} ensayos de ensayo, sin registro analítico.`] : null,
      cfg.estructura.bloquesOrientacion ? ["Orientación", `${cfg.estructura.bloquesOrientacion} bloque(s) de ${e.orientacion} ensayos con asteriscos.`] : null,
      ["Bloques con primes", `${cfg.estructura.bloquesMedida} bloque(s) de ${e.medida} ensayos con fotografías.`],
      cfg.explicita.activa ? ["Medida explícita", `${cfg.explicita.pares.length} pares de adjetivos sobre ${cfg.explicita.objeto}.`] : null,
    ].filter(Boolean).map(([a, b]) => `<li><div><b>${esc(a)}</b>${esc(b)}</div></li>`).join("");
    actualizaBoton();
  }

  function actualizaBoton() {
    const v = M.valida(cfg, propias), ok = !v.errores.length && $("#consent").checked;
    $("#btnIniciar").disabled = !ok || ejecutando;
    const sint = M.activas(cfg).some(c => c.origen !== "propio"), items = [
      [!v.errores.length, v.errores.length ? `Protocolo: ${v.errores.length} error(es) de configuración. ${esc(v.errores[0])}` : "Protocolo: válido."],
      [!sint, sint ? "Estímulos: imágenes sintéticas de demostración; esta sesión se exportará como «demo_o_prueba». Para una pareja real, cargue sus fotografías en Configuración." : "Estímulos: imágenes propias cargadas."],
      [$("#consent").checked, $("#consent").checked ? "Consentimiento: confirmado." : "Consentimiento: pendiente de confirmar."],
      [refrescoFiable === true, refrescoFiable === true ? "Pantalla: refresco medido y estable en la última calibración." : refrescoFiable === false ? "Pantalla: refresco inestable o no medible; la sesión no será elegible." : "Pantalla: refresco aún sin medir (se mide al comenzar; hasta entonces no consta como verificado)."],
      [estadoLocal.ok !== false && !!globalThis.indexedDB, globalThis.indexedDB ? "Copia local: se guarda tras cada ensayo en este navegador (no sustituye a descargar los datos)." : "Copia local: no disponible en este navegador; descargue los datos al terminar."],
    ];
    $("#ayudaIniciar").innerHTML = `<b>${v.errores.length ? "Hay errores de configuración: corríjalos antes de activar el modo participante." : "Puede activar el modo participante. Esto es una adaptación no certificada."}</b><br>` + items.filter(([, t]) => !/^Consentimiento/.test(t)).map(([ok, t]) => `${ok ? "✓" : /^Estímulos|^Copia local/.test(t) ? "ℹ" : /^Protocolo|inestable/.test(t) ? "✗" : "○"} ${t}`).join("<br>");
    $("#ayudaComenzar").textContent = v.errores.length ? "La configuración tiene errores; avise a la persona investigadora." : $("#consent").checked ? "Puede comenzar la tarea." : "Marque la confirmación de consentimiento para comenzar.";
  }
  $("#consent").addEventListener("change", () => { consentMomento = $("#consent").checked ? new Date().toISOString() : null; actualizaBoton(); });
  $("#pId").value = "P-" + Math.random().toString(36).slice(2, 6).toUpperCase();

  /* ================= Navegación ================= */
  const VISTAS = ["estudio", "tarea", "resultados"];
  let modoPart = false, claveParticipante = "";
  function ir() {
    const h = (location.hash || "#estudio").slice(1), v = modoPart ? "tarea" : VISTAS.includes(h) ? h : "estudio";
    if (modoPart && location.hash !== "#tarea") history.replaceState(null, "", "#tarea");
    VISTAS.forEach(x => { $("#v-" + x).hidden = x !== v; });
    $$("#tabs a").forEach(a => a.dataset.vista === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = `${{ estudio: "Estudio", tarea: "Tarea", resultados: "Resultados" }[v]} · mediaPriming`;
    if (v === "resultados") pintaResultados();
    window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", ir);

  /* Panel lateral izquierdo: transición por transform, sobre un diálogo modal con velo. */
  const dlg = $("#config"), btnCfg = $("#btnCfg"), reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let cerrandoCfg = false, borrador = null, aplicado = false;
  function abreCfg() {
    if (ejecutando || dlg.open || modoPart) return;
    borrador = M.clone(cfg); aplicado = false; snapPropias = Object.fromEntries(Object.entries(propias).map(([k, v]) => [k, [...v]])); pendRevocar = [];
    notaCfg = null; refresca();
    dlg.showModal(); $(".cfg-body", dlg).scrollTop = 0;
    btnCfg.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.add("abierto")));
    $(".config-close", dlg).focus({ preventScroll: true });
  }
  function cierraCfg() {
    if (!dlg.open || cerrandoCfg) return;
    cerrandoCfg = true; dlg.classList.remove("abierto");
    const cambioFotos = snapPropias && JSON.stringify(Object.keys(snapPropias).sort().map(k => [k, snapPropias[k].map(m => m.url)])) !== firmaPropias();
    if (!aplicado && borrador && (JSON.stringify(cfg) !== JSON.stringify(borrador) || cambioFotos)) { // cerrar sin aplicar descarta el borrador, también las fotografías (MP2-37, MP3-27)
      const vuelven = new Set(Object.values(snapPropias).flat().map(m => m.url));
      Object.values(propias).flat().forEach(m => { if (!vuelven.has(m.url)) URL.revokeObjectURL(m.url); });
      Object.keys(propias).forEach(k => delete propias[k]); Object.assign(propias, snapPropias);
      cfg = borrador; poblarFormulario(); pintaCategorias(); notaCfg = { txt: "Se descartaron los cambios de ajustes y de imágenes que no se aplicaron." }; refresca();
    } else if (aplicado) pendRevocar.forEach(u => URL.revokeObjectURL(u));
    borrador = null; snapPropias = null; pendRevocar = [];
    const fin = () => { dlg.close(); cerrandoCfg = false; btnCfg.setAttribute("aria-expanded", "false"); btnCfg.focus({ preventScroll: true }); };
    reduce.matches ? fin() : setTimeout(fin, 350);
  }
  btnCfg.setAttribute("aria-haspopup", "dialog"); btnCfg.setAttribute("aria-controls", "config"); btnCfg.setAttribute("aria-expanded", "false");
  btnCfg.addEventListener("click", () => (dlg.open ? cierraCfg() : abreCfg()));
  $(".config-close", dlg).addEventListener("click", cierraCfg);
  $("#aplicar").addEventListener("click", () => { aplicado = true; cierraCfg(); });
  dlg.addEventListener("cancel", e => { e.preventDefault(); cierraCfg(); });
  dlg.addEventListener("click", e => { if (e.target === dlg) cierraCfg(); });
  $("#abrirCfg2").addEventListener("click", abreCfg);

  /* Modo participante: la clave de salida solo evita accesos accidentales; no protege frente a quien tenga el equipo y conozca el navegador. */
  const dP = $("#mParticipante"); let modoDlg = "activa";
  function abreDlgPart(m) {
    modoDlg = m; $("#partActiva").hidden = m !== "activa"; $("#partSale").hidden = m !== "sale"; $("#partError").hidden = true;
    $("#partEyebrow").textContent = m === "activa" ? "Bloqueo de pantalla" : "Salida del modo participante";
    $("#partTitulo").textContent = m === "activa" ? "Modo participante" : "Salir del modo participante";
    $("#partOk").textContent = m === "activa" ? "Activar modo participante" : "Salir";
    $("#partCuenta").textContent = m === "activa" ? "Las sesiones de esta pestaña se conservan." : "Se conservan las sesiones de esta pestaña.";
    $("#partClave").value = ""; $("#partClaveSal").value = "";
    dP.showModal(); $("#partTitulo").scrollIntoView(); ($(m === "activa" ? "#partClave" : "#partClaveSal")).focus({ preventScroll: true });
  }
  const errPart = t => { const e = $("#partError"); e.textContent = t; e.hidden = false; };
  const cierraPart = () => { dP.close(); const f = modoPart ? $("#btnSalirPart") : $("#btnParticipante"); if (f && f.offsetParent) f.focus(); };
  function activaModoParticipante() { if (ejecutando) return; abreDlgPart("activa"); }
  function salirModoParticipante() { if (ejecutando || !modoPart) return; abreDlgPart("sale"); }
  $("#partForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (modoDlg === "activa") {
      const c = $("#partClave").value.trim();
      if (!(globalThis.crypto && crypto.subtle)) { errPart("No se pudo activar: este contexto no dispone de WebCrypto (use HTTPS o localhost)."); return; }
      if (c.length < 4) { errPart("La clave debe tener al menos 4 caracteres."); return; }
      claveParticipante = await sha256(c); modoPart = true; document.body.classList.add("modo-participante");
      dP.close(); if (dlg.open) cierraCfg(); location.hash = "#tarea"; ir();
    } else {
      const c = $("#partClaveSal").value.trim();
      if (!c || (await sha256(c)) !== claveParticipante) { errPart("Clave incorrecta."); return; }
      modoPart = false; claveParticipante = ""; document.body.classList.remove("modo-participante"); dP.close(); ir();
    }
  });
  $("#partCerrar").addEventListener("click", cierraPart); $("#partCancela").addEventListener("click", cierraPart);
  dP.addEventListener("click", e => { if (e.target === dP) cierraPart(); });
  $("#btnParticipante").addEventListener("click", activaModoParticipante);
  $("#btnSalirPart").addEventListener("click", salirModoParticipante);
  { const al = $("#mAlcance"); const cierraAl = () => { al.close(); $("#btnAlcance").focus(); };
    $("#btnAlcance").addEventListener("click", () => al.showModal());
    $("#alCerrar").addEventListener("click", cierraAl); $("#alEntendido").addEventListener("click", cierraAl);
    al.addEventListener("click", e => { if (e.target === al) cierraAl(); }); }

  /* ================= Ejecución de la tarea ================= */
  const idAleatorio = n => { const b = new Uint8Array(n); (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach((_, i) => (b[i] = Math.random() * 256)); return [...b].map(x => (x % 36).toString(36)).join("").toUpperCase(); };
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const ABORTA = Symbol("aborta");
  let abortarFase = false, faseActual = "";
  async function hasta(t) { let ts; do { ts = await frame(); if (abortarFase) throw ABORTA; } while (ts < t - refrescoMs / 2); return ts; }

  /* Calibración serializada: mediana plausible y estabilidad (como máximo un 5 % de intervalos > 1,5 × la mediana). Criterio de ingeniería; no sustituye la medida con fotodiodo. */
  let calibrando = null;
  function mideRefresco() {
    if (calibrando) return calibrando;
    calibrando = (async () => {
      refrescoFiable = null;
      const d = []; let a = await frame();
      for (let i = 0; i < 90; i++) { const b = await frame(); d.push(b - a); a = b; }
      d.sort((x, y) => x - y);
      const med = d[Math.floor(d.length / 2)], perdidos = d.filter(x => x > 1.5 * med).length;
      refrescoDetalle = { medianaMs: med, p95Ms: d[Math.floor(0.95 * (d.length - 1))], maxMs: d[d.length - 1], intervalos: d.length, perdidosPct: (100 * perdidos) / d.length };
      refrescoFiable = med > 4 && med < 50 && refrescoDetalle.perdidosPct <= 5;
      return med > 4 && med < 50 ? med : 1000 / 60;
    })().finally(() => { calibrando = null; });
    return calibrando;
  }

  const lienzo = $("#lienzo"), esc_ = $("#escenario");
  let hookRespuesta = null, interrumpir = null, cacheImg = new Map(), enEnsayo = false, cancelaPantalla = null, perdioFoco = false;
  const SALIR = Symbol("salir");

  function pantalla({ titulo, html = "", botones = [{ t: "Continuar", v: true, p: true }] }) {
    return new Promise(res => {
      $("#resp").hidden = true;
      lienzo.innerHTML = `<div class="msg"><h2>${esc(titulo)}</h2>${html}<div class="actions">${botones.map((b, i) => `<button type="button" class="btn${b.p ? " primary" : ""}" data-i="${i}">${esc(b.t)}</button>`).join("")}</div></div>`;
      const fin = v => { document.removeEventListener("keydown", tecla, true); cancelaPantalla = null; res(v); };
      cancelaPantalla = () => fin(SALIR);
      const tecla = e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat && !e.target.closest("button")) { e.preventDefault(); fin(botones.find(b => b.p)?.v ?? botones[0].v); } };
      document.addEventListener("keydown", tecla, true);
      lienzo.onclick = e => { const b = e.target.closest("button[data-i]"); if (b) fin(botones[+b.dataset.i].v); };
      const primero = $("button.primary", lienzo) || $("button", lienzo); primero && primero.focus({ preventScroll: true });
    });
  }

  let huboToque = false;
  addEventListener("pointerdown", e => { if (e.pointerType === "touch") huboToque = true; }, true);
  const esTactil = () => huboToque || navigator.maxTouchPoints > 0 || matchMedia("(any-pointer:coarse)").matches;
  const botonesVisibles = () => cfg.respuesta.botones === "siempre" || (cfg.respuesta.botones === "auto" && esTactil());
  const lado = v => (v === "izq" ? "izquierda" : "derecha");
  const nombreTecla = k => (k.length === 1 ? k.toUpperCase() : k.replace("Arrow", "Flecha "));

  function configuraBotones(lados) {
    const etiqueta = l => (lados.pos === l ? "Positiva" : "Negativa");
    $("#lIzq").textContent = etiqueta("izq"); $("#lDer").textContent = etiqueta("der");
    $("#kIzq").textContent = nombreTecla(cfg.respuesta.teclaIzq); $("#kDer").textContent = nombreTecla(cfg.respuesta.teclaDer);
  }

  function dibuja(nodo) { lienzo.replaceChildren(nodo); }
  const nodo = (cls, txt) => { const d = document.createElement("div"); d.className = cls; if (txt) d.textContent = txt; return d; };

  async function precarga(sesImgs) {
    cacheImg = new Map();
    const todas = Object.values(sesImgs).flat(), rotas = [];
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch { /* sin API de fuentes */ } }
    await Promise.all(todas.map(async m => {
      if (cacheImg.has(m.url)) return;
      const im = new Image(); im.className = "est-img"; im.alt = ""; im.decoding = "sync"; im.src = m.url;
      try { await im.decode(); if (!(im.naturalWidth > 0 && im.naturalHeight > 0)) throw new Error("vacía"); cacheImg.set(m.url, im); }
      catch { rotas.push(m.nombre || m.url); }
    }));
    if (rotas.length) throw new Error(`No se pudieron cargar ${rotas.length} imagen(es) de prime: ${rotas.slice(0, 5).join(", ")}${rotas.length > 5 ? "…" : ""}. La sesión no se inicia para no presentar estímulos ausentes.`);
  }

  function esperaRespuesta(onset, ventana, lados) {
    return new Promise(res => {
      let hecho = false, vivo = true;
      const fin = r => { if (hecho) return; hecho = true; vivo = false; document.removeEventListener("keydown", kd, true); $("#resp").removeEventListener("pointerdown", pd); hookRespuesta = null; res(r); };
      const kd = e => {
        if (e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return; // MP4-22: mismas exclusiones que en kPrev
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (k === cfg.respuesta.teclaIzq || k === cfg.respuesta.teclaDer) { e.preventDefault(); const rt = e.timeStamp - onset; if (ventana > 0 && rt > ventana) { fin({ agotado: true, tardio: true, rtTardio: rt }); return; } fin({ lado: k === cfg.respuesta.teclaIzq ? "izq" : "der", rt, via: "teclado" }); }
      };
      const pd = e => {
        if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
        const b = e.target.closest("[data-lado]");
        if (b) { e.preventDefault(); const rt = e.timeStamp - onset; if (ventana > 0 && rt > ventana) { fin({ agotado: true, tardio: true, rtTardio: rt }); return; } fin({ lado: b.dataset.lado, rt, via: e.pointerType === "touch" ? "tactil" : e.pointerType === "pen" ? "lapiz" : "raton" }); }
      };
      document.addEventListener("keydown", kd, true); $("#resp").addEventListener("pointerdown", pd);
      hookRespuesta = () => fin({ interrumpido: true });
      if (ventana > 0) (async () => { while (vivo) { const ts = await frame(); if (!vivo) break; if (ts >= onset + ventana) { fin({ agotado: true }); break; } } })();
    });
  }

  let kPrevGlobal = null;
  async function ensayo(t, s, n) {
    try { return await ensayo_(t, s, n); }
    catch (e) { enEnsayo = false; hookRespuesta = null; if (e === ABORTA) return { interrumpido: true, fase: faseActual }; throw e; }
    finally { if (kPrevGlobal) { document.removeEventListener("keydown", kPrevGlobal, true); kPrevGlobal = null; } }
  }
  async function ensayo_(t, s, n) {
    const tm = cfg.tiempos, orient = t.tipo === "orientacion", primeMs = orient ? tm.primeOrientMs : tm.primeMs;
    const lados = s.lados, correcto = t.val === "pos" ? lados.pos : lados.neg;
    enEnsayo = true; faseActual = "preparacion";
    let previas = 0; const kPrev = e => { if (e.isComposing || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === cfg.respuesta.teclaIzq || k === cfg.respuesta.teclaDer) previas++; };
    document.addEventListener("keydown", kPrev, true); kPrevGlobal = kPrev;
    let ts = await frame(), on0 = ts;
    if (tm.itiMs > 0) { faseActual = "iti"; dibuja(nodo("fij", "+")); ts = await hasta(on0 + tm.itiMs); }
    // prime
    const nPrime = orient ? nodo("ast", "*****") : cacheImg.get(t.img.url);
    if (!nPrime) throw new Error("Estímulo no precargado: " + t.img.url);
    faseActual = "prime"; dibuja(nPrime); const onP = ts; ts = await hasta(onP + primeMs);
    let primeReal = ts - onP, masReal = 0, isiReal = 0;
    if (tm.mascaraMs > 0) { faseActual = "mascara"; dibuja(nodo("mas")); const o = ts; ts = await hasta(o + tm.mascaraMs); masReal = ts - o; }
    if (tm.isiMs > 0) { faseActual = "isi"; dibuja(nodo("")); const o = ts; ts = await hasta(o + tm.isiMs); isiReal = ts - o; }
    // palabra diana
    faseActual = "diana"; dibuja(nodo("pal", t.palabra)); const onT = ts;
    document.removeEventListener("keydown", kPrev, true);
    const r = await esperaRespuesta(onT, tm.ventanaMs, lados);
    enEnsayo = false;
    const reg = {
      tipo: t.tipo, cat: t.cat, img: t.img, palabra: t.palabra, val: t.val, n, ladoCorrecto: correcto,
      pulsacionesPrevias: previas, primeMsSolicitado: primeMs, primeMsReal: primeReal, mascaraMsReal: masReal, isiMsReal: isiReal, soaMsReal: primeReal + masReal + isiReal,
    };
    if (r.interrumpido) return { interrumpido: true, fase: faseActual };
    Object.assign(reg, r.agotado
      ? { respondido: false, agotado: true, acierto: false, rt: NaN, ladoRespondido: "", via: "", tardio: !!r.tardio, rtTardio: r.rtTardio }
      : { respondido: true, agotado: false, acierto: r.lado === correcto, rt: r.rt, ladoRespondido: r.lado, via: r.via });
    // retroalimentación y limpieza
    if (cfg.respuesta.retroalimentacion && !reg.acierto) { dibuja(nodo("err", r.agotado ? "Demasiado lento" : "Error")); await hasta(performance.now() + 450); }
    else dibuja(nodo(""));
    return reg;
  }

  function textoLados(lados) {
    const k = l => nombreTecla(l === "izq" ? cfg.respuesta.teclaIzq : cfg.respuesta.teclaDer);
    const celda = (v, nom) => `<div><b>${nom}</b>${lado(v)} · <kbd>${esc(k(v))}</kbd></div>`;
    const orden = lados.pos === "izq" ? [celda("izq", "Positiva"), celda("der", "Negativa")] : [celda("izq", "Negativa"), celda("der", "Positiva")];
    return `<div class="lados">${orden.join("")}</div>`;
  }

  async function ejecutaSesion() {
    try { await ejecutaSesion_(); }
    catch (e) { // error previo al bloque protegido (construcción de la sesión): se restablece el estado y se informa
      console.error(e); ejecutando = false; enEnsayo = false; document.body.classList.remove("en-tarea"); $("#app").inert = false; esc_.hidden = true; actualizaBoton();
      avisoCfg(`No se pudo iniciar la sesión: ${e && e.message ? e.message : "error inesperado"}.`, true);
    }
  }
  function congela(o) { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(congela); } return o; }
  async function sha256(t) { if (!(globalThis.crypto && crypto.subtle)) return ""; const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  const versionApp = () => { const m = ((document.querySelector("script[src*='app.js']") || {}).src || "").match(/[?&]v=([\w.-]+)/); return m ? m[1] : "dev"; };
  async function ejecutaSesion_() {
    const v = M.valida(cfg, propias); if (v.errores.length || ejecutando || !$("#consent").checked) return;
    ejecutando = true; document.body.classList.add("en-tarea"); $("#app").inert = true; $("#btnIniciar").disabled = true;
    const cfgSnap = congela(M.clone(cfg)), cfgVivo = cfg;
    cfg = cfgSnap; // durante la sesión todo el motor lee el protocolo congelado; cualquier cambio de ajustes queda ignorado (MP2-09)
    const semilla = cfgSnap.estructura.semilla.trim() || String(Math.floor(Math.random() * 2 ** 31));
    const rng = M.mulberry32(M.hashSemilla(semilla));
    const imagenes = Object.fromEntries(M.activas(cfgSnap).map(c => [c.id, urlsDe(c)]));
    const lados = M.asignaLados(cfgSnap, rng, ($("#pId").value || "").trim());
    const bloques = M.construyeSesion(cfgSnap, imagenes, rng);
    const total = bloques.reduce((a, b) => a + b.ensayos.length, 0);
    const s = {
      id: "S-" + ((globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36).toUpperCase() + "-" + idAleatorio(12)), participante: ($("#pId").value.trim() || "sin-id").slice(0, 40),
      inicio: new Date().toISOString(), cfg: cfgSnap, semilla, lados, trials: [], explicita: null, completa: false,
      refrescoMs, tactil: esTactil(), agente: navigator.userAgent, consentimiento: { momento: consentMomento || new Date().toISOString(), version: M.hashSemilla(cfgSnap.estudio.consentimiento), sha256: await sha256(cfgSnap.estudio.consentimiento) },
      protocoloSha256: await sha256(JSON.stringify(cfgSnap)), versionApp: versionApp(), esquema: 2,
    };
    esc_.hidden = false; esc_.classList.remove("sin-cursor");
    try { if (esc_.requestFullscreen && !document.fullscreenElement) esc_.requestFullscreen().catch(() => {}); } catch { /* el navegador puede rechazarlo; se registra el estado real */ }
    const onResize = () => { if (enEnsayo) s.cambiosTamano = (s.cambiosTamano || 0) + 1; };
    addEventListener("resize", onResize);
    let estuvoPantallaCompleta = false;
    const onFs = () => { if (document.fullscreenElement) { estuvoPantallaCompleta = true; return; } if (estuvoPantallaCompleta && ejecutando && enEnsayo) { perdioFoco = true; abortarFase = true; hookRespuesta && hookRespuesta(); } };
    document.addEventListener("fullscreenchange", onFs);
    $("#resp").hidden = true; configuraBotones(lados);
    let cancelaPrep = false;
    const salir = () => {
      if (enEnsayo) { interrumpir = "salir"; abortarFase = true; hookRespuesta && hookRespuesta(); }
      else if (!cancelaPantalla && !hechoPrep) cancelaPrep = true;
      else if (cancelaPantalla && confirm("¿Salir de la sesión? Se conservarán los ensayos ya registrados.")) cancelaPantalla();
    };
    $("#escSalir").onclick = salir;
    const vis = () => { if (document.hidden && ejecutando && enEnsayo) { perdioFoco = true; abortarFase = true; hookRespuesta && hookRespuesta(); } };
    const blurF = () => { if (ejecutando && enEnsayo) { perdioFoco = true; abortarFase = true; hookRespuesta && hookRespuesta(); } };
    addEventListener("blur", blurF);
    document.addEventListener("visibilitychange", vis);
    const kEsc = e => { if (e.key === "Escape") { e.preventDefault(); salir(); } };
    document.addEventListener("keydown", kEsc);
    const FIN = Symbol("fin");
    let hechoPrep = false;

    try {
      lienzo.innerHTML = `<div class="msg"><h2>Preparando…</h2><p>Cargando las imágenes y calibrando la pantalla.</p></div>`;
      await precarga(imagenes);
      if (cancelaPrep) throw FIN;
      s.refrescoMs = refrescoMs = await mideRefresco(); s.refrescoFiable = refrescoFiable === true; s.refrescoDetalle = refrescoDetalle;
      hechoPrep = true; if (cancelaPrep) throw FIN;
      s.pantalla = { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, completa: !!document.fullscreenElement, orientacion: (screen.orientation || {}).type || "" };
      refresca();

      if (SALIR === await pantalla({
        titulo: "Instrucciones",
        html: `<p>${esc(cfgSnap.estudio.instrucciones)}</p>${textoLados(lados)}<p>${botonesVisibles() ? "Toque el botón correspondiente." : "Pulse la tecla correspondiente."} Pulse Escape para salir.</p>`,
        botones: [{ t: "Comenzar", v: true, p: true }],
      })) throw FIN;
      let global = 0, hechos = 0;
      for (let bi = 0; bi < bloques.length; bi++) {
        const b = bloques[bi];
        const nReal = bloques.filter(x => x.tipo !== "practica").length, idxReal = bloques.slice(0, bi + 1).filter(x => x.tipo !== "practica").length;
        $("#escBloque").textContent = b.tipo === "practica" ? "Práctica" : `Bloque ${idxReal} de ${nReal}`;
        $(".esc-info").style.visibility = $(".esc-prog").style.visibility = cfgSnap.estudio.mostrarProgreso ? "visible" : "hidden";
        const cambio = bi === 0 || bloques[bi - 1].tipo !== b.tipo;
        if (cambio || cfgSnap.estructura.pausaBloques) {
          $("#resp").hidden = true; esc_.classList.remove("sin-cursor");
          const rr = await pantalla({
            titulo: !cambio ? `Pausa · bloque ${idxReal}` : b.tipo === "practica" ? "Práctica" : b.tipo === "orientacion" ? "Bloque de orientación" : "Bloque con imágenes",
            html: !cambio ? `<p>Descanse unos segundos. Cuando esté listo, continúe con el siguiente bloque.</p>${textoLados(lados)}`
              : b.tipo === "orientacion"
              ? `<p>Antes de cada palabra aparecerá una fila de asteriscos. Clasifique la palabra como positiva o negativa.</p>${textoLados(lados)}`
              : b.tipo === "practica" ? `<p>Unos ensayos de prueba. Sus respuestas no se analizan.</p>${textoLados(lados)}`
              : `<p>Ahora aparecerá una imagen antes de cada palabra. Preste atención a las imágenes, pero responda al significado de la palabra.</p>${textoLados(lados)}`,
            botones: [{ t: cambio ? "Empezar el bloque" : "Continuar", v: true, p: true }],
          });
          if (rr === SALIR) throw FIN;
        }
        $("#resp").hidden = !botonesVisibles(); esc_.classList.toggle("sin-cursor", !botonesVisibles());
        for (let i = 0; i < b.ensayos.length; i++) {
          let reg;
          for (;;) {
            interrumpir = null; perdioFoco = false; abortarFase = false;
            reg = await ensayo(b.ensayos[i], s, i + 1);
            enEnsayo = false;
            if (interrumpir || perdioFoco) { if (!interrumpir) interrumpir = "foco"; reg = { interrumpido: true, fase: reg.fase }; }
            if (!reg.interrumpido) break;
            esc_.classList.remove("sin-cursor"); $("#resp").hidden = true;
            const motivo = interrumpir; interrumpir = null;
            (s.interrupciones = s.interrupciones || []).push({ ensayo: global + 1, bloque: bi + 1, fase: reg.fase || "", motivo, momento: new Date().toISOString(), prime_visto: ["prime", "mascara", "isi", "diana"].includes(reg.fase) });
            Almacen.guarda(s);
            const sal = await pantalla(motivo === "foco"
              ? { titulo: "Tarea en pausa", html: "<p>La pestaña dejó de estar activa. El ensayo en curso se repetirá.</p>", botones: [{ t: "Continuar", v: false, p: true }, { t: "Salir de la sesión", v: true }] }
              : { titulo: "¿Salir de la sesión?", html: "<p>Se conservarán los ensayos ya registrados, marcando la sesión como incompleta.</p>", botones: [{ t: "Seguir", v: false, p: true }, { t: "Salir", v: true }] });
            if (sal === true || sal === SALIR) throw FIN;
            $("#resp").hidden = !botonesVisibles(); esc_.classList.toggle("sin-cursor", !botonesVisibles());
          }
          Object.assign(reg, { bloque: bi + 1, global: ++global });
          s.trials.push(reg); hechos++; Almacen.guarda(s);
          if (cfgSnap.estudio.mostrarProgreso) { $("#escProg").textContent = `${hechos} / ${total}`; $("#escBarra").style.width = `${(100 * hechos) / total}%`; }
        }
      }
      $("#resp").hidden = true; esc_.classList.remove("sin-cursor");
      if (cfgSnap.explicita.activa) { s.explicita = await cuestionario(cfgSnap, rng); if (s.explicita === SALIR) { s.explicita = null; throw FIN; } }
      s.completa = true;
    } catch (e) {
      if (e !== FIN) {
        console.error(e); abortarFase = false;
        await pantalla({ titulo: "No se pudo completar la sesión", html: `<p>${esc(e && e.message ? e.message : "Error inesperado.")}</p><p>Avise a la persona investigadora.</p>`, botones: [{ t: "Cerrar", v: true, p: true }] });
      }
    }
    finally {
      cfg = cfgVivo; removeEventListener("resize", onResize); document.removeEventListener("fullscreenchange", onFs);
      try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch { /* sin efecto */ }
      document.removeEventListener("visibilitychange", vis); removeEventListener("blur", blurF); document.removeEventListener("keydown", kEsc);
      s.fin = new Date().toISOString(); s.vias = [...new Set(s.trials.map(t => t.via).filter(Boolean))];
      if (s.trials.length) { sesiones.push(s); sinGuardar = true; Almacen.guarda(s); }
      esc_.hidden = true; document.body.classList.remove("en-tarea"); $("#app").inert = false; lienzo.replaceChildren();
      ejecutando = false; actualizaBoton();
      $("#pId").value = "P-" + idAleatorio(6); $("#consent").checked = false; actualizaBoton();
    }
    if (s.trials.length) {
      const verRes = cfgSnap.estudio.mostrarResultados && !modoPart;
      location.hash = verRes ? "#resultados" : "#tarea";
      if (!verRes) { await pantallaGracias(!!s.completa); }
      ir();
    }
  }

  async function pantallaGracias(completa = true) {
    $("#avisosCfg").innerHTML = completa
      ? `<p>Su participación ha terminado. Gracias. ${modoPart ? "Avise a la persona investigadora." : "La persona investigadora puede descargar los datos desde la pestaña «Resultados»."}</p>`
      : `<p>La sesión se interrumpió antes de terminar y queda registrada como incompleta. Avise a la persona investigadora${modoPart ? "" : "; puede revisarla en la pestaña «Resultados»"}.</p>`;
  }

  /* ---------- Medida explícita ---------- */
  function cuestionario(c, rng) {
    return new Promise(res0 => {
      const res = v => { cancelaPantalla = null; res0(v); };
      cancelaPantalla = () => res(SALIR);
      $("#resp").hidden = true;
      const n = c.explicita.puntos;
      const orig = c.explicita.polaridadOriginal && c.explicita.pares.length === M.POLARIDAD_ORIGINAL.length;
      const items = c.explicita.pares.map(([pos, neg], i) => ({ pos, neg, inv: orig ? M.POLARIDAD_ORIGINAL[i] : (c.explicita.aleatorizarPolaridad && rng() < 0.5) }));
      lienzo.innerHTML = `<form class="exp" novalidate><h2>Su valoración</h2><p class="hint">Indique en qué punto entre los dos adjetivos situaría ${esc(c.explicita.objeto)}.</p><p class="hint exp-aviso"><b>Atención:</b> los adjetivos cambian de lado de una escala a otra. Lea siempre los dos extremos antes de marcar: el número 1 corresponde al adjetivo de la izquierda y el ${n} al de la derecha.</p>
        ${items.map((it, i) => {
          const izq = it.inv ? it.pos : it.neg, der = it.inv ? it.neg : it.pos;
          return `<fieldset><legend>${String(i + 1).padStart(2, "0")} / ${items.length}<span class="sr">: ${esc(izq)} — ${esc(der)}</span></legend><div class="escala"><b>${esc(izq)}</b><div class="puntos" role="radiogroup" aria-label="${esc(izq)} a ${esc(der)}">${Array.from({ length: n }, (_, k) => `<label><input type="radio" name="p${i}" value="${k + 1}"><span>${k + 1}</span></label>`).join("")}</div><b>${esc(der)}</b></div></fieldset>`;
        }).join("")}
        <div class="actions"><button type="submit" class="btn primary" disabled>Finalizar</button></div><p class="hint" id="expAy">Responda a las ${items.length} escalas.</p></form>`;
      const f = $("form", lienzo), b = $("button", f);
      lienzo.scrollTop = 0;
      f.addEventListener("change", () => {
        const hechas = items.filter((_, i) => f.elements["p" + i].value).length;
        b.disabled = hechas < items.length; $("#expAy").textContent = hechas < items.length ? `Faltan ${items.length - hechas} escala(s).` : "Todo respondido.";
      });
      f.addEventListener("submit", e => {
        e.preventDefault(); if (b.disabled) return;
        res({ objeto: c.explicita.objeto, puntos: n, polaridad: orig ? "original" : (c.explicita.aleatorizarPolaridad ? "aleatoria" : "fija"), respuestas: items.map((it, i) => ({ item: `${it.pos}|${it.neg}`, valor: +f.elements["p" + i].value, invertido: it.inv })) });
      });
    });
  }

  $("#btnIniciar").addEventListener("click", ejecutaSesion);

  /* ================= Resultados ================= */
  function pintaResultados() {
    const hay = sesiones.length > 0;
    $("#sinSesiones").hidden = hay; $("#conSesiones").hidden = !hay;
    if (!hay) return;
    const sel = $("#selSesion"), actual = sel.value;
    sel.innerHTML = sesiones.map((s, i) => `<option value="${s.id}">${i + 1}. ${esc(s.participante)} · ${new Date(s.inicio).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}${s.completa ? "" : " · incompleta"}</option>`).join("");
    sel.value = sesiones.some(s => s.id === actual) ? actual : sesiones[sesiones.length - 1].id;
    window.Selectores && window.Selectores.refresca();
    pintaSesion();
  }
  $("#selSesion").addEventListener("change", pintaSesion);

  const SIG = { pos: "Diferencia observada positiva", neg: "Diferencia observada negativa", nulo: "Diferencia no distinguible de cero", nd: "Datos insuficientes" };
  function significancia(i) {
    if (!i || !Number.isFinite(i.indice) || !Number.isFinite(i.ic95)) return "nd";
    return i.indice - i.ic95 > 0 ? "pos" : i.indice + i.ic95 < 0 ? "neg" : "nulo";
  }

  function indicador(i, sig) {
    if (!i || !Number.isFinite(i.indice)) return "";
    const ic = Number.isFinite(i.ic95) ? i.ic95 : 0, lim = Math.max(60, Math.ceil((Math.abs(i.indice) + ic) * 1.25 / 20) * 20), W = 420, x = v => 24 + (W - 48) * ((v + lim) / (2 * lim));
    const lo = i.indice - ic, hi = i.indice + ic;
    return `<svg viewBox="0 0 ${W} 108" role="img" aria-label="${Number.isFinite(i.ic95) ? `Índice ${signo(i.indice)} ms con intervalo aproximado del 95 % de ${signo(lo)} a ${signo(hi)} ms` : `Índice ${signo(i.indice)} ms; intervalo no calculable`}">
      <rect x="${x(-lim)}" y="40" width="${x(0) - x(-lim)}" height="16" fill="#ffffff" fill-opacity=".08"/><rect x="${x(0)}" y="40" width="${x(lim) - x(0)}" height="16" fill="#C8102E" fill-opacity=".28"/>
      <line x1="${x(0)}" x2="${x(0)}" y1="30" y2="66" stroke="#F5F0E8" stroke-width="2"/>
      ${Number.isFinite(i.ic95) ? `<line x1="${x(Math.max(-lim, lo))}" x2="${x(Math.min(lim, hi))}" y1="48" y2="48" stroke="#F5F0E8" stroke-width="3"/><line x1="${x(Math.max(-lim, lo))}" x2="${x(Math.max(-lim, lo))}" y1="40" y2="56" stroke="#F5F0E8" stroke-width="2"/><line x1="${x(Math.min(lim, hi))}" x2="${x(Math.min(lim, hi))}" y1="40" y2="56" stroke="#F5F0E8" stroke-width="2"/>` : ""}
      <rect x="${x(Math.max(-lim, Math.min(lim, i.indice))) - 8}" y="40" width="16" height="16" fill="#C8102E" stroke="#F5F0E8" stroke-width="2"/>
      <text x="${x(0)}" y="22" text-anchor="middle" font-size="11" fill="#F5F0E8" font-weight="700">0 ms</text>
      <text x="24" y="86" font-size="11" fill="#d7cdb9">← más negativa</text><text x="${W - 24}" y="86" text-anchor="end" font-size="11" fill="#d7cdb9">más positiva →</text>
      <text x="${x(-lim)}" y="104" font-size="10" fill="#a9a190">${-lim} ms</text><text x="${x(lim)}" y="104" text-anchor="end" font-size="10" fill="#a9a190">+${lim} ms</text></svg>`;
  }

  /* Etiqueta de categoría en SVG: mismas palabras que en el panel de estímulos, partidas en líneas sin truncar. */
  function etiquetaSvg(c, x, y, mx) {
    const t = c.nombre + (c.principal ? " ★" : ""), ls = [""];
    for (const w of t.split(/\s+/)) { const cur = ls[ls.length - 1]; if (cur && (cur + " " + w).length > mx) ls.push(w); else ls[ls.length - 1] = cur ? cur + " " + w : w; }
    const dy = 14, y0 = y + 4 - ((ls.length - 1) * dy) / 2;
    return `<text x="${x}" y="${y0}" font-size="12.5" font-weight="700">${ls.map((l, i) => `<tspan x="${x}" dy="${i ? dy : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  }
  const colorCat = c => (c.principal ? "#C8102E" : c.orient ? "#8c877c" : "#3F4A5A");

  /* Gráfico de mancuernas: TR medio con error estándar para palabras negativas y positivas. */
  function graficaTR(filas, w = 640) {
    const f = filas.filter(c => Number.isFinite(c.trNeg) && Number.isFinite(c.trPos));
    if (!f.length) return `<p class="hint">Sin datos suficientes.</p>`;
    const all = f.flatMap(c => [c.trNeg - (c.seNeg || 0), c.trNeg + (c.seNeg || 0), c.trPos - (c.sePos || 0), c.trPos + (c.sePos || 0)]);
    const lo = Math.floor((Math.min(...all) - 40) / 50) * 50, hi = Math.ceil((Math.max(...all) + 40) / 50) * 50;
    const W = w, L = w < 480 ? 104 : 158, Rr = 14, rh = 58, mx = w < 480 ? 13 : 19, T0 = 12, yF = T0 + f.length * rh, H = yF + 62, x = v => L + (W - L - Rr) * ((v - lo) / (hi - lo));
    let g = "";
    const paso = (hi - lo) > 600 ? 200 : (hi - lo) > 300 ? 100 : 50;
    for (let v = Math.ceil(lo / paso) * paso; v <= hi; v += paso) g += `<line x1="${x(v)}" x2="${x(v)}" y1="${T0}" y2="${yF}" stroke="#1A1A1A" stroke-opacity=".12"/><text x="${x(v)}" y="${yF + 16}" text-anchor="middle" font-size="11" fill="#3F4A5A">${v}</text>`;
    f.forEach((c, i) => {
      const y = T0 + i * rh + rh / 2, par = (a, b, col, se) => `<line x1="${x(a - se)}" x2="${x(a + se)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="2" stroke-opacity=".55"/><line x1="${x(a - se)}" x2="${x(a - se)}" y1="${y - 5}" y2="${y + 5}" stroke="${col}" stroke-opacity=".55"/><line x1="${x(a + se)}" x2="${x(a + se)}" y1="${y - 5}" y2="${y + 5}" stroke="${col}" stroke-opacity=".55"/>`;
      g += `${etiquetaSvg(c, 0, y, mx)}
        <line x1="${x(c.trNeg)}" x2="${x(c.trPos)}" y1="${y}" y2="${y}" stroke="#1A1A1A" stroke-width="5" stroke-opacity=".18"/>
        ${par(c.trNeg, 0, "#1A1A1A", c.seNeg || 0)}${par(c.trPos, 0, "#C8102E", c.sePos || 0)}
        <circle cx="${x(c.trNeg)}" cy="${y}" r="8" fill="#1A1A1A"/><circle cx="${x(c.trPos)}" cy="${y}" r="8" fill="#C8102E"/>
        <text x="${x(c.trNeg)}" y="${y - 14}" text-anchor="middle" font-size="11" font-weight="700">${fmt(c.trNeg)}</text><text x="${x(c.trPos)}" y="${y + 24}" text-anchor="middle" font-size="11" font-weight="700" fill="#8B0B1F">${fmt(c.trPos)}</text>`;
    });
    g += `<circle cx="${L}" cy="${yF + 50}" r="6" fill="#1A1A1A"/><text x="${L + 12}" y="${yF + 54}" font-size="11.5">${w < 480 ? "Negativas" : "Palabras negativas"}</text><circle cx="${L + (w < 480 ? 96 : 150)}" cy="${yF + 50}" r="6" fill="#C8102E"/><text x="${L + (w < 480 ? 108 : 162)}" y="${yF + 54}" font-size="11.5">${w < 480 ? "Positivas" : "Palabras positivas"}</text><text x="${W - Rr}" y="${yF + 32}" text-anchor="end" font-size="10.5" fill="#3F4A5A">ms · líneas = ± 1 error estándar</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tiempo de reacción medio por categoría de prime y valencia">${g}</svg>`;
  }

  /* Índice de cada categoría con IC al 95 %. */
  function graficaIndices(filas, w = 640) {
    const f = filas.filter(c => Number.isFinite(c.indice));
    if (!f.length) return `<p class="hint">Sin datos suficientes.</p>`;
    const m = Math.max(40, ...f.map(c => Math.abs(c.indice) + (c.ic95 || 0)));
    const lim = Math.ceil(m * 1.15 / 20) * 20, W = w, L = w < 480 ? 104 : 158, Rr = w < 480 ? 62 : 70, mx = w < 480 ? 13 : 19, rh = 58, T0 = 12, yF = T0 + f.length * rh, H = yF + 38, x = v => L + (W - L - Rr) * ((v + lim) / (2 * lim));
    let g = `<line x1="${x(0)}" x2="${x(0)}" y1="${T0}" y2="${yF}" stroke="#1A1A1A" stroke-width="2"/>`;
    const paso = lim > 160 ? 100 : lim > 80 ? 50 : 20;
    for (let v = -Math.floor(lim / paso) * paso; v <= lim; v += paso) if (v) g += `<line x1="${x(v)}" x2="${x(v)}" y1="${T0}" y2="${yF}" stroke="#1A1A1A" stroke-opacity=".1"/><text x="${x(v)}" y="${yF + 16}" text-anchor="middle" font-size="11" fill="#3F4A5A">${signo(v)}</text>`;
    f.forEach((c, i) => {
      const y = T0 + i * rh + rh / 2, col = colorCat(c);
      const x0 = x(0), x1 = x(c.indice);
      g += `${etiquetaSvg(c, 0, y, mx)}<rect x="${Math.min(x0, x1)}" y="${y - 10}" width="${Math.abs(x1 - x0)}" height="20" fill="${col}"/>
        ${Number.isFinite(c.ic95) ? `<line x1="${x(c.indice - c.ic95)}" x2="${x(c.indice + c.ic95)}" y1="${y}" y2="${y}" stroke="#1A1A1A" stroke-width="2"/><line x1="${x(c.indice - c.ic95)}" x2="${x(c.indice - c.ic95)}" y1="${y - 6}" y2="${y + 6}" stroke="#1A1A1A" stroke-width="2"/><line x1="${x(c.indice + c.ic95)}" x2="${x(c.indice + c.ic95)}" y1="${y - 6}" y2="${y + 6}" stroke="#1A1A1A" stroke-width="2"/>` : ""}
        <text x="${W - Rr + 8}" y="${y + 4}" font-size="12.5" font-weight="800">${signo(c.indice)} ms</text>`;
    });
    g += `<text x="${x(-lim)}" y="${yF + 32}" font-size="10.5" fill="#3F4A5A">← más negativa</text><text x="${W - Rr}" y="${yF + 32}" text-anchor="end" font-size="10.5" fill="#3F4A5A">más positiva →</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Índice de actitud automática por categoría con intervalo de confianza del 95 %">${g}</svg>`;
  }

  /* Tiempo de reacción ensayo a ensayo: permite ver fatiga, rachas y valores extremos. */
  function graficaEnsayos(s, w = 980) {
    const ts = s.trials.filter(t => t.tipo !== "practica" && Number.isFinite(t.rt));
    if (!ts.length) return `<p class="hint">Sin datos suficientes.</p>`;
    const top = Math.min(10000, Math.max(1200, Math.ceil(Math.max(...ts.map(t => t.rt)) / 200) * 200)), W = Math.min(980, w), H = 250, L = 44, B = 36, n = s.trials.filter(t => t.tipo !== "practica").length;
    const x = i => L + (W - L - 10) * (i / Math.max(1, n - 1)), y = v => 12 + (H - 12 - B) * (1 - Math.min(v, top) / top);
    let g = "", prev = null, ini = 0;
    const bloques = [...new Set(ts.map(t => t.bloque))];
    let acum = 0; const nb = {}; s.trials.filter(t => t.tipo !== "practica").forEach(t => { nb[t.bloque] = (nb[t.bloque] || 0) + 1; });
    bloques.forEach((b, k) => { const a = x(acum), z = x(acum + nb[b] - 1); if (k % 2 === 0) g += `<rect x="${a}" y="12" width="${Math.max(0, z - a)}" height="${H - 12 - B}" fill="#1A1A1A" fill-opacity=".05"/>`; g += `<text x="${(a + z) / 2}" y="${H - 18}" text-anchor="middle" font-size="10.5" fill="#3F4A5A">${s.trials.find(t => t.bloque === b).tipo === "orientacion" ? "orientación" : "bloque " + (b)}</text>`; acum += nb[b]; });
    for (let v = 0; v <= top; v += top > 6000 ? 2000 : top > 1600 ? 1000 : 400) g += `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#1A1A1A" stroke-opacity=".12"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10.5" fill="#3F4A5A">${v}</text>`;
    s.trials.filter(t => t.tipo !== "practica").forEach((t, i) => {
      if (!Number.isFinite(t.rt)) { if (!t.respondido) g += `<path d="M${x(i)} ${y(0) - 7}v7" stroke="#8B0B1F" stroke-width="2"/>`; return; }
      const col = t.val === "pos" ? "#C8102E" : "#1A1A1A";
      g += t.acierto ? `<circle cx="${x(i)}" cy="${y(t.rt)}" r="3.4" fill="${col}" fill-opacity=".8"/>` : `<path d="M${x(i) - 4} ${y(t.rt) - 4}l8 8m0-8l-8 8" stroke="${col}" stroke-width="2"/>`;
    });
    g += `<text x="${W - 10}" y="${H - 2}" text-anchor="end" font-size="10.5" fill="#3F4A5A">● acierto  ✕ error  | omisión · negro = negativa, rojo = positiva · ms</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tiempo de reacción de cada ensayo">${g}</svg>`;
  }

  $("#resCuerpo").addEventListener("error", e => {
    const im = e.target; if (!(im instanceof HTMLImageElement) || !im.closest(".est-marco")) return;
    im.hidden = true; const f = im.parentElement.querySelector(".est-falta"); if (f) f.hidden = false;
  }, true);
  /* URL de una imagen registrada: la de memoria si existe; si no, la de serie reconstruida desde persona y postura (nunca desde el archivo importado). */
  function urlImagen(s, t) {
    if (t.img && t.img.url) return t.img.url;
    const c = s.cfg.categorias.find(x => x.id === t.cat), p = t.img && t.img.persona, o = t.img && t.img.postura;
    if (!c || c.origen === "propio" || !/^[A-Za-z0-9_-]+$/.test(p || "") || !/^[a-z]+$/.test(o || "")) return "";
    return M.PERSONAS[p] ? `assets/primes/${M.PERSONAS[p].dir}/${p}-${o}.jpg` : `assets/primes/${p}-${o}.svg`;
  }
  const ROL = c => (c.principal ? "Categoría principal del índice" : c.orient ? "Línea base sin imagen (bloque de orientación)" : c.id === "desconocidos" ? "Comparación · sexo opuesto al del participante, el mismo que el de la pareja" : "Categoría de comparación");
  function estimulosSesion(s, filas) {
    const orden = M.ORIENTACIONES || [], resp = s.cfg.respuesta;
    const rtDe = ts => { const v = ts.filter(t => !M.clasificaEnsayo(t, resp)).map(t => t.rt); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
    const ts = s.trials.filter(t => t.tipo !== "practica");
    const cab = c => `<h3><i class="sw" style="background:${colorCat(c)}"></i>${esc(c.nombre)}${c.principal ? " ★" : ""}<span class="rol">${ROL(c)}</span></h3>`;
    const pie = (nombre, arr) => `<figcaption><b>${esc(nombre)}</b><small>${arr.length ? "TR medio " + fmt(rtDe(arr)) + " ms · " + arr.length + " ensayos" : "sin ensayos registrados"}</small></figcaption>`;
    const secciones = filas.map(c => {
      if (c.orient) {
        const ori = ts.filter(t => t.tipo === "orientacion");
        if (!ori.length) return "";
        return `<section class="est-cat">${cab(c)}<div class="est-fotos"><figure class="est-foto"><div class="est-marco ast" aria-label="Fila de asteriscos"><span>*****</span></div>${pie("Fila de asteriscos", ori)}</figure></div></section>`;
      }
      const vistas = new Map();
      for (const t of ts) if (t.cat === c.id && t.img && !vistas.has(t.img.id)) vistas.set(t.img.id, t);
      const imgs = [...vistas.values()].sort((a, b) => { const i = orden.findIndex(o => o.id === a.img.postura), j = orden.findIndex(o => o.id === b.img.postura); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
      return `<section class="est-cat">${cab(c)}<div class="est-fotos">${imgs.map(t0 => {
        const mine = ts.filter(t => t.tipo === "medida" && t.img && t.img.id === t0.img.id), nombre = (orden.find(o => o.id === t0.img.postura) || {}).nombre || "Imagen", u = urlImagen(s, t0);
        return `<figure class="est-foto"><div class="est-marco">${u ? `<img src="${esc(u)}" alt="${esc(c.nombre)}: ${esc(nombre)}" decoding="async">` : ""}<span class="est-falta"${u ? " hidden" : ""}>Imagen no disponible${s.importada ? " (no se incluye en el paquete)" : ""}</span></div>${pie(nombre, mine)}</figure>`;
      }).join("") || `<p class="hint">Esta sesión no registró imágenes de la categoría.</p>`}</div></section>`;
    }).join("");
    const pal = s.cfg.palabras || { positivas: [], negativas: [] };
    const col = (tit, cl, arr) => `<div class="est-col ${cl}"><h3>${tit}<span class="rol">${arr.length} palabras</span></h3><ul>${arr.map(w => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    return `<p class="hint">Cada encabezado usa el mismo nombre y color que las filas de los gráficos 03 y 04. Las fotografías se mostraron ${s.cfg.tiempos.primeMs} ms (los asteriscos, ${s.cfg.tiempos.primeOrientMs} ms) antes de cada palabra diana; el tiempo medio de reacción de cada estímulo solo incluye ensayos válidos.</p>
      ${secciones}
      <div class="est-dianas"><h3 class="est-sub">Palabras diana</h3><div class="est-cols">${col("Positivas", "pos", pal.positivas)}${col("Negativas", "neg", pal.negativas)}</div></div>`;
  }

  /* ---------- Medida explícita: estadísticos descriptivos entre ítems ---------- */
  const cuantil = (v, p) => { const a = [...v].sort((x, y) => x - y), h = (a.length - 1) * p, lo = Math.floor(h); return a[lo] + (a[Math.min(lo + 1, a.length - 1)] - a[lo]) * (h - lo); };
  function itemsExplicita(s) {
    const e = s.explicita, n = s.cfg.explicita.puntos;
    if (!e || !Array.isArray(e.respuestas)) return [];
    return e.respuestas.filter(x => x && Number.isInteger(x.valor)).map(x => { const [pos, neg] = String(x.item).split("|"); return { pos: pos || "", neg: neg || "", v: x.invertido ? n + 1 - x.valor : x.valor }; });
  }
  function descriptivos(v) {
    const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, med = cuantil(v, 0.5);
    const sd = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN;
    return { n, m, med, sd, q1: cuantil(v, 0.25), q3: cuantil(v, 0.75), mad: cuantil(v.map(x => Math.abs(x - med)), 0.5), min: Math.min(...v), max: Math.max(...v) };
  }
  /* Perfil del diferencial semántico: un ítem por fila, polo negativo a la izquierda y positivo a la derecha (ya recodificado). */
  function graficaExplicita(items, n, d, w = 640) {
    const W = w, L = w < 480 ? 92 : 132, R = L, rh = 24, T = 30, H = T + items.length * rh + 34, x = v => L + 10 + (W - L - R - 20) * ((v - 1) / (n - 1));
    let g = "";
    for (let k = 1; k <= n; k++) g += `<line x1="${x(k)}" x2="${x(k)}" y1="${T - 6}" y2="${H - 30}" stroke="#1A1A1A" stroke-opacity="${k === (n + 1) / 2 ? ".35" : ".1"}"${k === (n + 1) / 2 ? ' stroke-dasharray="3 3"' : ""}/><text x="${x(k)}" y="${H - 14}" text-anchor="middle" font-size="11" fill="#3F4A5A">${k}</text>`;
    g += `<rect x="${x(d.q1)}" y="${T - 6}" width="${Math.max(2, x(d.q3) - x(d.q1))}" height="${H - 30 - T + 6}" fill="#C8102E" fill-opacity=".07"/>`;
    g += `<line x1="${x(d.m)}" x2="${x(d.m)}" y1="${T - 10}" y2="${H - 30}" stroke="#C8102E" stroke-width="2"/><text x="${x(d.m)}" y="${T - 14}" text-anchor="middle" font-size="11" font-weight="800" fill="#8B0B1F">media ${fmt(d.m, 2)}</text>`;
    const pts = [];
    items.forEach((it, i) => {
      const y = T + i * rh + rh / 2; pts.push(`${x(it.v)},${y}`);
      g += `<text x="${L - 4}" y="${y + 4}" text-anchor="end" font-size="11.5" fill="#3F4A5A">${esc(it.neg)}</text><text x="${W - R + 4}" y="${y + 4}" font-size="11.5" fill="#3F4A5A">${esc(it.pos)}</text>`;
    });
    g += `<polyline points="${pts.join(" ")}" fill="none" stroke="#1A1A1A" stroke-opacity=".35" stroke-width="1.5"/>`;
    items.forEach((it, i) => { const y = T + i * rh + rh / 2; g += `<circle cx="${x(it.v)}" cy="${y}" r="6" fill="${it.v > (n + 1) / 2 ? "#C8102E" : it.v < (n + 1) / 2 ? "#1A1A1A" : "#8c877c"}" stroke="#FAF9F6" stroke-width="1.5"/>`; });
    g += `<text x="${L - 4}" y="${H - 2}" text-anchor="end" font-size="10.5" fill="#3F4A5A">← polo negativo</text><text x="${W - R + 4}" y="${H - 2}" font-size="10.5" fill="#3F4A5A">polo positivo →</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil de respuestas a los ${items.length} pares de adjetivos, recodificadas de 1 (polo negativo) a ${n} (polo positivo)">${g}</svg>`;
  }
  /* Correspondencia entre personas: índice automático frente a valoración explícita, solo sesiones elegibles del mismo protocolo. */
  const pearson = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa && sb ? sab / Math.sqrt(sa * sb) : NaN; };
  const rangos = v => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), r = new Array(v.length); for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  function puntosCorrespondencia(s) {
    return sesiones.filter(x => x.protocoloSha256 && x.protocoloSha256 === s.protocoloSha256).map(x => { const r = M.resume(x); return { id: x.id, part: x.participante, ix: r.principal ? r.principal.indice : NaN, ex: r.explicita, ok: r.elegible }; })
      .filter(p => p.ok && Number.isFinite(p.ix) && Number.isFinite(p.ex));
  }
  function graficaCorrespondencia(ps, actual, n, w = 640) {
    const W = w, L = 52, Rr = 14, H = Math.max(260, Math.round(w * 0.82)), B = 40, T = 14;
    const m = Math.max(40, ...ps.map(p => Math.abs(p.ix))), lim = Math.ceil(m * 1.15 / 20) * 20;
    const x = v => L + (W - L - Rr) * ((v + lim) / (2 * lim)), y = v => T + (H - T - B) * (1 - (v - 1) / (n - 1));
    let g = `<line x1="${x(0)}" x2="${x(0)}" y1="${T}" y2="${H - B}" stroke="#1A1A1A" stroke-width="1.5"/><line x1="${L}" x2="${W - Rr}" y1="${y((n + 1) / 2)}" y2="${y((n + 1) / 2)}" stroke="#1A1A1A" stroke-opacity=".35" stroke-dasharray="3 3"/>`;
    for (let k = 1; k <= n; k++) g += `<text x="${L - 8}" y="${y(k) + 4}" text-anchor="end" font-size="10.5" fill="#3F4A5A">${k}</text>`;
    g += `<text transform="rotate(-90)" x="${-(T + (H - T - B) / 2)}" y="12" text-anchor="middle" font-size="10.5" fill="#3F4A5A">valoración explícita media (1–${n}) →</text>`;
    const paso = lim > 160 ? 100 : lim > 80 ? 50 : 20;
    for (let v = -Math.floor(lim / paso) * paso; v <= lim; v += paso) g += `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H - B}" stroke="#1A1A1A" stroke-opacity=".08"/><text x="${x(v)}" y="${H - B + 16}" text-anchor="middle" font-size="10.5" fill="#3F4A5A">${signo(v)}</text>`;
    ps.filter(p => p.id !== actual).forEach(p => { g += `<circle cx="${x(p.ix)}" cy="${y(p.ex)}" r="6" fill="#1A1A1A" fill-opacity=".75"><title>${esc(p.part)}: ${signo(p.ix)} ms · ${fmt(p.ex, 2)}</title></circle>`; });
    ps.filter(p => p.id === actual).forEach(p => { g += `<circle cx="${x(p.ix)}" cy="${y(p.ex)}" r="8" fill="#C8102E" stroke="#FAF9F6" stroke-width="2"><title>Esta sesión: ${signo(p.ix)} ms · ${fmt(p.ex, 2)}</title></circle>`; });
    g += `<text x="${L}" y="${H - 4}" font-size="10.5" fill="#3F4A5A">${w < 480 ? "← índice más negativo (ms)" : "← índice automático más negativo (ms)"}</text><text x="${W - Rr}" y="${H - 4}" text-anchor="end" font-size="10.5" fill="#3F4A5A">más positivo →</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dispersión del índice automático frente a la valoración explícita media en ${ps.length} sesiones">${g}</svg>`;
  }

  function pintaSesion() {
    const s = sesiones.find(x => x.id === $("#selSesion").value); if (!s) return;
    const total = $("#resCuerpo").clientWidth || 640, cwFull = Math.max(320, total - 34), cw = Math.max(320, Math.min(640, total < 860 ? total - 34 : (total - 14) * 0.55 - 34));
    const r = M.resume(s), d = r.principal, c = s.cfg, sig = r.elegible ? significancia(d) : "nd", umbral = c.respuesta.umbralErrores;
    const cats = Object.values(r.porCategoria), nomD = d ? d.nombre : "la categoría principal";
    const nombreMin = nomD.charAt(0).toLowerCase() + nomD.slice(1);
    const filas = [...cats, { nombre: "Asteriscos (orientación)", orient: true, ...r.orientacion }];
    const minN = Math.min(...cats.flatMap(x => [x.nNeg, x.nPos]));
    const sinTexto = { pos: `Tras ver «${esc(nombreMin)}», el tiempo medio de respuesta fue <b>mayor en las palabras negativas</b> (${fmt(d?.trNeg)} ms) que en las positivas (${fmt(d?.trPos)} ms). Es una diferencia de latencias en esta sesión; por sí sola no establece qué actitud tiene la persona ni descarta otras explicaciones (atención, familiaridad, velocidad de respuesta).`,
      neg: `Tras ver «${esc(nombreMin)}», el tiempo medio de respuesta fue <b>menor en las palabras negativas</b> (${fmt(d?.trNeg)} ms) que en las positivas (${fmt(d?.trPos)} ms). Es una diferencia de latencias en esta sesión; por sí sola no establece qué actitud tiene la persona ni descarta otras explicaciones.`,
      nulo: `Tras ver «${esc(nombreMin)}», los tiempos medios de respuesta a palabras negativas (${fmt(d?.trNeg)} ms) y positivas (${fmt(d?.trPos)} ms) no se distinguen con claridad. No equivale a «indiferencia» ni a «ausencia de actitud»: con pocos ensayos un resultado individual es muy ruidoso.`,
      nd: r.elegible || !Number.isFinite(d && d.indice) ? "No hay suficientes ensayos válidos para calcular el índice de la categoría principal." : `La sesión no es elegible para el análisis (${esc(r.motivoNoElegible)}). Tras ver «${esc(nombreMin)}», la diferencia observada de latencias fue ${signo(d.indice)} ms; se muestra solo como descripción de esta sesión.` }[sig];
    const lo = d && Number.isFinite(d.ic95) ? d.indice - d.ic95 : NaN, hi = d && Number.isFinite(d.ic95) ? d.indice + d.ic95 : NaN;
    const dentro = r.temporizacion.dentroDeUnFotograma, tact = s.vias ? s.vias.some(v => v !== "teclado") : s.tactil;
    const checks = [
      [r.excluido ? "warn" : "ok", r.excluido ? `Errores: ${fmt(r.tasaErrores, 1)} %, igual o por encima del umbral (${umbral} %). En el estudio esta sesión se excluiría del análisis.` : `Errores: ${fmt(r.tasaErrores, 1)} %, por debajo del umbral de exclusión${umbral ? ` (${umbral} %)` : " (sin exclusión)"}.`],
      [dentro >= 95 ? "ok" : "warn", `Prime solicitado de ${c.tiempos.primeMs} ms: mediana real de ${fmt(r.temporizacion.medianaPrimeMs, 1)} ms y ${fmt(dentro, 0)} % de las imágenes dentro de ±1 fotograma.${dentro >= 95 ? "" : " El dispositivo mostró las imágenes con irregularidades: repita en otro equipo si necesita rigor temporal."}`],
      [minN >= 8 ? "ok" : "warn", `Ensayos válidos por celda (imagen × tipo de palabra): mínimo ${minN}.${minN >= 8 ? "" : " Con menos de 8 el índice individual es muy inestable; añada bloques o repeticiones."}`],
      [s.refrescoFiable === false ? "warn" : "ok", s.refrescoFiable === false ? "No se pudo medir la frecuencia de refresco de la pantalla; se asumieron 60 Hz. Los tiempos de esta sesión no son fiables." : `Frecuencia de refresco medida: ${fmt(1000 / (s.refrescoMs || 16.7), 0)} Hz.`],
      [(s.interrupciones || []).length ? "warn" : "ok", (s.interrupciones || []).length ? `${s.interrupciones.length} interrupción(es) (pérdida de foco o salida): el ensayo en curso se repitió. Consulte los intentos en la exportación.` : "Sin interrupciones."],
      [r.anticipados ? "warn" : "ok", r.anticipados ? `${r.anticipados} respuesta(s) en menos de ${c.respuesta.tiempoMinMs} ms: posibles anticipaciones sin leer la palabra (excluidas del índice).` : (c.respuesta.tiempoMinMs ? `Sin respuestas anticipadas (menos de ${c.respuesta.tiempoMinMs} ms).` : "Sin criterio de anticipación activo.")],
      [tact ? "info" : "ok", tact ? "Respuesta táctil: la pantalla añade latencia y ruido. No mezcle en un mismo análisis sesiones táctiles y con teclado." : "Respuesta con teclado: menor latencia y más fiable para tiempos de reacción."],
    ];
    const ic = { ok: "✓", warn: "!", info: "i" };
    const exp = Number.isFinite(r.explicita) ? r.explicita : null, pts = c.explicita.puntos;
    const nSes = sesiones.length;

    const cwMitad = Math.max(320, Math.min(560, total < 860 ? total - 34 : (total - 14) / 2 - 34));
    let nPanel = 0; const N = () => String(++nPanel).padStart(2, "0");
    const itemsExp = exp !== null ? itemsExplicita(s) : [], dExp = itemsExp.length ? descriptivos(itemsExp.map(i => i.v)) : null;
    const corr = exp !== null ? puntosCorrespondencia(s) : [], nCorr = corr.length;
    const rP = nCorr >= 3 ? pearson(corr.map(p => p.ix), corr.map(p => p.ex)) : NaN, rS = nCorr >= 3 ? pearson(rangos(corr.map(p => p.ix)), rangos(corr.map(p => p.ex))) : NaN;
    const fr = v => (Number.isFinite(v) ? (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "no calculable");
    const sobre = dExp ? itemsExp.filter(i => i.v > (pts + 1) / 2).length : 0, bajo = dExp ? itemsExp.filter(i => i.v < (pts + 1) / 2).length : 0;
    $("#resCuerpo").innerHTML = `
    <div class="hero-res">
      <div class="hr-main">
        <small>Índice de actitud automática · ${esc(nomD)}</small>
        <strong>${Number.isFinite(d?.indice) ? signo(d.indice) + " ms" : "—"}</strong>
        <span class="pill ${sig}">${SIG[sig]}</span>
        ${sig !== "nd" ? `<p class="ic">Intervalo aproximado al 95 % (exploratorio): de ${signo(lo)} a ${signo(hi)} ms. Supone ensayos independientes, lo que no se cumple del todo (las palabras e imágenes se repiten); no es una prueba de actitud individual.</p>` : ""}
      </div>
      <div class="hr-gauge">${indicador(d, sig)}</div>
    </div>
    ${!r.elegible ? `<div class="aviso-res"><b>Sesión no elegible para el análisis.</b> Motivo: ${esc(r.motivoNoElegible)}. El índice mostrado es solo descriptivo y no debe incluirse en la muestra.</div>` : ""}
    ${r.excluido ? `<div class="aviso-res"><b>Sesión que se excluiría del análisis.</b> Hubo un ${fmt(r.tasaErrores, 1)} % de errores (umbral ${umbral} %). Revise la calidad de los datos antes de interpretar el índice.</div>` : ""}
    <div class="panel"><div class="panelhead"><h2>${N()} / En palabras sencillas</h2></div><p class="lectura">${sinTexto}</p>
      <p class="hint">El índice es la diferencia entre el tiempo medio de respuesta a palabras negativas y a palabras positivas tras la categoría principal (${c.respuesta.soloAciertos ? "solo ensayos acertados" : "incluye ensayos con error: no es la regla de referencia"}). Un número mayor significa que las palabras negativas se respondieron comparativamente más despacio.</p></div>

    <div class="tarjetas">
      <article class="tarjeta"><span class="n">01</span><h3>Qué se ha medido</h3><p>Cada imagen se muestra solo ${c.tiempos.primeMs} ms. En el paradigma, una evaluación positiva de la persona fotografiada facilitaría clasificar palabras positivas y entorpecería las negativas, y una negativa produciría lo contrario; la diferencia de latencias es un indicador indirecto y puede reflejar también otros procesos.</p></article>
      <article class="tarjeta"><span class="n">02</span><h3>Qué dice el estudio</h3><p>McNulty et al. (2013) siguieron a 135 parejas recién casadas durante 4 años. La actitud automática hacia la pareja no se relacionó con la explícita (r = 0,00) y predijo los cambios en la satisfacción matrimonial (r = 0,13); la explícita no.</p></article>
      <article class="tarjeta"><span class="n">03</span><h3>Qué no significa</h3><p>No es un diagnóstico ni una medida de «cuánto quiere» a alguien. Un índice individual es ruidoso y solo cobra sentido al compararlo con el de una muestra: por eso el estudio estandarizó los índices sobre todas las parejas.</p></article>
    </div>

    <div class="panel estim"><div class="panelhead"><h2>${N()} / Estímulos de la sesión</h2><span class="badge">primes y palabras diana</span></div>${estimulosSesion(s, filas)}</div>

    <div class="layout res">
      <figure class="panel chartcard"><div class="panelhead"><h2>${N()} / Tiempo de reacción por imagen y palabra</h2><span class="badge">${r.nEnsayos} ensayos</span></div>${graficaTR(filas, cwMitad)}<figcaption class="hint">Cada fila compara cuánto tardó en responder a palabras negativas y positivas tras ese tipo de imagen. Cuanto más separados están los puntos, mayor es el efecto. ★ = principal del índice.</figcaption></figure>
      <figure class="panel chartcard"><div class="panelhead"><h2>${N()} / Índice por categoría</h2><span class="badge">IC 95 %</span></div>${graficaIndices(filas, cwMitad)}<figcaption class="hint">Barra = índice (negativas − positivas); la línea negra es su intervalo de confianza al 95 %. Si cruza el 0, el efecto no se distingue de cero. «Asteriscos» es la línea base sin imagen; no hay garantía de que sea 0, porque las palabras difieren en velocidad de clasificación.</figcaption></figure>
    </div>
    ${dExp ? `<div class="layout res exp-res">
      <figure class="panel chartcard"><div class="panelhead"><h2>${N()} / Lo que declara: medida explícita</h2><span class="badge">${esc(s.explicita.objeto)}</span></div>
        <div class="exp-cuerpo">
          <div class="descr">
            <div><b>${fmt(dExp.m, 2)}<small> / ${pts}</small></b><span>media</span></div>
            <div><b>${fmt(dExp.med, 1)}</b><span>mediana</span></div>
            <div><b>${fmt(dExp.sd, 2)}</b><span>desviación típica</span></div>
            <div><b>${fmt(dExp.q1, 1)}–${fmt(dExp.q3, 1)}</b><span>rango intercuartílico</span></div>
            <div><b>${fmt(dExp.mad, 1)}</b><span>desviación absoluta mediana</span></div>
            <div><b>${sobre}<small> / ${dExp.n}</small></b><span>pares en el polo positivo</span></div>
          </div>
          ${graficaExplicita(itemsExp, pts, dExp, cwMitad)}
        </div>
        <figcaption class="hint">Cada fila es un par de adjetivos, recodificado para que el polo positivo quede siempre a la derecha (${pts} = más positivo). La línea roja marca la media y la banda sombreada el rango intercuartílico; ${sobre} pares quedan por encima del punto medio, ${bajo} por debajo y ${dExp.n - sobre - bajo} en él. Estos estadísticos describen cómo se distribuyen las respuestas de esta persona entre los ${dExp.n} pares; no miden la fiabilidad de la escala. La consistencia interna (α de Cronbach) y el análisis factorial necesitan las respuestas de una muestra de participantes y deben calcularse sobre el paquete consolidado.</figcaption></figure>
      <figure class="panel chartcard"><div class="panelhead"><h2>${N()} / Automático frente a explícito</h2><span class="badge">${nCorr} ${nCorr === 1 ? "sesión" : "sesiones"}</span></div>
        <div class="exp-cuerpo">
          <div class="descr dos">
            <div><b>${signo(d && d.indice)}<small> ms</small></b><span>índice automático (esta sesión)</span></div>
            <div><b>${fmt(exp, 2)}<small> / ${pts}</small></b><span>valoración explícita (esta sesión)</span></div>
          </div>
          ${nCorr ? graficaCorrespondencia(corr, s.id, pts, cwMitad) : `<p class="hint">Esta sesión no es elegible o no tiene índice principal; no se representa.</p>`}
        </div>
        <figcaption class="hint">Cada punto es una sesión elegible con el mismo protocolo (huella SHA-256 de la configuración); el rojo es la sesión seleccionada. Eje horizontal: índice automático (negativas − positivas, ms); eje vertical: media explícita. ${nCorr >= 3 ? `Con ${nCorr} sesiones: r de Pearson = ${fr(rP)}; ρ de Spearman = ${fr(rS)}. Son coeficientes descriptivos, sin contraste de hipótesis; con pocas sesiones son muy inestables.` : `La correspondencia entre ambas medidas es una relación entre personas: con ${nCorr === 1 ? "una sola sesión" : nCorr + " sesiones"} no puede estimarse. Los coeficientes aparecerán con 3 sesiones elegibles o más.`} En McNulty et al. (2013) la actitud automática hacia la pareja no se relacionó con la explícita (r = 0,00); los autores lo interpretan en términos de motivación y deseabilidad, pero no es la única explicación posible, ya que son medidas distintas con error de medición.</figcaption></figure>
    </div>` : ""}

    <figure class="panel chartcard"><div class="panelhead"><h2>${N()} / Ensayo a ensayo</h2><span class="badge">calidad del registro</span></div>${graficaEnsayos(s, cwFull)}<figcaption class="hint">Cada punto es un ensayo. Sirve para detectar cansancio (los tiempos suben), distracciones (puntos muy altos) o rachas de errores.</figcaption></figure>

    <div class="panel d"><div class="panelhead"><h2>${N()} / Resultados por categoría</h2></div>
      <div class="tabla-envuelta"><table id="tablaRes"><caption class="sr">Tiempos de reacción medios e índice por categoría de prime</caption><thead><tr><th scope="col">Imagen</th><th scope="col" class="num">TR neg.</th><th scope="col" class="num">TR pos.</th><th scope="col" class="num">Índice</th><th scope="col" class="num">± IC 95 %</th><th scope="col" class="num">n neg + pos</th></tr></thead><tbody>
      ${filas.map(x => `<tr><th scope="row" class="fnom">${esc(x.nombre)}${x.principal ? " ★" : ""}</th><td class="num">${fmt(x.trNeg)}</td><td class="num">${fmt(x.trPos)}</td><td class="num"><b>${signo(x.indice)}</b></td><td class="num">${Number.isFinite(x.ic95) ? "± " + fmt(x.ic95) : "—"}</td><td class="num">${x.nNeg} + ${x.nPos}</td></tr>`).join("")}</tbody></table></div>
      <p class="hint">Tiempos en milisegundos. Las categorías sin ★ son de comparación: permiten comprobar si el efecto es específico de la categoría principal (★).</p></div>

    <div class="calidad"><div class="panelhead"><h2>${N()} / Calidad de los datos</h2></div>
      <div class="kpis">
        <div><b>${r.nValidos}<small> / ${r.nEnsayos}</small></b><span>ensayos válidos</span></div>
        <div><b>${fmt(r.tasaErrores, 1)} %</b><span>errores y tiempos agotados</span></div>
        <div><b>${fmt(r.trMediana)}<small> ms</small></b><span>TR mediano (aciertos)</span></div>
        <div><b>${fmt(r.temporizacion.medianaPrimeMs, 0)}<small> ms</small></b><span>prime real (mediana)</span></div>
        <div><b>${fmt(1000 / s.refrescoMs, 0)}<small> Hz</small></b><span>frecuencia de pantalla</span></div>
      </div>
      <ul class="checks">${checks.map(([k, t]) => `<li class="${k}"><i aria-hidden="true">${ic[k]}</i><span>${esc(t)}</span></li>`).join("")}</ul></div>

    <div class="panel d siguientes"><div class="panelhead"><h2>${N()} / Siguiente paso</h2></div>
      <ol>
        <li><b>Descargue los datos.</b> «Ensayos .csv» tiene un registro por ensayo; «Resumen .csv» una fila por sesión, con los índices por categoría.</li>
        <li><b>Recoja más participantes.</b> Esta sesión es una sola persona (${nSes} en esta pestaña). El resumen exporta el índice de cada sesión en milisegundos; el análisis grupal debe hacerse sobre el conjunto consolidado, con el mismo protocolo en todas las sesiones, y no sobre una puntuación estandarizada de esta pestaña.</li>
        <li><b>Analice y compare.</b> Contraste el índice de la categoría principal con los de las categorías de comparación y con el del bloque de orientación (prime neutro).</li>
      </ol>
      <div class="actions"><button type="button" class="btn red" id="dl2">Descargar ensayos .csv ↓</button><button type="button" class="btn red" id="dl3">Descargar resumen .csv ↓</button><a class="btn primary" href="#tarea">Nueva sesión →</a></div></div>`;
    $("#dl2").onclick = () => $("#dlEnsayos").click(); $("#dl3").onclick = () => $("#dlResumen").click();
  }

  /* Importación de un Paquete completo .json: reconstruye las sesiones para volver a verlas. Las URL de imagen nunca se toman del archivo. */
  const LIM_PAQUETE = 50 * 1024 * 1024;
  function sesionDesdePaquete(x) {
    if (!x || typeof x.id !== "string" || !Array.isArray(x.ensayos) || !x.cfg || typeof x.cfg !== "object") return null;
    const cfg = M.normalizaConfig(x.cfg), dv = x.dispositivo || {};
    const num = v => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
    const trials = x.ensayos.filter(t => t && typeof t === "object" && ["practica", "orientacion", "medida"].includes(t.tipo)).map(t => {
      const { incluido_en_estimando, clasificacion, ...resto } = t;
      return { ...resto, rt: num(t.rt), acierto: t.acierto === true, respondido: t.respondido === true, img: t.img && typeof t.img === "object" ? { id: String(t.img.id || ""), persona: t.img.persona ? String(t.img.persona) : "", postura: t.img.postura ? String(t.img.postura) : "" } : null };
    });
    const ex = x.explicita && Array.isArray(x.explicita.respuestas) ? { objeto: String(x.explicita.objeto || cfg.explicita.objeto), puntos: cfg.explicita.puntos, polaridad: x.explicita.polaridad, respuestas: x.explicita.respuestas.filter(r => r && typeof r === "object").map(r => ({ item: String(r.item || ""), valor: r.valor, invertido: r.invertido === true })) } : null;
    return {
      id: x.id, participante: String(x.participante || "sin código").slice(0, 60), inicio: x.inicio || new Date().toISOString(), fin: x.fin || null, completa: x.completa === true,
      recuperada: false, importada: true, esquema: x.esquema || null, versionApp: x.version_app || null, protocoloSha256: typeof x.protocolo_sha256 === "string" ? x.protocolo_sha256 : null,
      consentimiento: x.consentimiento || null, semilla: x.semilla, lados: x.lados, cfg, trials, explicita: ex, interrupciones: Array.isArray(x.interrupciones) ? x.interrupciones : [],
      pantalla: dv.pantalla || null, cambiosTamano: dv.cambiosTamano || 0, refrescoMs: num(dv.refrescoMs) || 1000 / 60, refrescoFiable: dv.refrescoFiable === true ? true : dv.refrescoFiable === false ? false : undefined,
      refrescoDetalle: dv.refrescoDetalle || null, tactil: dv.tactil === true, vias: Array.isArray(dv.vias) ? dv.vias.map(String) : [], agente: String(dv.agente || ""),
    };
  }
  function avisoRes(txt, err) { const a = $("#avisoRes"); a.textContent = txt; a.classList.toggle("err", !!err); a.hidden = false; }
  function abrePaquete() { $("#fPaquete").value = ""; $("#fPaquete").click(); }
  $("#cargaPaquete").addEventListener("click", abrePaquete);
  $("#cargaPaquete0").addEventListener("click", abrePaquete);
  $("#fPaquete").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      if (f.size > LIM_PAQUETE) throw new Error("El archivo supera 50 MB.");
      const j = JSON.parse(await f.text());
      if (!j || j.app !== "mediaPriming" || !Array.isArray(j.sesiones)) throw new Error("No es un paquete completo de mediaPriming.");
      let n = 0, rep = 0, mal = 0;
      for (const x of j.sesiones) {
        if (x && sesiones.some(s => s.id === x.id)) { rep++; continue; }
        let s = null; try { s = sesionDesdePaquete(x); if (s) M.resume(s); } catch { s = null; }
        if (!s) { mal++; continue; }
        sesiones.push(s); n++;
      }
      if (n) { pintaResultados(); $("#selSesion").value = sesiones[sesiones.length - 1].id; window.Selectores && window.Selectores.refresca(); pintaSesion(); }
      avisoRes(`Paquete cargado: ${n} sesión(es) añadida(s)${rep ? `, ${rep} ya presente(s)` : ""}${mal ? `, ${mal} no válida(s)` : ""}. Las sesiones importadas solo se muestran en esta pestaña; no se copian a la memoria local del navegador.`);
    } catch (err) { avisoRes(`No se pudo cargar el paquete: ${err.message || err}`, true); }
  });

  $("#dlEnsayos").addEventListener("click", () => { descarga("mediapriming-ensayos.csv", M.csvEnsayos(sesiones), "text/csv;charset=utf-8"); sinGuardar = false; });
  $("#dlPaquete").addEventListener("click", () => { descarga("mediapriming-paquete.json", M.paqueteJson(sesiones, { version_app: versionApp() }), "application/json"); sinGuardar = false; });
  $("#dlInterrup").addEventListener("click", () => descarga("mediapriming-interrupciones.csv", M.csvInterrupciones(sesiones), "text/csv;charset=utf-8"));
  $("#dlResumen").addEventListener("click", () => { descarga("mediapriming-resumen.csv", M.csvResumen(sesiones), "text/csv;charset=utf-8"); });
  $("#dlFicha").addEventListener("click", () => {
    const s = sesiones.find(x => x.id === $("#selSesion").value); if (!s) return;
    const { trials, agente, ...resto } = s;
    descarga(`mediapriming-ficha-${s.id}.json`, JSON.stringify({ app: "mediaPriming", ...resto, agente, resumen: M.resume(s) }, (k, v) => (typeof v === "number" && !Number.isFinite(v) ? null : v), 2), "application/json");
  });
  $("#borra").addEventListener("click", () => {
    if (!confirm("¿Borrar todas las sesiones de esta pestaña? Descargue antes los datos si los necesita.")) return;
    Almacen.vacia().then(ok => {
      if (!ok) { alert("No se pudo vaciar la copia local de este navegador. Las sesiones se conservan en esta pestaña; descargue los datos y reintente."); return; }
      sesiones.length = 0; sinGuardar = false; pintaResultados();
    });
  });
  $("#limpiaPuesto").addEventListener("click", () => {
    if (ejecutando) return;
    if (sinGuardar && !confirm("Hay sesiones sin descargar en esta pestaña. ¿Limpiar el puesto de todos modos? Se liberarán las fotografías cargadas y el código de participante.")) return;
    if (!sinGuardar && !confirm("¿Limpiar el puesto? Se liberarán las fotografías cargadas en memoria y el código de participante.")) return;
    Object.keys(propias).forEach(k => { propias[k].forEach(m => URL.revokeObjectURL(m.url)); delete propias[k]; });
    pendRevocar.splice(0).forEach(u => URL.revokeObjectURL(u));
    cacheImg = new Map();
    $("#pId").value = "P-" + idAleatorio(6); $("#consent").checked = false;
    pintaCategorias(); marcaPersonalizado(); refresca(); actualizaBoton();
  });
  window.addEventListener("beforeunload", e => { if (sinGuardar) { e.preventDefault(); e.returnValue = ""; } });

  /* ================= Arranque ================= */
  construyeSliders(); poblarFormulario(); refresca(); ir();
  Almacen.lista().then(rec => {
    const nuevas = rec.filter(r => r && r.id && r.trials && !sesiones.some(x => x.id === r.id));
    if (!nuevas.length) return;
    nuevas.forEach(r => { r.recuperada = true; r.completa = !!r.completa; r.vias = [...new Set(r.trials.map(t => t.via).filter(Boolean))]; sesiones.push(r); });
    sinGuardar = true; pintaResultados();
    avisoCfg(`Se recuperaron ${nuevas.length} sesión(es) de una ejecución anterior desde la copia local de este navegador (las interrumpidas figuran como incompletas). Descargue el paquete .json o los CSV y use «Borrar datos» cuando los haya conciliado.`);
  });
  mideRefresco().then(m => { refrescoMs = m; refresca(); });
  // Gancho de pruebas automáticas (solo lectura/escritura de configuración)
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) globalThis.__mediaPriming = { get cfg() { return cfg; }, sesiones, propias };
})();
