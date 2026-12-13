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

/* ---- Auditoría: puntuación ---- */
const ens = (val, rt, extra = {}) => ({ val, rt, respondido: rt !== null, acierto: true, agotado: false, ...extra });
const rEnsayo = { soloAciertos: true, tiempoMinMs: 150, tiempoMaxMs: 0, umbralErrores: 20 };

test("clasificaEnsayo: RT negativo, nulo, anticipado, error y agotado no puntúan; límites inclusivos", () => {
  const c = t => M.clasificaEnsayo(t, rEnsayo);
  assert.equal(c(ens("pos", -10)), "tiempo_invalido");
  assert.equal(c(ens("pos", 0)), "tiempo_invalido");
  assert.equal(c(ens("pos", NaN)), "tiempo_invalido");
  assert.equal(c(ens("pos", 149)), "anticipado");
  assert.equal(c(ens("pos", 150)), "");
  assert.equal(c(ens("pos", 400, { acierto: false })), "error");
  assert.equal(c(ens("pos", null, { agotado: true })), "tiempo_agotado");
  assert.equal(M.clasificaEnsayo(ens("pos", 2001), { ...rEnsayo, tiempoMaxMs: 2000 }), "demasiado_lento");
  assert.equal(M.clasificaEnsayo(ens("pos", 2000), { ...rEnsayo, tiempoMaxMs: 2000 }), "");
});

test("mediana de tamaño par es el promedio de los dos centrales", () => {
  assert.equal(M.mediana([400, 800]), 600);
  assert.equal(M.mediana([400, 600, 800]), 600);
  assert.ok(Number.isNaN(M.mediana([])));
});

test("t975 coincide con los cuantiles exactos", () => {
  assert.ok(Math.abs(M.t975(1) - 12.7062) < 1e-3);
  assert.ok(Math.abs(M.t975(5) - 2.5706) < 1e-3);
  assert.ok(Math.abs(M.t975(30) - 2.0423) < 1e-3);
  assert.ok(Math.abs(M.t975(60) - 2.0003) < 1e-3);
  assert.ok(Math.abs(M.t975(1e6) - 1.96) < 1e-3);
  assert.ok(Number.isNaN(M.t975(0)) && Number.isNaN(M.t975(NaN)));
});

test("índice: +100 ms con signo correcto y sin IC con varianza nula", () => {
  const ts = [...Array(8)].flatMap((_, i) => [ens("neg", 750 + i), ens("pos", 650 + i)]);
  const r = M.indice(ts, rEnsayo);
  assert.equal(r.indice, 100); assert.equal(r.nNeg, 8); assert.ok(r.ic95 > 0);
  const cte = M.indice([...Array(8)].flatMap(() => [ens("neg", 750), ens("pos", 650)]), rEnsayo);
  assert.equal(cte.indice, 100); assert.ok(Number.isNaN(cte.ic95));
});

function sesionFicticia(id, completa, delta, n = 8) {
  const cfg = M.crearConfig();
  const mk = (cat, d) => [...Array(n)].flatMap((_, i) => [ens("neg", 650 + d + (i % 3), { tipo: "medida", cat }), ens("pos", 650 + (i % 3), { tipo: "medida", cat })]);
  return { id, participante: id, inicio: "2026-01-01T00:00:00Z", completa, cfg, trials: [...mk("pareja", delta), ...mk("desconocidos", 20)], lados: { pos: "izq" }, semilla: "x" };
}

test("las sesiones incompletas no contaminan la estandarización z", () => {
  const ses = [sesionFicticia("a", true, 0), sesionFicticia("b", true, 100), sesionFicticia("c", true, 200), sesionFicticia("d", false, 5000)];
  const filas = M.csvResumen(ses).trim().split("\r\n"), cab = filas[0].split(","), iz = cab.indexOf("indice_principal_z"), ie = cab.indexOf("elegible_analisis");
  const z = filas.slice(1).map(f => f.split(","));
  assert.equal(z[3][ie], "0"); assert.equal(z[3][iz], "");
  assert.equal(Number(z[0][iz]).toFixed(2), "-1.00"); assert.equal(Number(z[2][iz]).toFixed(2), "1.00");
});

