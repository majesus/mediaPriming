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
  assert.equal(await page.locator("#badgeFid").textContent(), "Sin desviaciones declaradas");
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
  await page.click("#config .config-close");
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
  const [d1] = await Promise.all([page.waitForEvent("download"), page.click("#dlEnsayos")]);
  const csv = (await readFile(await d1.path(), "utf8")); assert.ok(csv.split("\r\n").length >= 33); assert.match(csv, /TEST-/);
  const [d2] = await Promise.all([page.waitForEvent("download"), page.click("#dlResumen")]);
  assert.match(await readFile(await d2.path(), "utf8"), /indice_principal_ms/);
  assert.deepEqual(errores, [], "sin errores de consola"); await ctx.close();
}

try {
  if (process.env.SOLO !== "movil") await ciclo("escritorio", { viewport: { width: 1280, height: 800 } }, false);
  await ciclo("movil", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, true);
  console.log("E2E correcto");
} finally { await browser.close(); srv.close(); }
