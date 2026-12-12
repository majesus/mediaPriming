// Prueba de extremo a extremo con Chrome (escritorio y móvil). Uso: node tests/e2e.mjs [carpeta-capturas]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import assert from "node:assert/strict";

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
  assert.equal(await page.locator("#badgeFid").textContent(), "Réplica fiel");
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-01-estudio.png`, fullPage: true });
  // menú de configuración (patrón mediaVOZ)
  await page.click("#btnCfg"); assert.equal(await page.locator("#config").evaluate(d => d.open), true);
  assert.equal(await page.getAttribute("#btnCfg", "aria-expanded"), "true");
  await page.selectOption("#preset", "demo"); await page.fill("#c-it", "150"); await page.locator("#c-it").dispatchEvent("change");
  await page.fill("#c-se", "semilla-test");
  await page.waitForTimeout(450);
  // imágenes propias: subir dos siluetas a la categoría «Pareja» y guardar/abrir ajustes
  await page.selectOption("#co0", "propio");
  await page.setInputFiles("#cf0", [raiz + "assets/primes/yo-frontal.svg", raiz + "assets/primes/yo-perfil.svg"]);
  assert.equal(await page.locator("#listaCat .cat").first().locator(".miniaturas img").count(), 2);
  assert.equal((await page.evaluate(() => __mediaPriming.propias.pareja)).length, 2);
  const [dc] = await Promise.all([page.waitForEvent("download"), page.click("#gcfg")]);
  const json = JSON.parse(await readFile(await dc.path(), "utf8")); assert.equal(json.tiempos.itiMs, 150); assert.equal(json.categorias[0].origen, "propio");
  await page.selectOption("#co0", "defecto");
  if (capt) await page.screenshot({ path: `${capt}/${nombre}-02-config.png` });
  await page.click("#config .config-close"); assert.equal(await page.locator("#config").evaluate(d => d.open), false);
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
  assert.equal(ses[0].n, 48, "demo: 24 + 24 ensayos");
  assert.equal(ses[0].acc, 48, "todas las respuestas automáticas deben ser correctas");
  const media = ses[0].primeMed.reduce((a, b) => a + b, 0) / ses[0].primeMed.length;
  assert.ok(Math.abs(media - 300) < 17, "duración media del prime ≈ 300 ms, real: " + media);
  assert.ok(ses[0].primeMed.every(x => Math.abs(x - 300) <= 34), "ningún prime se desvía más de 2 fotogramas");
  console.log(`${nombre}: ${ses[0].n} ensayos, prime medio ${media.toFixed(1)} ms, entrada ${ses[0].tactil ? "táctil" : "teclado"}`);
  await page.waitForSelector("#titular"); if (capt) await page.screenshot({ path: `${capt}/${nombre}-06-resultados.png`, fullPage: true });
  const [d1] = await Promise.all([page.waitForEvent("download"), page.click("#dlEnsayos")]);
  const csv = (await readFile(await d1.path(), "utf8")); assert.ok(csv.split("\r\n").length >= 49); assert.match(csv, /TEST-/);
  const [d2] = await Promise.all([page.waitForEvent("download"), page.click("#dlResumen")]);
  assert.match(await readFile(await d2.path(), "utf8"), /indice_diana_ms/);
  assert.deepEqual(errores, [], "sin errores de consola"); await ctx.close();
}

try {
  if (process.env.SOLO !== "movil") await ciclo("escritorio", { viewport: { width: 1280, height: 800 } }, false);
  await ciclo("movil", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, true);
  console.log("E2E correcto");
} finally { await browser.close(); srv.close(); }
