// Capturas con una sesión sintética realista (efecto de priming simulado). Uso: node tests/visual.mjs carpeta
import { createRequire } from "node:module";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const raiz = new URL("../", import.meta.url).pathname, out = process.argv[2] || "/tmp/capt";
const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer(async (q, r) => { try { const p = new URL(q.url, "http://x").pathname; const f = join(raiz, p === "/" ? "index.html" : p); r.writeHead(200, { "content-type": tipos[extname(f)] || "x" }); r.end(await readFile(f)); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [n, o] of [["d", { viewport: { width: 1280, height: 900 } }], ["m", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext(o), p = await c.newPage(); await p.goto(url);
  await p.evaluate(() => {
    const M = Motor, cfg = M.crearConfig(), rng = M.mulberry32(3);
    const im = Object.fromEntries(M.activas(cfg).map(x => [x.id, M.imagenesPorDefecto(x.id)]));
    const bl = M.construyeSesion(cfg, im, rng), trials = []; let g = 0;
    const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rng(); return (u - 3) * 0.8; };
    bl.forEach((b, bi) => b.ensayos.forEach((t, i) => {
      let rt = 640 + 90 * gauss() * 2 + (t.val === "neg" ? 0 : 0);
      if (t.tipo === "medida" && t.cat === "pareja") rt += t.val === "neg" ? 38 : 0;
      if (t.tipo === "medida" && t.cat === "desconocidos") rt += t.val === "neg" ? 6 : 0;
      rt += bi * 8; const err = rng() < 0.05; if (rng() < 0.015) rt += 700;
      trials.push({ ...t, bloque: bi + 1, global: ++g, n: i + 1, respondido: true, agotado: false, acierto: !err, rt, ladoCorrecto: "der", ladoRespondido: err ? "izq" : "der", via: "teclado", primeMsSolicitado: 300, primeMsReal: 300 + (rng() < .04 ? 17 : 0), mascaraMsReal: 0, isiMsReal: 0, soaMsReal: 300 });
    }));
    __mediaPriming.sesiones.push({ id: "SDEMO", participante: "P-DEMO", inicio: new Date().toISOString(), cfg, semilla: "3", lados: { pos: "der", neg: "izq" }, trials, completa: true, refrescoMs: 16.7, tactil: false,
      explicita: { objeto: "su matrimonio", puntos: 7, respuestas: cfg.explicita.pares.map(([a, b], i) => ({ item: a + "|" + b, valor: 5 + (i % 3 === 0 ? 1 : 0), invertido: false })) } });
  });
  await p.evaluate(() => { location.hash = "#resultados"; });
  await p.waitForSelector(".hero-res"); await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/v-${n}-resultados.png`, fullPage: true });
  await p.click("#btnCfg"); await p.waitForTimeout(600); await p.evaluate(() => document.querySelectorAll("details.cg").forEach(d => (d.open = true)));
  const cuerpo = p.locator("#config .cfg-body");
  for (const [k, sel] of [["cat", "#listaCat"], ["tiempos", "#sl-tiempos-primeMs"], ["resp", "#c-as"]]) {
    await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/v-${n}-cfg-${k}.png` });
  }
  await p.locator("#c-as + details.ssel > summary").click(); await p.waitForTimeout(200); await p.locator("#c-as + details.ssel").scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/v-${n}-cfg-select.png` });
  await c.close();
}
await b.close(); srv.close(); console.log("capturas listas");
