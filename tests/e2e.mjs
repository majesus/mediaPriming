// Prueba de extremo a extremo con Chrome (escritorio y móvil). Uso: node tests/e2e.mjs [carpeta-capturas]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { writeFile } from "node:fs/promises";

function crc32(b) { let c, t = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; })); c = 0xFFFFFFFF; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(entradas) { // [{nombre, datos}] → Buffer (método 8)
  const loc = [], cen = []; let off = 0;
  for (const { nombre, datos } of entradas) {
    const n = Buffer.from(nombre), d = deflateRawSync(datos), crc = crc32(datos);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(datos.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(datos.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, n, d); cen.push(c, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entradas.length, 8); e.writeUInt16LE(entradas.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}

const raiz = new URL("../", import.meta.url).pathname;
const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const srv = http.createServer(async (q, r) => {
  try { const p = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, ""); const f = join(raiz, p === "/" ? "index.html" : p);
    r.writeHead(200, { "content-type": tipos[extname(f)] || "application/octet-stream" }); r.end(await readFile(f)); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`;
const capt = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });

async function juega(page, movil) {
  const t0 = Date.now();
  for (;;) {
    if (Date.now() - t0 > 240000) throw new Error("tiempo agotado");
    if (await page.locator("#escenario").isHidden()) return;
    if (await page.locator("#lienzo .exp").count()) {
      const n = await page.locator("#lienzo fieldset").count();
      for (let i = 0; i < n; i++) await page.locator(`#lienzo input[name=p${i}][value="${(i % 5) + 3}"]`).evaluate(e => e.click());
      await page.locator("#lienzo .exp button[type=submit]").click(); continue;
    }
    const msg = page.locator("#lienzo .msg button.primary");
    if (await msg.count()) { await msg.first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(30); continue; }
    const pal = await page.locator("#lienzo .pal").first().textContent({ timeout: 50 }).catch(() => null);
    if (pal) {
      const cfg = await page.evaluate(() => __mediaPriming.cfg);
      const pos = cfg.palabras.positivas.includes(pal.toLowerCase());
      const izqEsPos = (await page.locator("#lIzq").textContent()) === "Positiva";
      const izq = pos === izqEsPos;
      if (movil) { try { await page.locator(izq ? "#rIzq" : "#rDer").tap({ timeout: 2000 }); } catch (e) { await page.screenshot({ path: "/tmp/capt/fallo.png" }); console.log(await page.evaluate(() => [__mediaPriming.cfg.respuesta.botones, matchMedia('(pointer:coarse)').matches, document.querySelector('#resp').hidden, getComputedStyle(document.querySelector('#resp')).display, document.querySelector('#escenario').className, document.querySelector('#lienzo').innerHTML.slice(0,200)])); throw e; } }
      else await page.keyboard.press(izq ? cfg.respuesta.teclaIzq : cfg.respuesta.teclaDer);
      await page.waitForFunction(w => !document.querySelector("#lienzo .pal") || document.querySelector("#lienzo .pal").textContent !== w, pal, { timeout: 3000 }).catch(() => {});
    } else await page.waitForTimeout(15);
  }
}

async function ciclo(nombre, opts, movil) {
  const ctx = await browser.newContext(opts); const page = await ctx.newPage();
  const errores = []; page.on("pageerror", e => errores.push(String(e))); page.on("console", m => m.type() === "error" && errores.push(m.text()));
  await page.goto(url); await page.waitForSelector("#tablaFid tbody tr");
  assert.equal(await page.locator("#badgeFid").textContent(), "Adaptación no certificada · sin desviaciones declaradas");
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-01-estudio.png`, fullPage: true });
  // panel de configuración: desliza desde la izquierda
  await page.click("#btnCfg");
  await page.waitForFunction(() => document.querySelector("#config").classList.contains("abierto"));
  await page.waitForTimeout(450);
  assert.equal(await page.locator("#config").evaluate(d => d.open), true);
  assert.equal(await page.getAttribute("#btnCfg", "aria-expanded"), "true");
  const caja = await page.locator("#config").boundingBox(); assert.ok(caja.x <= 1, "el panel nace en el borde izquierdo");
  // ningún <select> nativo visible; sliders con rango válido
  assert.equal(await page.locator("select:not(.ssel-native)").count(), 0, "todo select está sustituido por el selector de mediaESS");
  const rangos = await page.evaluate(() => [...document.querySelectorAll("[data-slider] input[type=range]")].map(i => [+i.min, +i.max, +i.value]));
  assert.ok(rangos.length >= 14 && rangos.every(([a, b, v]) => a < b && v >= a && v <= b), "sliders correctos");
  const elige = async (id, texto) => { await page.locator(`#${id} + details.ssel > summary`).click(); await page.locator(`#${id} + details.ssel label`, { hasText: texto }).first().click(); };
  await elige("preset", "Demostración breve");
  await page.locator("#sl-tiempos-itiMs").fill("200");
  assert.equal(await page.locator("#sl-tiempos-itiMs-o").textContent(), "200 ms");
  await page.fill("#c-se", "semilla-test");
  // imágenes propias: modal de subida con un ZIP de dos personas (subcarpetas) y archivos sueltos
  await elige("co0", "Fotografías subidas");
  const leer = n => readFile(raiz + `assets/primes/${n}.svg`);
  const base = await leer("yo-frontal");
  const entradas = [["Ana/ana-frontal.svg"], ["Ana/ana-perfil.svg"], ["Ana/ana-pie.svg"], ["Ana/ana-sentado.svg"], ["Luis/luis-frontal.svg"], ["Luis/luis-perfil.svg"], ["__MACOSX/Ana/._ana-frontal.svg"]].map(([nombre]) => ({ nombre, datos: base }));
  await writeFile("/tmp/prueba-personas.zip", zip(entradas));
  await page.locator("#listaCat .cat").first().locator("[data-cat=subir]").click();
  await page.waitForSelector("#mSubida[open]");
  assert.equal(await page.locator("#msUsar").isDisabled(), true, "sin imágenes no se puede confirmar");
  await page.setInputFiles("#msArchivos", "/tmp/prueba-personas.zip");
  await page.waitForFunction(() => document.querySelectorAll("#msPersonas .ms-grid figure").length === 6);
  assert.equal(await page.locator("#msPersonas .ms-pers").count(), 2, "una persona por subcarpeta");
  assert.equal(await page.locator("#msPersonas .ms-pers").first().locator("figure").count(), 4);
  assert.equal(await page.locator("#msPersonas select[data-k=postura]").first().inputValue(), "frontal", "postura detectada por nombre");
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-02m-modal.png` });
  await page.locator("#msPersonas .ms-pers").nth(1).locator("[data-k=quita]").first().click();
  assert.equal(await page.locator("#msPersonas .ms-pers").nth(1).locator("figure").count(), 1);
  await page.click("#msUsar"); await page.waitForFunction(() => !document.querySelector("#mSubida").open);
  const prop = await page.evaluate(() => __mediaPriming.propias.pareja.map(m => [m.persona, m.postura]));
  assert.equal(prop.length, 5); assert.deepEqual([...new Set(prop.map(x => x[0]))].sort(), ["Ana", "Luis"]);
  assert.equal(await page.locator("#listaCat .cat").first().locator(".miniaturas img").count(), 5);
  // archivo suelto en una persona nueva y cancelación
  await page.locator("#listaCat .cat").first().locator("[data-cat=subir]").click(); await page.waitForSelector("#mSubida[open]");
  assert.equal(await page.locator("#msPersonas .ms-pers").count(), 2, "el modal recupera las personas ya subidas");
  await page.setInputFiles("#msArchivos", [raiz + "assets/primes/yo-sentado.svg", raiz + "assets/primes/desconocidos-pie.svg"]);
  await page.waitForFunction(() => document.querySelectorAll("#msPersonas .ms-grid figure").length === 7);
  { // ZIP con CRC alterado: la entrada se rechaza y no se añade ninguna imagen
    const buenos = await readFile("/tmp/prueba-personas.zip"), malos = Buffer.from(buenos);
    for (let i = 0; i < malos.length - 4; i++) if (malos.readUInt32LE(i) === 0x02014b50) malos.writeUInt32LE(0xDEADBEEF, i + 16);
    await page.setInputFiles("#msArchivos", { name: "mala.zip", mimeType: "application/zip", buffer: malos });
    await page.waitForFunction(() => /CRC/.test(document.querySelector("#msAviso").textContent));
    assert.equal(await page.locator("#msPersonas .ms-grid figure").count(), 7, "un ZIP con CRC incorrecto no añade imágenes");
  }
  await page.click("#msCancelar"); await page.waitForFunction(() => !document.querySelector("#mSubida").open);
  assert.equal((await page.evaluate(() => __mediaPriming.propias.pareja)).length, 5, "cancelar conserva lo anterior");
  const [dc] = await Promise.all([page.waitForEvent("download"), page.click("#gcfg")]);
  const json = JSON.parse(await readFile(await dc.path(), "utf8")); assert.equal(json.tiempos.itiMs, 200); assert.equal(json.categorias[0].origen, "propio");
  await elige("co0", "Imágenes de prueba");
  // activar «uno mismo», cambiar la categoría principal y volver a la original
  await page.locator("#listaCat .cat").nth(1).locator("input[data-cat=activa]").evaluate(e => e.click());
  await page.evaluate(() => { const s = document.querySelector("#c-principal"); s.value = "yo"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  assert.equal(await page.evaluate(() => __mediaPriming.cfg.categorias.filter(c => c.principal).map(c => c.id).join()), "yo");
  await page.evaluate(() => { const s = document.querySelector("#c-principal"); s.value = "pareja"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.locator("#listaCat .cat").nth(1).locator("input[data-cat=activa]").evaluate(e => e.click());
  assert.equal(await page.evaluate(() => __mediaPriming.cfg.preset), "personalizado");
  await page.locator("#config .cfg-body").evaluate(e => (e.scrollTop = 0)); await page.waitForTimeout(100);
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-02-config.png` });
  await page.locator("#config .cfg-body").evaluate(e => (e.scrollTop = 1500)); await page.waitForTimeout(100);
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-02b-config.png` });
  { // cerrar sin aplicar descarta el borrador
    await page.click("#aplicar"); await page.waitForFunction(() => !document.querySelector("#config").open);
    await page.click("#btnCfg"); await page.waitForFunction(() => document.querySelector("#config").classList.contains("abierto")); await page.waitForTimeout(450);
    await page.evaluate(() => { const s = document.querySelector("#sl-tiempos-itiMs"); s.value = "900"; s.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.click("#config .config-close"); await page.waitForFunction(() => !document.querySelector("#config").open);
    assert.equal(await page.evaluate(() => __mediaPriming.cfg.tiempos.itiMs), 200, "cerrar sin aplicar restaura la configuración anterior");
    await page.click("#btnCfg"); await page.waitForFunction(() => document.querySelector("#config").classList.contains("abierto")); await page.waitForTimeout(450);
  }
  await page.click("#aplicar");
  await page.waitForFunction(() => !document.querySelector("#config").open);
  await page.click("#tabs a[data-vista=tarea]"); await page.waitForSelector("#v-tarea:not([hidden])");
  assert.equal(await page.locator("#btnIniciar").isDisabled(), true);
  await page.check("#consent"); assert.equal(await page.locator("#btnIniciar").isDisabled(), false);
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-03-tarea.png`, fullPage: true });
  await page.fill("#pId", "TEST-" + nombre);
  await page.click("#btnIniciar"); await page.waitForSelector("#escenario:not([hidden])");
  await page.waitForSelector("#lienzo .msg"); if (capt) await page.screenshot({ path: `${capt}/${nombre}-04-instrucciones.png` });
  // captura durante un ensayo con prime
  let hecho = false;
  const vigila = (async () => { try { for (let i = 0; i < 4000 && !hecho; i++) { if (await page.locator("#lienzo .est-img").count()) { if (capt) await page.screenshot({ path: `${capt}/${nombre}-05-prime.png` }); return; } await page.waitForTimeout(8); } } catch { /* contexto cerrado */ } })();
  await juega(page, movil); hecho = true; await vigila;
  await page.waitForSelector("#v-resultados:not([hidden])");
  const ses = await page.evaluate(() => __mediaPriming.sesiones.map(s => ({ n: s.trials.length, completa: s.completa, tipos: [...new Set(s.trials.map(t => t.tipo))], primeMed: s.trials.filter(t => t.tipo === "medida").map(t => t.primeMsReal), acc: s.trials.filter(t => t.acierto).length, tactil: s.tactil })));
  assert.equal(ses.length, 1); assert.equal(ses[0].completa, true);
  assert.equal(ses[0].n, 32, "demo: 16 + 16 ensayos");
  assert.equal(ses[0].acc, 32, "todas las respuestas automáticas deben ser correctas");
  const media = ses[0].primeMed.reduce((a, b) => a + b, 0) / ses[0].primeMed.length;
  assert.ok(Math.abs(media - 300) < 17, "duración media del prime ≈ 300 ms, real: " + media);
  assert.ok(ses[0].primeMed.every(x => Math.abs(x - 300) <= 34), "ningún prime se desvía más de 2 fotogramas");
  console.log(`${nombre}: ${ses[0].n} ensayos, prime medio ${media.toFixed(1)} ms, entrada ${ses[0].tactil ? "táctil" : "teclado"}`);
  await page.waitForSelector(".hero-res"); if (capt) await page.screenshot({ path: `${capt}/${nombre}-06-resultados.png`, fullPage: true });
  // el consentimiento y el identificador no se heredan en la sesión siguiente
  await page.click("#tabs a[data-vista=tarea]"); await page.waitForSelector("#v-tarea:not([hidden])");
  assert.equal(await page.locator("#consent").isChecked(), false, "el consentimiento se reinicia tras cada sesión");
  assert.equal(await page.locator("#btnIniciar").isDisabled(), true);
  await page.click("#tabs a[data-vista=resultados]"); await page.waitForSelector("#v-resultados:not([hidden])");
  const [d1] = await Promise.all([page.waitForEvent("download"), page.click("#dlEnsayos")]);
  const csv = (await readFile(await d1.path(), "utf8")); assert.ok(csv.split("\r\n").length >= 33); assert.match(csv, /TEST-/);
  const [d2] = await Promise.all([page.waitForEvent("download"), page.click("#dlResumen")]);
  assert.match(await readFile(await d2.path(), "utf8"), /indice_principal_ms/);
  const [d3] = await Promise.all([page.waitForEvent("download"), page.click("#dlPaquete")]);
  const paq = JSON.parse(await readFile(await d3.path(), "utf8")); assert.equal(paq.esquema, 2); assert.equal(paq.sesiones[0].ensayos.length, 32); assert.equal(paq.sesiones[0].protocolo_sha256.length, 64); assert.ok(paq.sesiones[0].id.startsWith("S-"));
  { // el paquete .json se puede volver a cargar en Resultados (con otro id, para que no se considere duplicado)
    const copia = { ...paq, sesiones: paq.sesiones.map(x => ({ ...x, id: x.id + "-imp" })) };
    await page.setInputFiles("#fPaquete", { name: "paquete.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(copia)) });
    await page.waitForFunction(() => __mediaPriming.sesiones.length === 2);
    assert.match(await page.locator("#avisoRes").textContent(), /1 sesión\(es\) añadida/);
    assert.match(await page.locator("#resCuerpo").textContent(), /Estímulos de la sesión/);
    await page.setInputFiles("#fPaquete", { name: "paquete.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(copia)) });
    await page.waitForFunction(() => /ya presente/.test(document.querySelector("#avisoRes").textContent));
    if (capt) await page.screenshot({ path: `${capt}/${nombre}-07-importada.png`, fullPage: true });
    await page.evaluate(() => { __mediaPriming.sesiones.splice(1); });
  }
  // copia local: tras recargar, la sesión se recupera desde IndexedDB
  await page.waitForTimeout(300); await page.reload(); await page.waitForFunction(() => window.__mediaPriming && __mediaPriming.sesiones.length === 1);
  assert.equal(await page.evaluate(() => __mediaPriming.sesiones[0].recuperada), true);
  { // modo participante: oculta vistas, fuerza Tarea y exige la clave para salir
    await page.click("#tabs a[data-vista=tarea]"); await page.waitForSelector("#v-tarea:not([hidden])");
    await page.click("#btnParticipante"); assert.equal(await page.locator("#mParticipante").evaluate(d => d.open), true);
    assert.match(await page.locator("#mParticipante").textContent(), /Oculta las pestañas Estudio, Resultados y Configuración/);
    await page.fill("#partClave", "abc"); await page.click("#partOk");
    assert.equal(await page.locator("#partError").isVisible(), true, "clave corta rechazada");
    await page.fill("#partClave", "clave-1"); await page.click("#partOk");
    await page.waitForFunction(() => document.body.classList.contains("modo-participante"));
    assert.equal(await page.locator("#tabs").isVisible(), false); assert.equal(await page.locator("#btnCfg").isVisible(), false);
    await page.evaluate(() => { location.hash = "#resultados"; }); await page.waitForTimeout(150);
    assert.equal(await page.locator("#v-resultados").isHidden(), true, "no se puede entrar a Resultados en modo participante");
    await page.click("#btnSalirPart"); await page.fill("#partClaveSal", "mala"); await page.click("#partOk"); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.body.classList.contains("modo-participante")), true, "clave incorrecta no sale");
    await page.fill("#partClaveSal", "clave-1"); await page.click("#partOk");
    await page.waitForFunction(() => !document.body.classList.contains("modo-participante"));
  }
  assert.deepEqual(errores, [], "sin errores de consola"); await ctx.close();
}

/* MP3-28, MP3-13, MP3-26: importación estricta, refresco sin medir al arrancar y marca de tiempo del consentimiento. */
async function contratos() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  await page.goto(url); await page.waitForSelector("#tablaFid tbody tr");
  await page.click("#btnCfg"); await page.waitForFunction(() => document.querySelector("#config").classList.contains("abierto")); await page.waitForTimeout(450);
  const antes = await page.evaluate(() => JSON.stringify(__mediaPriming.cfg));
  await page.setInputFiles("#fcfg", { name: "vacio.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await page.waitForFunction(() => /no es un archivo de ajustes/.test(document.querySelector("#cfgEstado").textContent));
  assert.equal(await page.evaluate(() => JSON.stringify(__mediaPriming.cfg)), antes, "un JSON ajeno no modifica la configuración");
  await page.setInputFiles("#fcfg", { name: "nulo.json", mimeType: "application/json", buffer: Buffer.from("null") });
  await page.waitForFunction(() => /no es un archivo de ajustes/.test(document.querySelector("#cfgEstado").textContent));
  await page.click("#config .config-close"); await page.waitForFunction(() => !document.querySelector("#config").open);
  await ctx.close();
}

/* Pie de página: el enlace abre el modal «Alcance y límites» y se cierra con Escape y con el botón. */
async function alcance() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  await page.goto(url);
  assert.match(await page.locator(".pie-autoria").textContent(), /Manuel Jesús Sánchez Franco.*inteligencia artificial.*programación y texto.*corrección de texto.*edición de texto/);
  await page.click("#btnAlcance");
  assert.equal(await page.locator("#mAlcance").evaluate(d => d.open), true);
  assert.match(await page.locator("#mAlcance").textContent(), /Aún no implementado/);
  await page.screenshot({ path: process.env.CAPT_ALCANCE || "/tmp/alcance.png" });
  await page.click("#alEntendido");
  assert.equal(await page.locator("#mAlcance").evaluate(d => d.open), false);
  await page.click("#btnAlcance"); await page.keyboard.press("Escape");
  assert.equal(await page.locator("#mAlcance").evaluate(d => d.open), false);
  await page.locator(".pie").screenshot({ path: "/tmp/pie.png" });
  await ctx.close();
}

/* Protocolos de actuación: panel desplegable sobre «Fuentes del procedimiento», sin desbordar en móvil. */
async function protocolos() {
  for (const [w, h] of [[1280, 800], [390, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage();
    await page.goto(url);
    assert.equal(await page.locator("details#protocolos").evaluate(d => d.open), false);
    assert.equal(await page.locator("details#protocolos + details > summary").textContent(), "Fuentes del procedimiento");
    await page.click("details#protocolos > summary");
    assert.equal(await page.locator("details#protocolos .etapa").count(), 9);
    assert.match(await page.locator("details#protocolos").textContent(), /Preinscripción y plan de análisis/);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(sobra <= 1, "desbordamiento horizontal: " + sobra);
    await page.locator("details#protocolos").screenshot({ path: `/tmp/protocolos-${w}.png` });
    await ctx.close();
  }
}

/* Robustez: estímulo roto bloquea el inicio; salir durante la fase de prime cancela sin esperar a la diana. */
async function robustez() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  await page.route("**/assets/primes/ia/mujerA-perfil.jpg", r => r.abort());
  await page.goto(url);
  await page.click("#tabs a[data-vista=tarea]"); await page.check("#consent"); await page.click("#btnIniciar");
  await page.waitForSelector("#lienzo .msg h2:has-text('No se pudo completar')", { timeout: 15000 });
  assert.match(await page.locator("#lienzo .msg").textContent(), /imagen/);
  await page.click("#lienzo .msg button");
  await page.waitForFunction(() => document.querySelector("#escenario").hidden);
  assert.equal(await page.evaluate(() => __mediaPriming.sesiones.length), 0, "no se registra ninguna sesión con estímulos rotos");
  assert.equal(await page.locator("#consent").isChecked(), false);
  await page.unroute("**/assets/primes/ia/mujerA-perfil.jpg");
  // salida durante el prime con ventana de respuesta ilimitada
  await page.evaluate(() => { const c = __mediaPriming.cfg; c.tiempos.primeMs = 600; c.tiempos.ventanaMs = 0; c.estructura.bloquesOrientacion = 0; c.estructura.practica = 0; });
  await page.check("#consent"); await page.click("#btnIniciar"); await page.waitForSelector("#lienzo .msg button.primary");
  await page.click("#lienzo .msg button.primary");
  for (let i = 0; i < 3 && await page.locator("#lienzo .msg button.primary").count(); i++) { await page.click("#lienzo .msg button.primary"); await page.waitForTimeout(100); }
  await page.waitForSelector("#lienzo .est-img", { timeout: 10000 });
  const t0 = Date.now(); await page.keyboard.press("Escape");
  await page.waitForSelector("#lienzo .msg h2:has-text('Salir')", { timeout: 2000 });
  assert.ok(Date.now() - t0 < 700, "la salida durante el prime responde sin esperar a la diana");
  assert.equal(await page.locator("#lienzo .pal").count(), 0, "la palabra diana no llega a mostrarse");
  await page.click("#lienzo .msg button:not(.primary)");
  await page.waitForFunction(() => document.querySelector("#escenario").hidden);
  await ctx.close();
}

try {
  if (process.env.SOLO !== "movil") await ciclo("escritorio", { viewport: { width: 1280, height: 800 } }, false);
  await ciclo("movil", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, true);
  await robustez();
  await contratos();
  await alcance();
  await protocolos();
  console.log("E2E correcto");
} finally { await browser.close(); srv.close(); }
