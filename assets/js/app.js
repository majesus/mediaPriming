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
  const propias = {};            // { catId: [{id, nombre, url}] } — solo en memoria
  const sesiones = [];           // sesiones de esta pestaña
  let ejecutando = false, sinGuardar = false, refrescoMs = 1000 / 60;

  /* ================= Configuración: enlace con el formulario ================= */
  const get = (o, p) => p.split(".").reduce((x, k) => x[k], o);
  function set(o, p, v) { const ks = p.split("."); const u = ks.pop(); ks.reduce((x, k) => x[k], o)[u] = v; }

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
  }
  function poblarFormulario() {
    $$("[data-k]").forEach(el => escribeCampo(el, get(cfg, el.dataset.k)));
    $("#preset").value = cfg.preset;
    pintaCategorias();
  }
  function marcaPersonalizado() {
    if (cfg.preset !== "personalizado") {
      cfg.preset = "personalizado";
      if (!$("#preset option[value=personalizado]")) $("#preset").add(new Option("Personalizado", "personalizado"));
      $("#preset").value = "personalizado";
    }
  }

  $("#preset").append(...Object.entries(M.PRESETS).map(([k, v]) => new Option(v.nombre, k)));
  $("#preset").addEventListener("change", e => {
    cfg = M.crearConfig(e.target.value);
    poblarFormulario(); refresca();
  });

  document.addEventListener("input", e => {
    const el = e.target.closest("[data-k]");
    if (!el || !$("#config").contains(el) || el.hasAttribute("data-tecla")) return;
    set(cfg, el.dataset.k, leeCampo(el));
    marcaPersonalizado(); refresca();
  });
  document.addEventListener("change", e => {
    const el = e.target.closest("[data-k]");
    if (!el || !$("#config").contains(el) || el.hasAttribute("data-tecla") || el.dataset.t !== "int") return;
    // normaliza el número mostrado al límite del campo
    const min = el.min !== "" ? +el.min : -Infinity, max = el.max !== "" ? +el.max : Infinity;
    const v = Math.min(max, Math.max(min, leeCampo(el)));
    set(cfg, el.dataset.k, v); el.value = v; refresca();
  });

  // Captura de teclas de respuesta
  $$("[data-tecla]").forEach(el => {
    el.addEventListener("keydown", e => {
      if (e.key === "Tab" || e.key === "Escape" || e.key === "Shift") return;
      e.preventDefault(); e.stopPropagation();
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      set(cfg, el.dataset.k, k); el.value = k; marcaPersonalizado(); refresca();
    });
    el.addEventListener("focus", () => el.select());
  });

  $("#restPalabras").addEventListener("click", () => {
    cfg.palabras = M.clone(M.DEFAULTS.palabras); poblarFormulario(); marcaPersonalizado(); refresca();
  });

  /* ---------- Categorías de prime ---------- */
  function urlsDe(c) { return c.origen === "propio" ? propias[c.id] || [] : M.imagenesPorDefecto(c.id); }
  const tieneDefecto = id => ["pareja", "yo", "desconocidos"].includes(id);

  function pintaCategorias() {
    const caja = $("#listaCat"); caja.replaceChildren();
    cfg.categorias.forEach((c, i) => {
      const d = document.createElement("div"); d.className = "cat"; d.dataset.i = i;
      const ims = urlsDe(c);
      d.innerHTML = `
        <div class="fila"><div><label for="cn${i}">Nombre de la categoría</label><input id="cn${i}" type="text" maxlength="60" value="${esc(c.nombre)}" data-cat="nombre"></div>
        <div><label for="co${i}">Imágenes</label><select id="co${i}" data-cat="origen">
          <option value="defecto"${c.origen === "defecto" ? " selected" : ""}${tieneDefecto(c.id) ? "" : " disabled"}>Siluetas por defecto</option>
          <option value="propio"${c.origen === "propio" ? " selected" : ""}>Subidas por el investigador</option></select></div></div>
        <div class="opc"><label class="chk"><input type="checkbox" data-cat="activa"${c.activa ? " checked" : ""}><span>Usar en la tarea</span></label>
        <label class="chk"><input type="checkbox" data-cat="diana"${c.diana ? " checked" : ""}><span>Diana del índice</span></label></div>
        ${c.origen === "propio" ? `<label for="cf${i}">Archivos de imagen <small>(PNG, JPG, WebP o SVG; hasta 8 MB cada uno)</small></label><input id="cf${i}" type="file" accept="image/*" multiple data-cat="archivos">` : ""}
        <div class="miniaturas">${ims.map(m => `<img src="${esc(m.url)}" alt="${esc(m.nombre)}" title="${esc(m.nombre)}">`).join("")}</div>
        <p class="small">${ims.length} imagen(es)${c.origen === "propio" && !ims.length ? " · suba al menos una" : ""}.</p>
        ${tieneDefecto(c.id) ? "" : `<div class="acciones"><button type="button" class="sec" data-cat="quitar">Quitar categoría</button></div>`}`;
      caja.append(d);
    });
    $("#addCat").disabled = cfg.categorias.length >= 6;
  }

  $("#listaCat").addEventListener("input", e => {
    const el = e.target.closest("[data-cat]"); if (!el) return;
    const c = cfg.categorias[+el.closest(".cat").dataset.i];
    if (el.dataset.cat === "nombre") { c.nombre = el.value.slice(0, 60); marcaPersonalizado(); refresca(); }
  });
  $("#listaCat").addEventListener("change", async e => {
    const el = e.target.closest("[data-cat]"); if (!el) return;
    const i = +el.closest(".cat").dataset.i, c = cfg.categorias[i], k = el.dataset.cat;
    if (k === "origen") { c.origen = el.value; pintaCategorias(); }
    else if (k === "activa") c.activa = el.checked;
    else if (k === "diana") { cfg.categorias.forEach((x, j) => (x.diana = j === i && el.checked)); if (!el.checked) c.diana = false; pintaCategorias(); }
    else if (k === "archivos") {
      const ok = [...el.files].filter(f => /^image\//.test(f.type) && f.size <= 8 * 1024 * 1024);
      const previas = propias[c.id] || [];
      previas.forEach(m => URL.revokeObjectURL(m.url));
      propias[c.id] = ok.map((f, n) => ({ id: `${c.id}-${n + 1}`, nombre: f.name, url: URL.createObjectURL(f) }));
      pintaCategorias();
      if (ok.length < el.files.length) $("#estadoCfg").insertAdjacentHTML("afterbegin", `<p class="err">Se descartaron ${el.files.length - ok.length} archivo(s) que no eran imágenes o superaban 8 MB.</p>`);
    }
    marcaPersonalizado(); refresca();
  });
  $("#listaCat").addEventListener("click", e => {
    const b = e.target.closest("[data-cat=quitar]"); if (!b) return;
    const i = +b.closest(".cat").dataset.i, c = cfg.categorias[i];
    (propias[c.id] || []).forEach(m => URL.revokeObjectURL(m.url)); delete propias[c.id];
    cfg.categorias.splice(i, 1);
    if (!cfg.categorias.some(x => x.diana) && cfg.categorias[0]) cfg.categorias[0].diana = true;
    pintaCategorias(); marcaPersonalizado(); refresca();
  });
  $("#addCat").addEventListener("click", () => {
    let n = cfg.categorias.length + 1; while (cfg.categorias.some(c => c.id === `cat${n}`)) n++;
    cfg.categorias.push({ id: `cat${n}`, nombre: `Categoría ${n}`, diana: false, activa: true, origen: "propio" });
    pintaCategorias(); marcaPersonalizado(); refresca();
    const f = $$("#listaCat .cat").pop(); f && $("input", f).focus();
  });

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
      const nueva = M.normalizaConfig(JSON.parse(await f.text()));
      nueva.preset = "personalizado";
      cfg = nueva;
      if (!$("#preset option[value=personalizado]")) $("#preset").add(new Option("Personalizado", "personalizado"));
      poblarFormulario(); refresca();
      $("#estadoCfg").insertAdjacentHTML("afterbegin", `<p>Ajustes cargados desde «${esc(f.name)}». Las categorías con imágenes propias requieren volver a subirlas.</p>`);
    } catch { $("#estadoCfg").insertAdjacentHTML("afterbegin", `<p class="err">No se pudo leer «${esc(f.name)}» como archivo de ajustes de mediaPriming.</p>`); }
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
      ? `Durante ${cfg.tiempos.primeMs} ms se muestra una fotografía (pareja, uno mismo o desconocidos) o, en el bloque de orientación, una fila de asteriscos (${cfg.tiempos.primeOrientMs} ms).`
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
    $("#badgeFid").textContent = dif ? `${dif} desviación(es) respecto al estudio` : "Réplica fiel";
    $("#tablaFid tbody").innerHTML = fid.map(f => `<tr><td>${esc(f.parametro)}</td><td>${esc(f.referencia)}</td><td>${esc(f.actual)}</td><td><span class="est ${f.estado}">${f.estado}</span></td></tr>`).join("");

    const msgs = [...v.errores.map(t => `<p class="err">${esc(t)}</p>`), ...v.avisos.map(t => `<p>${esc(t)}</p>`)];
    if (!v.errores.length && !v.avisos.length) msgs.push(`<p>Configuración válida.</p>`);
    $("#avisosCfg").innerHTML = msgs.join("");
    $("#estadoCfg").innerHTML = msgs.join("");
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
    $("#ayudaIniciar").textContent = v.errores.length ? "Corrija los errores de configuración para comenzar." : !$("#consent").checked ? "Marque la confirmación de consentimiento para comenzar." : "Todo listo.";
  }
  $("#consent").addEventListener("change", actualizaBoton);
  $("#pId").value = "P-" + Math.random().toString(36).slice(2, 6).toUpperCase();

  /* ================= Navegación ================= */
  const VISTAS = ["estudio", "tarea", "resultados"];
  function ir() {
    const h = (location.hash || "#estudio").slice(1), v = VISTAS.includes(h) ? h : "estudio";
    VISTAS.forEach(x => { $("#v-" + x).hidden = x !== v; });
    $$("#tabs a").forEach(a => a.dataset.vista === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = `${{ estudio: "Estudio", tarea: "Tarea", resultados: "Resultados" }[v]} · mediaPriming`;
    if (v === "resultados") pintaResultados();
    window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", ir);

  const panel = PanelConfiguracion.conecta({ panel: $("#config"), boton: $("#btnCfg"), antesDeAbrir: () => !ejecutando });
  $("#abrirCfg2").addEventListener("click", () => panel.abre());

  /* ================= Ejecución de la tarea ================= */
  const frame = () => new Promise(r => requestAnimationFrame(r));
  async function hasta(t) { let ts; do { ts = await frame(); } while (ts < t - refrescoMs / 2); return ts; }

  async function mideRefresco() {
    const d = []; let a = await frame();
    for (let i = 0; i < 45; i++) { const b = await frame(); d.push(b - a); a = b; }
    d.sort((x, y) => x - y);
    const med = d[Math.floor(d.length / 2)];
    return med > 4 && med < 50 ? med : 1000 / 60;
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
    const todas = Object.values(sesImgs).flat();
    await Promise.all(todas.map(async m => {
      if (cacheImg.has(m.url)) return;
      const im = new Image(); im.className = "est-img"; im.alt = ""; im.decoding = "sync"; im.src = m.url;
      try { await im.decode(); } catch { /* se mostrará aunque el decode falle */ }
      cacheImg.set(m.url, im);
    }));
  }

  function esperaRespuesta(onset, ventana, lados) {
    return new Promise(res => {
      let hecho = false;
      const fin = r => { if (hecho) return; hecho = true; document.removeEventListener("keydown", kd, true); $("#resp").removeEventListener("pointerdown", pd); hookRespuesta = null; res(r); };
      const kd = e => {
        if (e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (k === cfg.respuesta.teclaIzq || k === cfg.respuesta.teclaDer) { e.preventDefault(); fin({ lado: k === cfg.respuesta.teclaIzq ? "izq" : "der", rt: e.timeStamp - onset, via: "teclado" }); }
      };
      const pd = e => { const b = e.target.closest("[data-lado]"); if (b) { e.preventDefault(); fin({ lado: b.dataset.lado, rt: e.timeStamp - onset, via: "tactil" }); } };
      document.addEventListener("keydown", kd, true); $("#resp").addEventListener("pointerdown", pd);
      hookRespuesta = () => fin({ interrumpido: true });
      if (ventana > 0) hasta(onset + ventana).then(() => fin({ agotado: true }));
    });
  }

  async function ensayo(t, s, n) {
    const tm = cfg.tiempos, orient = t.tipo === "orientacion", primeMs = orient ? tm.primeOrientMs : tm.primeMs;
    const lados = s.lados, correcto = t.val === "pos" ? lados.pos : lados.neg;
    enEnsayo = true;
    let ts = await frame(), on0 = ts;
    if (tm.itiMs > 0) { dibuja(nodo("fij", "+")); ts = await hasta(on0 + tm.itiMs); }
    // prime
    const nPrime = orient ? nodo("ast", "*****") : (cacheImg.get(t.img.url) || nodo("ast", "?"));
    dibuja(nPrime); const onP = ts; ts = await hasta(onP + primeMs);
    let primeReal = ts - onP, masReal = 0, isiReal = 0;
    if (tm.mascaraMs > 0) { dibuja(nodo("mas")); const o = ts; ts = await hasta(o + tm.mascaraMs); masReal = ts - o; }
    if (tm.isiMs > 0) { dibuja(nodo("")); const o = ts; ts = await hasta(o + tm.isiMs); isiReal = ts - o; }
    // palabra diana
    dibuja(nodo("pal", t.palabra)); const onT = ts;
    const r = await esperaRespuesta(onT, tm.ventanaMs, lados);
    enEnsayo = false;
    const reg = {
      tipo: t.tipo, cat: t.cat, img: t.img, palabra: t.palabra, val: t.val, n, ladoCorrecto: correcto,
      primeMsSolicitado: primeMs, primeMsReal: primeReal, mascaraMsReal: masReal, isiMsReal: isiReal, soaMsReal: primeReal + masReal + isiReal,
    };
    if (r.interrumpido) return { interrumpido: true };
    Object.assign(reg, r.agotado
      ? { respondido: false, agotado: true, acierto: false, rt: NaN, ladoRespondido: "", via: "" }
      : { respondido: true, agotado: false, acierto: r.lado === correcto, rt: r.rt, ladoRespondido: r.lado, via: r.via });
    // retroalimentación y limpieza
    if (cfg.respuesta.retroalimentacion && !reg.acierto) { dibuja(nodo("err", r.agotado ? "Demasiado lento" : "Error")); await hasta(performance.now() + 450); }
    else dibuja(nodo(""));
    return reg;
  }

  function textoLados(lados) {
    const k = l => nombreTecla(l === "izq" ? cfg.respuesta.teclaIzq : cfg.respuesta.teclaDer);
    const celda = (v, nom) => `<div><b>${nom}</b>${lado(v)} · <kbd>${k(v)}</kbd></div>`;
    const orden = lados.pos === "izq" ? [celda("izq", "Positiva"), celda("der", "Negativa")] : [celda("izq", "Negativa"), celda("der", "Positiva")];
    return `<div class="lados">${orden.join("")}</div>`;
  }

  async function ejecutaSesion() {
    const v = M.valida(cfg, propias); if (v.errores.length || ejecutando) return;
    ejecutando = true; document.body.classList.add("en-tarea"); $("#btnIniciar").disabled = true;
    const cfgSnap = M.clone(cfg);
    const semilla = cfgSnap.estructura.semilla.trim() || String(Math.floor(Math.random() * 2 ** 31));
    const rng = M.mulberry32(M.hashSemilla(semilla));
    const imagenes = Object.fromEntries(M.activas(cfgSnap).map(c => [c.id, urlsDe(c)]));
    const lados = M.asignaLados(cfgSnap, rng);
    const bloques = M.construyeSesion(cfgSnap, imagenes, rng);
    const total = bloques.reduce((a, b) => a + b.ensayos.length, 0);
    const s = {
      id: "S" + Date.now().toString(36).toUpperCase(), participante: ($("#pId").value.trim() || "sin-id").slice(0, 40),
      inicio: new Date().toISOString(), cfg: cfgSnap, semilla, lados, trials: [], explicita: null, completa: false,
      refrescoMs, tactil: esTactil(), agente: navigator.userAgent,
    };
    esc_.hidden = false; esc_.classList.remove("sin-cursor");
    $("#resp").hidden = true; configuraBotones(lados);
    const salir = () => {
      if (enEnsayo) { interrumpir = "salir"; hookRespuesta && hookRespuesta(); }
      else if (cancelaPantalla && confirm("¿Salir de la sesión? Se conservarán los ensayos ya registrados.")) cancelaPantalla();
    };
    $("#escSalir").onclick = salir;
    const vis = () => { if (document.hidden && ejecutando && enEnsayo) { perdioFoco = true; hookRespuesta && hookRespuesta(); } };
    document.addEventListener("visibilitychange", vis);
    const kEsc = e => { if (e.key === "Escape") { e.preventDefault(); salir(); } };
    document.addEventListener("keydown", kEsc);
    const FIN = Symbol("fin");

    try {
      lienzo.innerHTML = `<div class="msg"><h2>Preparando…</h2><p>Cargando las imágenes y calibrando la pantalla.</p></div>`;
      await precarga(imagenes);
      s.refrescoMs = refrescoMs = await mideRefresco();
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
            interrumpir = null; perdioFoco = false;
            reg = await ensayo(b.ensayos[i], s, i + 1);
            enEnsayo = false;
            if (interrumpir || perdioFoco) { if (!interrumpir) interrumpir = "foco"; reg = { interrumpido: true }; }
            if (!reg.interrumpido) break;
            esc_.classList.remove("sin-cursor"); $("#resp").hidden = true;
            const motivo = interrumpir; interrumpir = null;
            const sal = await pantalla(motivo === "foco"
              ? { titulo: "Tarea en pausa", html: "<p>La pestaña dejó de estar activa. El ensayo en curso se repetirá.</p>", botones: [{ t: "Continuar", v: false, p: true }, { t: "Salir de la sesión", v: true }] }
              : { titulo: "¿Salir de la sesión?", html: "<p>Se conservarán los ensayos ya registrados, marcando la sesión como incompleta.</p>", botones: [{ t: "Seguir", v: false, p: true }, { t: "Salir", v: true }] });
            if (sal === true || sal === SALIR) throw FIN;
            $("#resp").hidden = !botonesVisibles(); esc_.classList.toggle("sin-cursor", !botonesVisibles());
          }
          Object.assign(reg, { bloque: bi + 1, global: ++global });
          s.trials.push(reg); hechos++;
          $("#escProg").textContent = `${hechos} / ${total}`; $("#escBarra").style.width = `${(100 * hechos) / total}%`;
        }
      }
      $("#resp").hidden = true; esc_.classList.remove("sin-cursor");
      if (cfgSnap.explicita.activa) { s.explicita = await cuestionario(cfgSnap, rng); if (s.explicita === SALIR) { s.explicita = null; throw FIN; } }
      s.completa = true;
    } catch (e) { if (e !== FIN) { console.error(e); } }
    finally {
      document.removeEventListener("visibilitychange", vis); document.removeEventListener("keydown", kEsc);
      s.fin = new Date().toISOString();
      if (s.trials.length) { sesiones.push(s); sinGuardar = true; }
      esc_.hidden = true; document.body.classList.remove("en-tarea"); lienzo.replaceChildren();
      ejecutando = false; actualizaBoton();
      $("#pId").value = "P-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    }
    if (s.trials.length) {
      location.hash = cfgSnap.estudio.mostrarResultados ? "#resultados" : "#tarea";
      if (!cfgSnap.estudio.mostrarResultados) { await pantallaGracias(); }
      ir();
    }
  }

  async function pantallaGracias() {
    $("#avisosCfg").innerHTML = `<p>Sesión registrada. Gracias por participar. La persona investigadora puede descargar los datos desde la pestaña «Resultados».</p>`;
  }

  /* ---------- Medida explícita ---------- */
  function cuestionario(c, rng) {
    return new Promise(res0 => {
      const res = v => { cancelaPantalla = null; res0(v); };
      cancelaPantalla = () => res(SALIR);
      $("#resp").hidden = true;
      const n = c.explicita.puntos;
      const items = c.explicita.pares.map(([pos, neg]) => ({ pos, neg, inv: c.explicita.aleatorizarPolaridad && rng() < 0.5 }));
      lienzo.innerHTML = `<form class="exp" novalidate><h2>Su valoración</h2><p class="hint">Indique en qué punto entre los dos adjetivos situaría ${esc(c.explicita.objeto)}.</p>
        ${items.map((it, i) => {
          const izq = it.inv ? it.pos : it.neg, der = it.inv ? it.neg : it.pos;
          return `<fieldset><legend>${i + 1}. ${esc(izq)} — ${esc(der)}</legend><div class="escala"><b>${esc(izq)}</b><div class="puntos" role="radiogroup" aria-label="${esc(izq)} a ${esc(der)}">${Array.from({ length: n }, (_, k) => `<label><input type="radio" name="p${i}" value="${k + 1}"><span>${k + 1}</span></label>`).join("")}</div><b>${esc(der)}</b></div></fieldset>`;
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
        res({ objeto: c.explicita.objeto, puntos: n, respuestas: items.map((it, i) => ({ item: `${it.pos}|${it.neg}`, valor: +f.elements["p" + i].value, invertido: it.inv })) });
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
    pintaSesion();
  }
  $("#selSesion").addEventListener("change", pintaSesion);

  function pintaSesion() {
    const s = sesiones.find(x => x.id === $("#selSesion").value); if (!s) return;
    const r = M.resume(s), d = r.diana;
    const lectura = !Number.isFinite(d?.indice) ? "No hay ensayos válidos suficientes para calcular el índice."
      : d.indice > 0 ? "Respuestas más lentas a las palabras negativas que a las positivas tras la categoría diana: patrón compatible con una evaluación automática más positiva."
      : d.indice < 0 ? "Respuestas más rápidas a las palabras negativas que a las positivas tras la categoría diana: patrón compatible con una evaluación automática menos positiva."
      : "Sin diferencia entre valencias tras la categoría diana.";
    $("#titular").innerHTML = `<small>Índice de actitud automática · ${esc(d ? d.nombre : "—")}</small><strong>${signo(d?.indice, 0)} ms</strong><p>${lectura}${r.excluido ? ` <b>Sesión que se excluiría del análisis: ${fmt(r.tasaErrores, 1)} % de errores (umbral ${s.cfg.respuesta.umbralErrores} %).</b>` : ""}</p>`;
    const cats = Object.values(r.porCategoria);
    $("#tablaRes tbody").innerHTML = [...cats, { nombre: "Asteriscos (orientación)", ...r.orientacion }].map(c =>
      `<tr><th scope="row" style="font:600 14px Inter;letter-spacing:0;text-transform:none;border-bottom:1px solid var(--border)">${esc(c.nombre)}${c.diana ? " ★" : ""}</th><td class="num">${fmt(c.trNeg)}</td><td class="num">${fmt(c.trPos)}</td><td class="num"><b>${signo(c.indice)}</b></td><td class="num">${c.nNeg}+${c.nPos}</td></tr>`).join("");
    $("#badgeN").textContent = `${r.nEnsayos} ensayos`;
    $("#svgBox").innerHTML = grafica(cats.concat([{ nombre: "Asteriscos", ...r.orientacion }]));
    $("#capGraf").textContent = `Tiempo de reacción medio (ms) ${s.cfg.respuesta.soloAciertos ? "de los ensayos acertados" : ""} por categoría de prime y valencia de la palabra. ★ = diana del índice.`;
    const t = r.temporizacion;
    const exp = Number.isFinite(r.explicita) ? `${fmt(r.explicita, 2)} sobre ${s.cfg.explicita.puntos} (más alto = más positivo)` : "No aplicada";
    $("#calidad").innerHTML = [
      ["Ensayos registrados", `${r.nEnsayos}${s.completa ? "" : " (sesión incompleta)"}`],
      ["Errores y tiempos agotados", `${r.errores} (${fmt(r.tasaErrores, 1)} %)${r.excluido ? " · EXCLUIR" : ""}`],
      ["Prime: duración real (mediana)", `${fmt(t.medianaPrimeMs, 1)} ms (solicitado ${s.cfg.tiempos.primeMs} ms)`],
      ["Primes dentro de ±1 fotograma", `${fmt(t.dentroDeUnFotograma, 1)} %`],
      ["Frecuencia de pantalla", `${fmt(1000 / s.refrescoMs, 0)} Hz`],
      ["Entrada", s.tactil ? "Pantalla táctil" : "Teclado"],
      ["Lado de las palabras positivas", lado(s.lados.pos)],
      ["Semilla", s.semilla],
      ["Medida explícita", exp],
      ["Índice del bloque de orientación", `${signo(r.orientacion.indice)} ms`],
    ].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("");
  }

  function grafica(cats) {
    const W = 600, H = 300, m = { l: 48, r: 12, t: 16, b: 58 };
    const vals = cats.flatMap(c => [c.trNeg, c.trPos]).filter(Number.isFinite);
    if (!vals.length) return `<p class="hint">Sin datos suficientes.</p>`;
    const lo = Math.floor((Math.min(...vals) - 60) / 100) * 100, hi = Math.ceil((Math.max(...vals) + 40) / 100) * 100;
    const y = v => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
    const gw = (W - m.l - m.r) / cats.length, bw = Math.min(46, gw / 3);
    let g = "";
    for (let v = lo; v <= hi; v += (hi - lo) > 500 ? 200 : 100) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#1A1A1A" stroke-opacity=".14"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#3F4A5A">${v}</text>`;
    cats.forEach((c, i) => {
      const cx = m.l + gw * (i + .5);
      [[c.trNeg, "#1A1A1A", -bw - 2], [c.trPos, "#C8102E", 2]].forEach(([v, col, dx]) => { if (Number.isFinite(v)) g += `<rect x="${cx + dx}" y="${y(v)}" width="${bw}" height="${y(lo) - y(v)}" fill="${col}"><title>${fmt(v)} ms</title></rect><text x="${cx + dx + bw / 2}" y="${y(v) - 4}" text-anchor="middle" font-size="11" font-weight="700">${fmt(v)}</text>`; });
      const nom = (c.nombre.length > 18 ? c.nombre.slice(0, 17) + "…" : c.nombre) + (c.diana ? " ★" : "");
      g += `<text x="${cx}" y="${H - m.b + 18}" text-anchor="middle" font-size="12" font-weight="700">${esc(nom)}</text><text x="${cx}" y="${H - m.b + 34}" text-anchor="middle" font-size="11" fill="#3F4A5A">índice ${signo(c.indice)} ms</text>`;
    });
    g += `<rect x="${m.l}" y="${H - 14}" width="10" height="10" fill="#1A1A1A"/><text x="${m.l + 15}" y="${H - 5}" font-size="11">Palabras negativas</text><rect x="${m.l + 130}" y="${H - 14}" width="10" height="10" fill="#C8102E"/><text x="${m.l + 145}" y="${H - 5}" font-size="11">Palabras positivas</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tiempo de reacción medio por categoría de prime y valencia">${g}</svg>`;
  }

  $("#dlEnsayos").addEventListener("click", () => { descarga("mediapriming-ensayos.csv", M.csvEnsayos(sesiones), "text/csv;charset=utf-8"); sinGuardar = false; });
  $("#dlResumen").addEventListener("click", () => { descarga("mediapriming-resumen.csv", M.csvResumen(sesiones), "text/csv;charset=utf-8"); sinGuardar = false; });
  $("#dlFicha").addEventListener("click", () => {
    const s = sesiones.find(x => x.id === $("#selSesion").value); if (!s) return;
    const { trials, agente, ...resto } = s;
    descarga(`mediapriming-ficha-${s.id}.json`, JSON.stringify({ app: "mediaPriming", ...resto, agente, resumen: M.resume(s) }, (k, v) => (typeof v === "number" && !Number.isFinite(v) ? null : v), 2), "application/json");
  });
  $("#borra").addEventListener("click", () => {
    if (!confirm("¿Borrar todas las sesiones de esta pestaña? Descargue antes los datos si los necesita.")) return;
    sesiones.length = 0; sinGuardar = false; pintaResultados();
  });
  window.addEventListener("beforeunload", e => { if (sinGuardar) { e.preventDefault(); e.returnValue = ""; } });

  /* ================= Arranque ================= */
  poblarFormulario(); refresca(); ir();
  mideRefresco().then(m => { refrescoMs = m; refresca(); });
  // Gancho de pruebas automáticas (solo lectura/escritura de configuración)
  globalThis.__mediaPriming = { get cfg() { return cfg; }, sesiones, propias };
})();
