const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../assets/js/motor.js");

const imagenes = cfg => Object.fromEntries(M.activas(cfg).map(c => [c.id, M.imagenesPorDefecto(c.id)]));

test("preset por defecto (dos categorías activas): 3 bloques de 32 ensayos, 96 en total (MP2-33)", () => {
  const cfg = M.crearConfig();
  assert.equal(M.activas(cfg).length, 2);
  const b = M.construyeSesion(cfg, imagenes(cfg), M.mulberry32(1));
  assert.deepEqual(b.map(x => x.ensayos.length), [32, 32, 32]);
  assert.equal(M.ensayosTotales(cfg), 96);
});

test("variante de tres categorías (no es el preset por defecto): 3 bloques de 48 ensayos", () => {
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

function sesionFicticia(id, completa, delta, n = 16) {
  const cfg = M.crearConfig();
  const mk = (cat, d) => [...Array(n)].flatMap((_, i) => [ens("neg", 650 + d + (i % 3), { tipo: "medida", cat }), ens("pos", 650 + (i % 3), { tipo: "medida", cat })]);
  const trials = [...mk("pareja", delta), ...mk("desconocidos", 20)];
  trials.forEach(t => (t.primeMsReal = 300));
  return { id, participante: id, inicio: "2026-01-01T00:00:00Z", completa, cfg, trials, lados: { pos: "izq" }, semilla: "x", refrescoMs: 16.7, refrescoFiable: true };
}

test("el resumen ya no exporta una puntuación z por pestaña (MP2-13) y las sesiones incompletas no son elegibles", () => {
  const ses = [sesionFicticia("a", true, 0), sesionFicticia("d", false, 5000)];
  const filas = M.csvResumen(ses).trim().split("\r\n"), cab = filas[0].split(","), ie = cab.indexOf("elegible_analisis");
  assert.equal(cab.includes("indice_principal_z"), false);
  assert.equal(filas[1].split(",")[ie], "1"); assert.equal(filas[2].split(",")[ie], "0");
});

test("calidad temporal, interrupciones y modalidad mixta vuelven inelegible la sesión (MP2-06)", () => {
  const base = () => { const s = sesionFicticia("t", true, 100); s.refrescoMs = 16.7; s.trials.forEach(t => (t.primeMsReal = 300)); return s; };
  assert.equal(M.resume(base()).elegible, true);
  const a = base(); a.refrescoFiable = false; assert.match(M.resume(a).motivoNoElegible, /refresco/);
  const b = base(); b.trials.forEach(t => (t.primeMsReal = 400)); assert.match(M.resume(b).motivoNoElegible, /temporización/);
  const c = base(); c.interrupciones = [{ fase: "prime" }]; assert.match(M.resume(c).motivoNoElegible, /interrupci/);
  const d = base(); d.vias = ["teclado", "tactil"]; assert.match(M.resume(d).motivoNoElegible, /modalidades/);
});

test("contadores coherentes: anticipados según el mínimo configurado, errores y omisiones separados (MP2-18)", () => {
  const s = sesionFicticia("c", true, 100);
  s.cfg.respuesta.tiempoMinMs = 300;
  s.trials.push(ens("pos", 250, { tipo: "medida", cat: "pareja" }), ens("pos", 600, { tipo: "medida", cat: "pareja", acierto: false }), ens("neg", null, { tipo: "medida", cat: "pareja", agotado: true }));
  const r = M.resume(s);
  assert.equal(r.anticipados, 1); assert.equal(r.erroresRespuesta, 1); assert.equal(r.omisiones, 1);
});

test("contraste con control insuficiente es NA, nunca cero (MP2-17)", () => {
  const s = sesionFicticia("x", true, 100);
  s.trials = s.trials.filter(t => t.cat === "pareja" || t.val === "pos" || t.rt % 2 === 0).filter((t, i) => t.cat === "pareja" || i % 5 === 0);
  const filas = M.csvResumen([s]).trim().split("\r\n"), cab = filas[0].split(","), v = filas[1].split(",");
  assert.equal(v[cab.indexOf("contraste_principal_menos_desconocidos_ms")], "");
});

test("importación: ids duplicados con sufijo no provocan bucle infinito (MP2-28)", () => {
  const id = "abcdefghijklmnopqrst";
  const c = M.normalizaConfig({ categorias: [{ id }, { id: id + "-3" }, { id }, { id }].map((x, i) => ({ ...x, nombre: "c" + i, activa: true })) });
  assert.equal(new Set(c.categorias.map(x => x.id)).size, 4);
});

test("teclas: se normalizan y se rechazan modificadores, navegación e iguales (MP2-10)", () => {
  assert.equal(M.normalizaTecla("F"), "f"); assert.equal(M.normalizaTecla("Control"), ""); assert.equal(M.normalizaTecla("Enter"), ""); assert.equal(M.normalizaTecla(" "), ""); assert.equal(M.normalizaTecla("F5"), "");
  const c = M.normalizaConfig({ respuesta: { teclaIzq: "J", teclaDer: "j" } });
  assert.equal(c.respuesta.teclaIzq, "f"); assert.equal(c.respuesta.teclaDer, "j");
  const d = M.normalizaConfig({ respuesta: { teclaIzq: "Meta", teclaDer: "K" } });
  assert.equal(d.respuesta.teclaIzq, "f"); assert.equal(d.respuesta.teclaDer, "k");
});

test("validación semántica: límites de tiempo incoherentes y sesiones desmesuradas (MP2-34)", () => {
  const c = M.crearConfig();
  c.respuesta.tiempoMinMs = 500; c.respuesta.tiempoMaxMs = 400;
  assert.ok(M.valida(c).errores.some(e => /límite superior/.test(e)));
  const d = M.crearConfig(); d.tiempos.ventanaMs = 200; d.respuesta.tiempoMinMs = 300;
  assert.ok(M.valida(d).errores.some(e => /ventana/.test(e)));
  const e = M.crearConfig(); e.estructura.bloquesMedida = 6; e.estructura.repeticionesMedida = 4; e.palabras.positivas = Array.from({ length: 30 }, (_, i) => "p" + i); e.palabras.negativas = Array.from({ length: 30 }, (_, i) => "n" + i);
  assert.ok(M.valida(e).errores.some(x => /más de/.test(x)));
  assert.equal(M.valida(M.crearConfig()).errores.length, 0);
});

test("fidelidad: una lista de palabras editada pierde la etiqueta normativa (MP2-12)", () => {
  const c = M.crearConfig(); c.palabras.positivas = ["bueno"];
  assert.match(M.fidelidad(c).find(f => f.parametro === "Lista de palabras").actual, /sin respaldo normativo/);
  assert.match(M.fidelidad(M.crearConfig()).find(f => f.parametro === "Lista de palabras").actual, /Stadthagen/);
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

test("exportación: columnas de trazabilidad y CSV de interrupciones por intento (MP2-05/29)", () => {
  const s = sesionFicticia("i", true, 100);
  s.esquema = 2; s.versionApp = "abc12345"; s.protocoloSha256 = "p".repeat(64); s.consentimiento = { momento: "2026-01-01T00:00:00Z", sha256: "c".repeat(64) };
  s.interrupciones = [{ ensayo: 5, bloque: 2, fase: "diana", motivo: "foco", momento: "2026-01-01T00:01:00Z", prime_visto: true }];
  const filas = M.csvResumen([s]).trim().split("\r\n"), cab = filas[0].split(","), v = filas[1].split(",");
  assert.equal(v[cab.indexOf("protocolo_sha256")], "p".repeat(64)); assert.equal(v[cab.indexOf("version_app")], "abc12345"); assert.equal(v[cab.indexOf("esquema")], "2");
  const inter = M.csvInterrupciones([s]).trim().split("\r\n");
  assert.equal(inter.length, 2); assert.match(inter[1], /diana,foco,1/);
});

test("un cambio de tamaño de ventana durante un ensayo vuelve inelegible la sesión (MP2-39)", () => {
  const s = sesionFicticia("r", true, 100); s.cambiosTamano = 2; s.pantalla = { w: 1280, h: 800, dpr: 2, completa: false };
  assert.match(M.resume(s).motivoNoElegible, /tamaño/);
  const f = M.csvResumen([s]).trim().split("\r\n"), cab = f[0].split(","), v = f[1].split(",");
  assert.equal(v[cab.indexOf("cambios_tamano")], "2"); assert.equal(v[cab.indexOf("pantalla_px")], "1280x800");
});

/* ---- MP3-07, MP3-15, MP3-24, MP3-41: elegibilidad estricta, cobertura por celda, exportación y fixtures ---- */
test("MP3-15: un refresco desconocido o la ausencia de tiempos de presentación impiden la elegibilidad", () => {
  const a = sesionFicticia("a", true, 100); a.refrescoFiable = undefined;
  assert.equal(M.resume(a).elegible, false); assert.match(M.resume(a).motivoNoElegible, /refresco/);
  const b = sesionFicticia("b", true, 100); b.trials.forEach(t => delete t.primeMsReal);
  assert.equal(M.resume(b).elegible, false); assert.match(M.resume(b).motivoNoElegible, /sin tiempos de presentación/);
  const c = sesionFicticia("c", true, 100); c.trials[0].primeMsReal = NaN;
  assert.match(M.resume(c).motivoNoElegible, /1 ensayo\(s\) de medida sin tiempos/);
  assert.equal(M.resume(sesionFicticia("d", true, 100)).elegible, true);
  assert.equal(M.csvResumen([a]).trim().split("\r\n")[1].split(",")[M.csvResumen([a]).split("\r\n")[0].split(",").indexOf("refresco_fiable")], "");
});

test("MP3-07: errores concentrados en una celda impiden la elegibilidad aunque la tasa global sea baja; contraste NA", () => {
  const s = sesionFicticia("e", true, 100, 16);
  // 5 ensayos negativos de la categoría principal con error: quedan 11/16 = 68,75 % < 75 %
  let k = 0; for (const t of s.trials) if (t.cat === "pareja" && t.val === "neg" && k < 5) { t.acierto = false; k++; }
  const r = M.resume(s);
  assert.equal(r.principal.nNeg, 11); assert.equal(r.principal.esperadosNeg, 16);
  assert.equal(r.elegible, false); assert.match(r.motivoNoElegible, /cobertura/);
  const filas = M.csvResumen([s]).trim().split("\r\n"), cab = filas[0].split(",");
  assert.equal(filas[1].split(",")[cab.indexOf("contraste_principal_menos_desconocidos_ms")], "");
});

test("MP3-07: valida advierte de los protocolos que jamás alcanzarían el mínimo de ensayos por celda", () => {
  const cfg = M.crearConfig(); cfg.estructura.bloquesMedida = 1; cfg.palabras.positivas = cfg.palabras.positivas.slice(0, 3); cfg.palabras.negativas = cfg.palabras.negativas.slice(0, 3);
  assert.ok(M.valida(cfg, {}).avisos.some(e => /ninguna sesión podrá ser elegible/.test(e)));
  assert.equal(M.valida(M.crearConfig(), {}).avisos.some(e => /elegible|cobertura/.test(e)), false);
});

test("MP3-24: las categorías con imágenes propias se seudonimizan en CSV y JSON; dataset_tipo distingue demo de investigación", () => {
  const cfg = M.crearConfig(); cfg.categorias.forEach(c => (c.origen = "propio"));
  const s = sesionFicticia("p", true, 100); s.cfg = cfg;
  s.trials.forEach(t => (t.img = { id: "x1", nombre: "Cristina-frontal.jpg", persona: "Cristina", postura: "frontal" }));
  const csv = M.csvEnsayos([s]), json = M.paqueteJson([s]);
  assert.equal(/Cristina/.test(csv), false); assert.equal(/Cristina/.test(json), false);
  assert.match(csv, /persona_1/); assert.match(csv, /investigacion_propias/);
  const d = sesionFicticia("d", true, 100); d.trials.forEach(t => (t.img = { id: "m", nombre: "mujerA-frontal.jpg", persona: "mujerA", postura: "frontal" }));
  assert.match(M.csvEnsayos([d]), /demo_o_prueba/); assert.match(M.csvEnsayos([d]), /mujerA-frontal\.jpg/);
});

test("MP3-41: fixtures de índice y contraste", () => {
  const mk = (n, p) => [...Array(8)].flatMap((_, i) => [ens("neg", n + (i % 2), {}), ens("pos", p + (i % 2), {})]);
  const dif = (n, p) => { const r = M.indice(mk(n, p), rEnsayo); return Math.round(r.indice); };
  assert.equal(dif(800, 700), 100); assert.equal(dif(600, 700), -100);
  const sin = M.indice([], rEnsayo); assert.ok(Number.isNaN(sin.indice));
  const lim = { ...rEnsayo, tiempoMinMs: 150 };
  assert.notEqual(M.clasificaEnsayo(ens("pos", 149), lim), ""); assert.equal(M.clasificaEnsayo(ens("pos", 150), lim), "");
  assert.equal(M.celdaOk(8, 16), false); assert.equal(M.celdaOk(12, 16), true); assert.equal(M.celdaOk(7, 8), false);
  const ex = M.puntuaExplicita({ respuestas: [{ valor: 1, invertido: true }, { valor: 1, invertido: false }] }, 7);
  assert.equal(ex, 4);
});

test("escala explícita: 15 pares y polaridad original de la misma longitud", () => {
  const c = M.crearConfig();
  assert.equal(c.explicita.pares.length, 15);
  assert.equal(M.POLARIDAD_ORIGINAL.length, 15);
  assert.equal(c.explicita.polaridadOriginal, true);
});

test("MP4-27 (T09): los ensayos previstos salen del protocolo, no de lo observado; 8 de 16 con la marca completa no es elegible", () => {
  const r = M.resume(sesionFicticia("p8", true, 100, 8));
  assert.equal(r.elegible, false);
  assert.equal(r.principal.esperadosNeg, 16);
  assert.match(r.motivoNoElegible, /cobertura|recuento/);
  const dup = sesionFicticia("dup", true, 100); dup.trials.forEach((t, i) => (t.global = i + 1)); dup.trials[3].global = 1;
  assert.match(M.resume(dup).motivoNoElegible, /duplicados/);
});

test("MP4-28 (T10): una sesión inelegible conserva el índice descriptivo, pero el estimando analítico, el contraste y la inclusión quedan vacíos", () => {
  const s = sesionFicticia("inel", true, 100); s.interrupciones = [{ fase: "prime" }];
  assert.equal(M.resume(s).elegible, false);
  const f = M.csvResumen([s]).trim().split("\r\n"), cab = f[0].split(","), v = f[1].split(",");
  assert.ok(Number.isFinite(+v[cab.indexOf("indice_principal_ms")]));
  assert.equal(v[cab.indexOf("indice_principal_analitico_ms")], "");
  assert.equal(v[cab.indexOf("contraste_principal_menos_desconocidos_ms")], "");
  const e = M.csvEnsayos([s]).trim().split("\r\n"), ce = e[0].split(","), fe = e.slice(1).map(l => l.split(","));
  assert.ok(fe.every(c => c[ce.indexOf("incluido_en_indice")] === "0"));
  assert.ok(fe.every(c => c[ce.indexOf("valido_rt")] === "1"));
  assert.ok(JSON.parse(M.paqueteJson([s])).sesiones[0].ensayos.every(t => t.incluido_en_estimando === false));
  const ok = sesionFicticia("ok", true, 100);
  assert.equal(M.csvEnsayos([ok]).trim().split("\r\n").slice(1).every(l => l.split(",")[ce.indexOf("incluido_en_indice")] === "1"), true);
});

test("MP4-35 (T22): la medida explícita exige un ítem por par, sin repetidos y con valores enteros dentro de la escala", () => {
  const todos = (v, inv = false) => Array.from({ length: 15 }, (_, i) => ({ item: `p${i}|n${i}`, valor: v, invertido: inv }));
  assert.equal(M.puntuaExplicita({ respuestas: todos(7) }, 7, 15), 7);
  assert.equal(M.puntuaExplicita({ respuestas: todos(1) }, 7, 15), 1);
  assert.equal(M.puntuaExplicita({ respuestas: todos(7, true) }, 7, 15), 1);
  assert.ok(Number.isNaN(M.puntuaExplicita({ respuestas: todos(7).slice(0, 14) }, 7, 15)));
  assert.ok(Number.isNaN(M.puntuaExplicita({ respuestas: todos(8) }, 7, 15)));
  assert.ok(Number.isNaN(M.puntuaExplicita({ respuestas: todos(3.5) }, 7, 15)));
  const dupl = todos(4); dupl[1].item = dupl[0].item;
  assert.ok(Number.isNaN(M.puntuaExplicita({ respuestas: dupl }, 7, 15)));
});
