/* Modal de subida de imágenes de prime: archivos sueltos o ZIP, agrupados por persona (identidad) y postura.
   Sin dependencias: el ZIP se lee a mano (directorio central + DecompressionStream "deflate-raw"). */
(function () {
  "use strict";
  const MAX_ARCHIVO = 8 * 1024 * 1024, MAX_IMAGENES = 48, MAX_ZIP = 64 * 1024 * 1024;
  const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml" };
  const POSTURAS = [["frontal", "Rostro frontal"], ["perfil", "Rostro de perfil"], ["pie", "De pie"], ["sentado", "Sentado"]];
  const $ = (s, r = document) => r.querySelector(s);
  const ext = n => (n.split(".").pop() || "").toLowerCase();
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function detectaPostura(nombre) {
    const n = nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (/(perfil|profile|lateral)/.test(n)) return "perfil";
    if (/(sentad|seated|sitting|\bsit\b)/.test(n)) return "sentado";
    if (/(frontal|front|cara|rostro|face)/.test(n)) return "frontal";
    if (/(\bpie\b|[-_ .]pie[-_ .]|standing|stand|cuerpo|body)/.test(n)) return "pie";
    return "";
  }

  /* ---------- Lector ZIP ---------- */
  /* Descompresión con tope de salida: se aborta en cuanto se supera el tamaño declarado (defensa frente a ZIP bombas). */
  async function inflaR(datos, maxSalida) {
    const ds = new DecompressionStream("deflate-raw");
    const w = ds.writable.getWriter(); w.write(datos).catch(() => {}); w.close().catch(() => {});
    const lector = ds.readable.getReader(), trozos = []; let n = 0;
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      n += value.length;
      if (n > maxSalida) { lector.cancel().catch(() => {}); throw new Error("el contenido descomprimido supera el tamaño declarado"); }
      trozos.push(value);
    }
    const out = new Uint8Array(n); let o = 0; for (const t of trozos) { out.set(t, o); o += t.length; }
    return out;
  }
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  async function leeZip(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf);
    let e = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("El archivo ZIP no es válido.");
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
    if (n === 0xFFFF || p === 0xFFFFFFFF) throw new Error("ZIP64 no admitido.");
    if (n > 400 || p >= buf.byteLength) throw new Error("El directorio del ZIP no es válido o contiene demasiadas entradas.");
    const out = []; let total = 0;
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error("El directorio del ZIP está dañado.");
      const flags = v.getUint16(p + 8, true), met = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), csz = v.getUint32(p + 20, true), usz = v.getUint32(p + 24, true);
      const ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const nombre = new TextDecoder(flags & 0x800 ? "utf-8" : "utf-8").decode(u8.subarray(p + 46, p + 46 + ln));
      p += 46 + ln + le + lc;
      if (nombre.endsWith("/") || /(^|\/)(__MACOSX|\.)/.test(nombre) || !MIME[ext(nombre)]) continue;
      if (flags & 1) { out.push({ nombre, error: "archivo cifrado" }); continue; }
      if (usz === 0xFFFFFFFF || csz === 0xFFFFFFFF || off === 0xFFFFFFFF) { out.push({ nombre, error: "ZIP64 no admitido" }); continue; }
      if (usz > MAX_ARCHIVO) { out.push({ nombre, error: "supera 8 MB" }); continue; }
      if (off + 30 > buf.byteLength || v.getUint32(off, true) !== 0x04034b50) { out.push({ nombre, error: "cabecera local dañada" }); continue; }
      total += usz; if (total > MAX_ZIP) throw new Error("El contenido del ZIP es demasiado grande.");
      if (out.length >= 200) throw new Error("El ZIP contiene demasiados archivos.");
      const ds = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
      if (ds + csz > buf.byteLength) { out.push({ nombre, error: "datos truncados" }); continue; }
      const cr = u8.subarray(ds, ds + csz);
      let datos;
      try {
        if (met === 0) datos = cr; else if (met === 8) datos = await inflaR(cr, usz); else { out.push({ nombre, error: "compresión no admitida" }); continue; }
      } catch (err) { out.push({ nombre, error: err.message || "descompresión fallida" }); continue; }
      if (datos.length !== usz) { out.push({ nombre, error: "tamaño descomprimido incoherente" }); continue; }
      if (crc32(datos) !== crc) { out.push({ nombre, error: "suma de control (CRC) incorrecta" }); continue; }
      out.push({ nombre, blob: new Blob([datos], { type: MIME[ext(nombre)] }) });
    }
    return out;
  }


  /* ---------- Instrucciones específicas de cada categoría ---------- */
  const ROL = {
    pareja: { rol: "Condición de interés (categoría principal en McNulty et al., 2013)", personas: "<b>Una sola persona</b>: la pareja del participante, como en el estudio. Sus posturas se aleatorizan entre ensayos.",
      sexo: "Fotografías de la pareja real de cada participante. Si cada participante tiene una pareja distinta, este material debe obtenerse por participante; para probar la tarea o para un grupo con una pareja común, suba una persona.",
      nota: "Sin esta categoría no existe índice principal: el estudio no puede replicarse." },
    desconocidos: { rol: "Control (línea base frente a la que se interpreta el índice de la pareja)", personas: "<b>Una o varias personas</b>. En McNulty et al. (2013) se usaron «diversos individuos de control»; con varias personas, cada una se presenta con sus cuatro posturas y las apariciones se equilibran entre personas y posturas.",
      sexo: "<b>Sexo:</b> el mismo que el de la pareja, es decir, el del sexo al que se orienta el participante (si usted es mujer y su pareja es un hombre, suba hombres; si su pareja es una mujer, suba mujeres). <b>Deben ser desconocidos</b> para el participante, de edad aproximada, atractivo, encuadre, postura, fondo e iluminación comparables a los de la pareja; solo debe variar la relación con el participante.",
      nota: "Sin esta categoría no hay control y el índice de la pareja no puede interpretarse." },
    yo: { rol: "Opcional, fuera del diseño de McNulty et al. (2013); desactivada por defecto", personas: "<b>Una sola persona</b>: el propio participante (fotografías suyas). Exige material individual por participante.",
      sexo: "Mismo encuadre, fondo, iluminación y posturas que la pareja.",
      nota: "Solo conviene activarla si el diseño propio compara la actitud automática hacia uno mismo; no es necesaria para la réplica." }
  };
  /* Qué subir según el estudio que se quiere reproducir y según quién sea el participante. */
  const CASOS = {
    pareja: { uso: "<b>Úsela en cualquier estudio</b> (marque «usar en la tarea»).", quien: "<ul><li>Suba siempre fotografías de <b>su pareja</b>, sea hombre o mujer.</li></ul>" },
    yo: { uso: "<b>Solo en el diseño de tres categorías</b>; en el de McNulty et al. (2013) déjela desactivada, sin «usar en la tarea».", quien: "<ul><li>Suba siempre fotografías <b>suyas</b> (del participante), con el mismo encuadre, fondo e iluminación que la pareja.</li></ul>" },
    desconocidos: { uso: "<b>Úsela en cualquier estudio</b> (marque «usar en la tarea»).", quien: "<ul><li>Si usted es <b>hombre y su pareja es una mujer</b>: suba <b>mujeres</b> desconocidas.</li><li>Si usted es <b>mujer y su pareja es un hombre</b>: suba <b>hombres</b> desconocidos.</li><li>Si su pareja es de <b>su mismo sexo</b>: suba desconocidos del sexo de su pareja.</li></ul>En todos los casos el sexo de los desconocidos es el de la pareja." }
  };
  function casosHtml(id) {
    const c = CASOS[id];
    const estudios = `<ul><li><b>McNulty, Olson, Meltzer y Shaffer (2013), <i>Science</i>:</b> active <b>pareja + desconocidos</b> y deje «uno mismo» desactivada.</li><li><b>Diseño de tres categorías</b> (descripción del mismo laboratorio en McNulty, Baker y Olson, 2014; no revisada directamente aquí): active <b>pareja + uno mismo + desconocidos</b>.</li></ul>`;
    return `<p><b>Qué estudio reproduce.</b></p>${estudios}` + (c ? `<p><b>Esta categoría:</b> ${c.uso}</p><p><b>Según quién sea usted.</b></p>${c.quien}` : "");
  }
  function guiaHtml(id, nombre) {
    const r = ROL[id] || { rol: "Categoría adicional definida por el investigador", personas: "<b>Una o varias personas</b>, cada una con sus posturas.", sexo: "Mantenga comparabilidad con la pareja (sexo, edad aproximada, encuadre, fondo e iluminación).", nota: "Defina su papel en el diseño antes de activarla." };
    return `<p><b>Categoría «${esc(nombre)}».</b> ${r.rol}.</p>
      <p><b>Personas admitidas.</b> ${r.personas} Las imágenes se añaden a la persona marcada; en un ZIP, cada subcarpeta es una persona distinta.</p>
      <p><b>Quién debe aparecer.</b> ${r.sexo}</p>
      <p><b>Posturas.</b> Se recomiendan <b>cuatro por persona</b>: rostro frontal, rostro de perfil, cuerpo entero de pie y cuerpo entero sentado. El nombre del archivo las identifica (<i>frontal, perfil, pie, sentado</i>) y puede corregirse en la miniatura. No es obligatorio subir las cuatro.</p>
      <p><b>Cómo se usan las imágenes en la tarea.</b> No hay que subir material distinto para cada bloque: <b>las mismas imágenes</b> se usan en todos los bloques con fotografías. En la configuración por defecto la sesión tiene un <b>bloque de orientación</b> (asteriscos neutros de 315 ms, <b>sin fotografías</b>) y <b>dos bloques de medida</b> con fotografías de 300 ms como prime; en el diseño de McNulty, Baker y Olson (2014) son tres bloques de 48 ensayos con tres categorías. En cada bloque con fotografías, cada categoría activa aporta <b>16 ensayos</b> (8 palabras positivas y 8 negativas, cada una tras un prime de esa categoría). Los números de bloques y de ensayos se cambian en la configuración.</p>
      <p><b>Cantidad.</b> Mínimo técnico: 2 imágenes. Recomendado: 4 por persona. Cada categoría presenta 16 ensayos por bloque, de modo que con pocas imágenes el mismo estímulo se repite (16 ÷ N veces) y se memoriza; el reparto es exactamente equilibrado cuando N divide a 8 (2, 4 u 8).</p>
      <p><b>Orden.</b> Es irrelevante: los primes se presentan en orden aleatorio.</p>
      <p><b>Formato y normalización.</b> JPG, PNG, WebP o SVG, hasta 8 MB cada una, hasta ${MAX_IMAGENES} por categoría. Use el mismo fondo, tamaño y proporción (3:4 vertical), iluminación y luminancia media similares, expresión neutra o la misma en todas, y sin texto ni elementos que identifiquen la imagen entre categorías.</p>
      ${casosHtml(id)}
      <p><b>Elección de categorías.</b> Para reproducir el diseño de McNulty et al. (2013) bastan <b>pareja + desconocidos</b>. ${r.nota}</p>`;
  }

  /* ---------- Estado y vista ---------- */
  let st = null; // { cat, personas:[{nombre, imgs:[{nombre,url,postura,blob?}]}], activa:int, onUsar }
  const dlg = () => $("#mSubida");

  function aviso(t, mal) { const a = $("#msAviso"); a.textContent = t || ""; a.className = "ms-aviso" + (mal ? " mal" : ""); }
  const total = () => st.personas.reduce((a, p) => a + p.imgs.length, 0);

  function pinta() {
    const cont = $("#msPersonas"); cont.replaceChildren();
    st.personas.forEach((p, i) => {
      const d = document.createElement("section"); d.className = "ms-pers" + (i === st.activa ? " act" : ""); d.dataset.i = i;
      d.innerHTML = `<div class="ms-pers-cab"><input type="text" maxlength="40" value="${esc(p.nombre)}" aria-label="Nombre de la persona ${i + 1}" data-k="nombre">
        <button type="button" class="btn-c" data-k="sel" aria-pressed="${i === st.activa}">${i === st.activa ? "Recibe las imágenes" : "Añadir aquí"}</button>
        ${st.personas.length > 1 ? `<button type="button" class="btn-c" data-k="quitaP" aria-label="Quitar a ${esc(p.nombre)}">Quitar</button>` : ""}</div>
        <div class="ms-grid">${p.imgs.map((m, j) => `<figure><img src="${esc(m.url)}" alt="${esc(m.nombre)}"><button type="button" class="x" data-k="quita" data-j="${j}" aria-label="Quitar ${esc(m.nombre)}">×</button>
          <figcaption><select data-k="postura" data-j="${j}" aria-label="Postura de ${esc(m.nombre)}"><option value="">Postura sin indicar</option>${POSTURAS.map(([v, t]) => `<option value="${v}"${m.postura === v ? " selected" : ""}>${t}</option>`).join("")}</select></figcaption></figure>`).join("") || `<p class="ms-vacio">Sin imágenes todavía.</p>`}</div>`;
      cont.append(d);
    });
    const n = total();
    $("#msCuenta").textContent = n ? `${n} imagen(es) · ${st.personas.filter(p => p.imgs.length).length} persona(s)` : "Sin imágenes";
    $("#msUsar").textContent = `Usar estas imágenes${n ? ` (${n})` : ""}`;
    $("#msUsar").disabled = n < 2;
    const adv = [];
    if (n === 1) adv.push("Con una sola imagen el mismo estímulo se repetirá en todos los ensayos de la categoría; se requieren al menos dos.");
    else if (n > 1 && n < 4) adv.push(`Con ${n} imágenes cada una se repetirá muchas veces; se recomiendan cuatro por persona.`);
    if (n >= 4 && 8 % n !== 0 && st.personas.filter(p => p.imgs.length).length === 1) adv.push("El número de imágenes no divide a 8: el reparto entre ensayos no será exactamente equilibrado.");
    const sinP = st.personas.some(p => p.imgs.length && p.imgs.some(m => !m.postura));
    if (sinP) adv.push("Hay imágenes sin postura indicada: se usarán igualmente, pero no constarán por postura en el CSV.");
    aviso(adv.join(" "), false);
  }

  const MAX_LADO = 6000;
  async function dimensionesOk(blob, nombre) {
    if (ext(nombre) === "svg" || !globalThis.createImageBitmap) return true;
    try { const b = await createImageBitmap(blob); const ok = b.width <= MAX_LADO && b.height <= MAX_LADO; b.close && b.close(); return ok; } catch { return false; }
  }
  async function añade(files) {
    const sesion = st; if (!sesion) return;
    const arch = [], desc = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name) || f.type === "application/zip") {
        try {
          for (const z of await leeZip(await f.arrayBuffer())) z.error ? desc.push(`${z.nombre} (${z.error})`) : arch.push({ nombre: z.nombre, blob: z.blob, ruta: z.nombre });
        } catch (e) { desc.push(`${f.name}: ${e.message}`); }
      } else if (MIME[ext(f.name)] && f.size <= MAX_ARCHIVO) arch.push({ nombre: f.name, blob: f, ruta: f.name });
      else desc.push(`${f.name} (formato no admitido o superior a 8 MB)`);
    }
    for (let i = arch.length - 1; i >= 0; i--) if (!(await dimensionesOk(arch[i].blob, arch[i].nombre))) { desc.push(`${arch[i].nombre.split("/").pop()} (imagen ilegible o con más de ${MAX_LADO} px por lado)`); arch.splice(i, 1); }
    if (st !== sesion) { for (const a of arch) { /* el modal se cerró durante la lectura: no se crean URL */ } return; }
    // Un ZIP con subcarpetas define una persona por carpeta; lo demás va a la persona activa.
    const porCarpeta = new Map();
    for (const a of arch) {
      const partes = a.ruta.split("/"), carpeta = partes.length > 1 ? partes[0] : "";
      if (!porCarpeta.has(carpeta)) porCarpeta.set(carpeta, []);
      porCarpeta.get(carpeta).push(a);
    }
    let sobran = 0;
    const cabe = () => MAX_IMAGENES - total();
    for (const [carpeta, lista] of [...porCarpeta].sort((a, b) => a[0].localeCompare(b[0], "es", { numeric: true }))) {
      let dest = st.personas[st.activa];
      if (carpeta) {
        dest = st.personas.find(p => p.nombre === carpeta && !p.imgs.length) || st.personas.find(p => p.nombre === carpeta);
        if (!dest) { const vacia = st.personas.find(p => !p.imgs.length && /^Persona \d+$/.test(p.nombre)); if (vacia) { vacia.nombre = carpeta.slice(0, 40); dest = vacia; } else { dest = { nombre: carpeta.slice(0, 40), imgs: [] }; st.personas.push(dest); } }
        st.activa = st.personas.indexOf(dest);
      }
      for (const a of lista.sort((x, y) => x.nombre.localeCompare(y.nombre, "es", { numeric: true }))) {
        if (cabe() <= 0) { sobran++; continue; }
        const base = a.nombre.split("/").pop();
        dest.imgs.push({ nombre: base, url: URL.createObjectURL(a.blob), blob: a.blob, postura: detectaPostura(base) });
      }
    }
    pinta();
    const m = [];
    if (sobran) m.push(`Se omitieron ${sobran} imagen(es): el máximo es ${MAX_IMAGENES} por categoría.`);
    if (desc.length) m.push(`No se admitieron: ${desc.slice(0, 4).join("; ")}${desc.length > 4 ? "…" : ""}.`);
    if (m.length) aviso(m.join(" "), true);
  }

  function libera(personas, conservar) {
    for (const p of personas) for (const m of p.imgs) if (m.blob && !conservar.has(m.url)) URL.revokeObjectURL(m.url);
  }

  /* personas iniciales a partir de las imágenes ya subidas ([{id,nombre,url,persona,postura}]) */
  function desdeImagenes(ims) {
    const g = new Map();
    for (const m of ims || []) { const k = m.persona || "Persona 1"; if (!g.has(k)) g.set(k, []); g.get(k).push({ nombre: m.nombre, url: m.url, postura: m.postura || "", previa: true }); }
    return g.size ? [...g].map(([nombre, imgs]) => ({ nombre, imgs })) : [{ nombre: "Persona 1", imgs: [] }];
  }

  function abre({ categoria, id, imagenes, onUsar }) {
    st = { cat: categoria, personas: desdeImagenes(imagenes), activa: 0, onUsar };
    $("#msTitulo").textContent = `Subir imágenes · ${categoria}`;
    $("#msGuiaCuerpo").innerHTML = guiaHtml(id, categoria);
    aviso(""); pinta();
    $("#msGuia").open = !(globalThis.matchMedia && matchMedia("(max-width:600px)").matches);
    const d = dlg(); d.showModal(); $("#msElegir").focus();
  }
  function cierra() { if (!st) return; const mantener = new Set(); libera(st.personas.filter(p => true), mantener); st = null; dlg().close(); }

  function confirma() {
    const ps = st.personas.filter(p => p.imgs.length);
    const usados = new Set();
    const nombres = new Set();
    const res = [];
    ps.forEach((p, i) => {
      let nombre = (p.nombre || `Persona ${i + 1}`).trim(); while (nombres.has(nombre)) nombre += "’"; nombres.add(nombre);
      p.imgs.forEach((m, j) => { usados.add(m.url); res.push({ id: `${st.cat}-${i + 1}-${j + 1}`, nombre: `${m.nombre}`, url: m.url, persona: nombre, postura: m.postura || "" }); });
    });
    // Se liberan solo las imágenes retiradas en este modal; las usadas pasan a ser propiedad de la categoría.
    for (const p of st.personas) for (const m of p.imgs) if (!usados.has(m.url) && m.blob) URL.revokeObjectURL(m.url);
    const cb = st.onUsar; st = null; dlg().close(); cb(res);
  }

  function conecta() {
    const d = dlg(); if (!d) return;
    $("#msElegir").addEventListener("click", () => $("#msArchivos").click());
    $("#msArchivos").addEventListener("change", async e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) await añade(f); });
    const z = $("#msZona");
    ["dragenter", "dragover"].forEach(ev => z.addEventListener(ev, e => { e.preventDefault(); z.classList.add("sobre"); }));
    ["dragleave", "drop"].forEach(ev => z.addEventListener(ev, e => { e.preventDefault(); z.classList.remove("sobre"); }));
    z.addEventListener("drop", async e => { const f = [...(e.dataTransfer ? e.dataTransfer.files : [])]; if (f.length) await añade(f); });
    $("#msPersonaNueva").addEventListener("click", () => {
      let n = st.personas.length + 1; while (st.personas.some(p => p.nombre === `Persona ${n}`)) n++;
      st.personas.push({ nombre: `Persona ${n}`, imgs: [] }); st.activa = st.personas.length - 1; pinta();
    });
    $("#msPersonas").addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      const i = +b.closest(".ms-pers").dataset.i, p = st.personas[i], k = b.dataset.k;
      if (k === "sel") { st.activa = i; pinta(); }
      else if (k === "quita") { const m = p.imgs.splice(+b.dataset.j, 1)[0]; if (m && m.blob) URL.revokeObjectURL(m.url); pinta(); }
      else if (k === "quitaP") { libera([p], new Set()); st.personas.splice(i, 1); st.activa = Math.min(st.activa, st.personas.length - 1); pinta(); }
    });
    $("#msPersonas").addEventListener("change", e => {
      const el = e.target.closest("[data-k]"); if (!el) return; const i = +el.closest(".ms-pers").dataset.i, p = st.personas[i];
      if (el.dataset.k === "postura") { p.imgs[+el.dataset.j].postura = el.value; pinta(); }
    });
    $("#msPersonas").addEventListener("input", e => { const el = e.target.closest("[data-k=nombre]"); if (el) st.personas[+el.closest(".ms-pers").dataset.i].nombre = el.value; });
    $("#msCancelar").addEventListener("click", cierra);
    $("#msCerrar").addEventListener("click", cierra);
    d.addEventListener("cancel", e => { e.preventDefault(); cierra(); });
    $("#msUsar").addEventListener("click", confirma);
  }

  globalThis.Subida = { abre, conecta, leeZip, detectaPostura };
})();