test("contraste pareja − control en el resumen: +80 ms", () => {
  const filas = M.csvResumen([sesionFicticia("a", true, 100)]).trim().split("\r\n"), cab = filas[0].split(","), v = filas[1].split(",");
  assert.equal(Number(v[cab.indexOf("contraste_principal_menos_desconocidos_ms")]), 80);
});

test("la sesión con celdas insuficientes no es elegible", () => {
  const r = M.resume(sesionFicticia("a", true, 100, 3));
  assert.equal(r.elegible, false); assert.match(r.motivoNoElegible, /ensayos válidos/);
});

/* ---- Auditoría: importación robusta y posturas ---- */
test("normalizaConfig resiste entradas hostiles sin lanzar y conserva un estado válido", () => {
  const malos = [
    { categorias: [null, 3, "x", { id: "__proto__", nombre: 5 }, { id: "constructor" }, { id: "a" }, { id: "a" }] },
    { palabras: { positivas: [null, 5, " Feliz ", "feliz", ""], negativas: "x" } },
    { explicita: { pares: [["a"], [1, 2], ["bueno", "malo"], null], puntos: 6 } },
    { estructura: { aleatorizacion: "inventada" }, respuesta: { asignacion: "x", botones: "y", teclaIzq: "<b>" + "z".repeat(99) } },
    { categorias: [] }, null, 5, "texto", [],
  ];
  for (const m of malos) {
    const c = M.normalizaConfig(m);
    assert.ok(c.categorias.length >= 1);
    assert.equal(new Set(c.categorias.map(x => x.id)).size, c.categorias.length, "ids únicos");
    assert.ok(!c.categorias.some(x => ["__proto__", "constructor"].includes(x.id)));
    assert.equal(c.categorias.filter(x => x.activa && x.principal).length, c.categorias.some(x => x.activa) ? 1 : 0);
    assert.ok([5, 7, 9].includes(c.explicita.puntos));
    assert.ok(["completa", "pasadas", "fija"].includes(c.estructura.aleatorizacion));
    assert.ok(c.respuesta.teclaIzq.length <= 12);
    assert.ok(c.palabras.positivas.every(w => typeof w === "string" && w));
    assert.ok(c.explicita.pares.every(p => p.length === 2));
    assert.doesNotThrow(() => M.valida(c, {}));
  }
  assert.deepEqual(M.normalizaConfig({ palabras: { positivas: [" Feliz ", "feliz", "alegre"], negativas: ["triste"] } }).palabras.positivas, ["Feliz", "feliz", "alegre"]);
});

test("detectaPostura reconoce las compuestas antes que las genéricas", () => {
  require("../assets/js/subida.js");
  const d = globalThis.Subida.detectaPostura;
  assert.equal(d("rostro-perfil.jpg"), "perfil");
  assert.equal(d("ana-frontal.svg"), "frontal");
  assert.equal(d("ana_pie.jpg"), "pie");
  assert.equal(d("cuerpo-sentado.png"), "sentado");
  assert.equal(d("IMG_0042.jpg"), "");
});

test("asignación por código: pares a la derecha, impares a la izquierda, reparto 50/50 con códigos consecutivos", () => {
  const cfg = M.crearConfig(); cfg.respuesta.asignacion = "por-codigo";
  assert.equal(M.asignaLados(cfg, () => 0.1, "P-02").pos, "der");
  assert.equal(M.asignaLados(cfg, () => 0.1, "P-03").pos, "izq");
  const pos = Array.from({ length: 40 }, (_, i) => M.asignaLados(cfg, () => 0.1, `P-${i + 1}`).pos);
  assert.equal(pos.filter(x => x === "der").length, 20);
  assert.ok(["der", "izq"].includes(M.asignaLados(cfg, () => 0.1, "sin-digitos").pos));
  assert.equal(M.normalizaConfig({ respuesta: { asignacion: "por-codigo" } }).respuesta.asignacion, "por-codigo");
});

test("lista de palabras por defecto: 8 + 8 sin duplicados ni solapamiento", () => {
  const c = M.normalizaConfig({});
  const pos = c.palabras.positivas, neg = c.palabras.negativas;
  assert.equal(pos.length, 8);
  assert.equal(neg.length, 8);
  assert.equal(new Set([...pos, ...neg]).size, 16);
});
