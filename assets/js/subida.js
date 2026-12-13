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
    if (/(frontal|front|cara|rostro)/.test(n)) return "frontal";
    if (/(perfil|profile|lateral)/.test(n)) return "perfil";
    if (/(sentad|seated|sitting|sit)/.test(n)) return "sentado";
    if (/(pie|standing|stand|cuerpo|body)/.test(n)) return "pie";
    return "";
  }

  /* ---------- Lector ZIP ---------- */
  async function inflaR(datos) {
    const ds = new DecompressionStream("deflate-raw");
    const w = ds.writable.getWriter(); w.write(datos); w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  async function leeZip(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf);
    let e = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("El archivo ZIP no es válido.");
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
    const out = []; let total = 0;
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error("El directorio del ZIP está dañado.");
      const flags = v.getUint16(p + 8, true), met = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), usz = v.getUint32(p + 24, true);
      const ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const nombre = new TextDecoder(flags & 0x800 ? "utf-8" : "utf-8").decode(u8.subarray(p + 46, p + 46 + ln));
      p += 46 + ln + le + lc;
      if (nombre.endsWith("/") || /(^|\/)(__MACOSX|\.)/.test(nombre) || !MIME[ext(nombre)]) continue;
      if (usz > MAX_ARCHIVO) { out.push({ nombre, error: "supera 8 MB" }); continue; }
      total += usz; if (total > MAX_ZIP) throw new Error("El contenido del ZIP es demasiado grande.");
      if (out.length >= 200) throw new Error("El ZIP contiene demasiados archivos.");
      const ds = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), cr = u8.subarray(ds, ds + csz);
      let datos;
      if (met === 0) datos = cr; else if (met === 8) datos = await inflaR(cr); else { out.push({ nombre, error: "compresión no admitida" }); continue; }
      out.push({ nombre, blob: new Blob([datos], { type: MIME[ext(nombre)] }) });
    }
    return out;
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

  async function añade(files) {
    const arch = [], desc = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name) || f.type === "application/zip") {
        try {
          for (const z of await leeZip(await f.arrayBuffer())) z.error ? desc.push(`${z.nombre} (${z.error})`) : arch.push({ nombre: z.nombre, blob: z.blob, ruta: z.nombre });
        } catch (e) { desc.push(`${f.name}: ${e.message}`); }
      } else if (MIME[ext(f.name)] && f.size <= MAX_ARCHIVO) arch.push({ nombre: f.name, blob: f, ruta: f.name });
      else desc.push(`${f.name} (formato no admitido o superior a 8 MB)`);
    }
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

  function abre({ categoria, imagenes, onUsar }) {
    st = { cat: categoria, personas: desdeImagenes(imagenes), activa: 0, onUsar };
    $("#msTitulo").textContent = `Subir imágenes · ${categoria}`;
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
