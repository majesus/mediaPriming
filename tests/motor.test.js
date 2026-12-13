const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../assets/js/motor.js");

const imagenes = cfg => Object.fromEntries(M.activas(cfg).map(c => [c.id, M.imagenesPorDefecto(c.id)]));

test("la réplica por defecto produce 3 bloques de 48 ensayos", () => {
  const cfg = M.crearConfig(); cfg.categorias[1].activa = true;
  const b = M.construyeSesion(cfg, imagenes(cfg), M.mulberry32(1));
  assert.deepEqual(b.map(x => x.tipo), ["orientacion", "medida", "medida"]);
  assert.deepEqual(b.map(x => x.ensayos.length), [48, 48, 48]);
  assert.equal(M.ensayosTotales(cfg), 144);
});

test("cada palabra aparece una vez por categoría y bloque de medida, y las orientaciones se reparten por igual", () => {
  const cfg = M.crearConfig(); cfg.categorias[1].activa = true;
  const [, m] = M.construyeSesion(cfg, imagenes(cfg), M.mulberry32(7));
  for (const c of cfg.categorias) {
    const ts = m.ensayos.filter(t => t.cat === c.id);
    assert.equal(ts.length, 16);
    assert.equal(new Set(ts.map(t => t.palabra)).size, 16);
    for (const v of ["pos", "neg"]) {
      const cuenta = {};
      ts.filter(t => t.val === v).forEach(t => (cuenta[t.img.id] = (cuenta[t.img.id] || 0) + 1));
      assert.deepEqual(Object.values(cuenta), [2, 2, 2, 2]);
    }
  }
});

test("la semilla hace reproducible el orden y semillas distintas lo cambian", () => {
  const cfg = M.crearConfig(), im = imagenes(cfg);
  const f = s => M.construyeSesion(cfg, im, M.mulberry32(s)).map(b => b.ensayos.map(t => t.palabra + t.cat).join()).join("|");
  assert.equal(f(5), f(5));
  assert.notEqual(f(5), f(6));
});

test("orden fijo conserva la secuencia categoría-palabra", () => {
  const cfg = M.crearConfig(); cfg.categorias[1].activa = true; cfg.estructura.aleatorizacion = "fija";
  const [, m] = M.construyeSesion(cfg, imagenes(cfg), M.mulberry32(1));
  assert.equal(m.ensayos[0].cat, "pareja"); assert.equal(m.ensayos[16].cat, "yo");
});

test("asignación de lados: fija y alternada", () => {
  const cfg = M.crearConfig(); cfg.respuesta.asignacion = "positivo-derecha";
  assert.deepEqual(M.asignaLados(cfg, () => 0), { pos: "der", neg: "izq" });
  cfg.respuesta.asignacion = "alternar";
  assert.equal(M.asignaLados(cfg, () => 0.9).pos, "izq");
});

test("el índice es TR(negativas) − TR(positivas) con solo aciertos", () => {
  const t = (val, rt, acierto = true) => ({ val, rt, acierto, respondido: true });
  const r = M.crearConfig().respuesta;
  const i = M.indice([t("neg", 700), t("neg", 900), t("neg", 5000, false), t("pos", 600), t("pos", 800)], r);
  assert.equal(i.trNeg, 800); assert.equal(i.trPos, 700); assert.equal(i.indice, 100);
});

test("exclusión por ≥ 20 % de errores", () => {
  const cfg = M.crearConfig();
  const mk = (n, e) => ({ cfg, trials: Array.from({ length: n }, (_, i) => ({ tipo: "medida", cat: "pareja", val: "pos", rt: 700, acierto: i >= e, respondido: true })) });
  assert.equal(M.resume(mk(10, 2)).excluido, true);
  assert.equal(M.resume(mk(10, 1)).excluido, false);
});

test("la fidelidad marca la réplica como coincidente y detecta desviaciones", () => {
  const cfg = M.crearConfig();
  assert.equal(M.fidelidad(cfg).filter(f => f.estado === "difiere").length, 0);
  cfg.tiempos.primeMs = 200;
  assert.equal(M.fidelidad(cfg).filter(f => f.estado === "difiere").length, 1);
});

test("validación: faltan imágenes propias y teclas duplicadas", () => {
  const cfg = M.crearConfig(); cfg.categorias[0].origen = "propio"; cfg.respuesta.teclaDer = "f";
  assert.equal(M.valida(cfg, {}).errores.length, 2);
});

test("CSV: escapa comillas y neutraliza fórmulas", () => {
  const cfg = M.crearConfig();
  const s = { id: "s1", participante: "=CMD()", inicio: "x", cfg, lados: { pos: "der" }, semilla: 1,
    trials: [{ tipo: "medida", cat: "pareja", global: 1, bloque: 2, n: 1, img: { nombre: 'a"b' }, palabra: "feliz", val: "pos", acierto: true, rt: 612.345, respondido: true }], completa: true };
  const c = M.csvEnsayos([s]);
  assert.match(c, /'=CMD\(\)/); assert.match(c, /"a""b"/); assert.match(c, /612\.35|612\.34/);
  assert.match(M.csvResumen([s]), /pareja_indice_ms/);
});

test("normalizaConfig descarta claves desconocidas y garantiza una principal", () => {
  const c = M.normalizaConfig({ tiempos: { primeMs: 250, hack: 1 }, categorias: [{ id: "a b!", nombre: "A" }], zzz: 1 });
  assert.equal(c.tiempos.primeMs, 250); assert.equal("hack" in c.tiempos, false);
  assert.equal(c.categorias[0].principal, true); assert.equal(c.categorias[0].id, "ab");
});

test("cicladorPersonas: cada persona aparece por igual y sus posturas rotan sin repetirse", () => {
  const ims = ["A", "B"].flatMap(p => ["frontal", "perfil", "pie", "sentado"].map(o => ({ id: p + o, nombre: p + o, persona: p, postura: o })));
  const c = M.cicladorPersonas(ims, M.mulberry32(7)), v = Array.from({ length: 8 }, c);
  assert.equal(v.filter(x => x.persona === "A").length, 4);
  for (const p of ["A", "B"]) assert.equal(new Set(v.filter(x => x.persona === p).map(x => x.postura)).size, 4);
});

test("una sola persona (pareja): las cuatro posturas se reparten por igual en 8 ensayos", () => {
  const ims = M.imagenesPorDefecto("pareja", "ia", "mujerA");
  const c = M.cicladorPersonas(ims, M.mulberry32(3)), cuenta = {};
  Array.from({ length: 8 }, c).forEach(x => (cuenta[x.postura] = (cuenta[x.postura] || 0) + 1));
  assert.deepEqual(Object.values(cuenta), [2, 2, 2, 2]);
});
