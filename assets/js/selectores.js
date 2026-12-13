/* Selectores de elección única con la gramática visual de mediaESS (selectores.js):
   cada <select> nativo queda oculto como fuente de verdad (con sus eventos input/change) y se
   sustituye por un desplegable de opciones con casilla circular. Admite una descripción por opción
   (atributo data-d) para explicar qué implica cada elección. */
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const etiqueta = s => { const o = s.options[s.selectedIndex]; return o ? o.textContent : ""; };

  function construye(sel) {
    const d = document.createElement("details"); d.className = "ssel";
    d.innerHTML = '<summary><span class="ms-sum"></span></summary><div class="ms-pop"></div>';
    sel.parentNode.insertBefore(d, sel.nextSibling);
    sel.classList.add("ssel-native"); sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
    const lab = sel.id && document.querySelector(`label[for="${sel.id}"]`);
    if (lab) { d.querySelector("summary").setAttribute("aria-labelledby", `${lab.id || (lab.id = sel.id + "-lab")}`); lab.removeAttribute("for"); }
    d._sel = sel; sel._ssel = d; refresca(d);
    d.addEventListener("toggle", () => { if (d.open) { rellena(d); cierraOtros(d); } });
  }
  function refresca(d) {
    const s = d._sel, t = d.querySelector(".ms-sum"), txt = etiqueta(s) || "—";
    if (t.textContent !== txt) t.textContent = txt;
    d.classList.toggle("dis", s.disabled);
  }
  function rellena(d) {
    const s = d._sel, cur = s.selectedIndex, id = "ssel" + Math.random().toString(36).slice(2, 7);
    const h = [...s.options].map((o, i) => o.hidden ? "" :
      `<label class="${o.disabled ? "dis " : ""}${i === cur ? "selected" : ""}"><input type="radio" name="${id}" data-i="${i}"${i === cur ? " checked" : ""}${o.disabled ? " disabled" : ""}><span>${esc(o.textContent)}${o.dataset.d ? `<small>${esc(o.dataset.d)}</small>` : ""}</span></label>`).join("");
    d.querySelector(".ms-pop").innerHTML = `<div class="ms-list" role="radiogroup" aria-label="${esc(etiqueta(s))}">${h}</div>`;
  }
  function cierraOtros(d) { document.querySelectorAll("details.ssel[open]").forEach(x => { if (x !== d) x.open = false; }); }
  function escanea(raiz) {
    (raiz || document).querySelectorAll("select").forEach(s => { if (!s._ssel && !s.multiple && s.parentNode) construye(s); });
    document.querySelectorAll("details.ssel").forEach(d => { if (!d._sel.isConnected) d.remove(); else refresca(d); });
  }
  document.addEventListener("change", e => {
    const r = e.target.closest && e.target.closest("details.ssel input[type=radio]");
    if (r) {
      const d = r.closest("details.ssel"), s = d._sel; s.selectedIndex = +r.dataset.i;
      d.open = false; refresca(d);
      s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true }));
      d.querySelector("summary").focus({ preventScroll: true });
    } else if (e.target.tagName === "SELECT" && e.target._ssel) refresca(e.target._ssel);
  });
  document.addEventListener("click", e => { document.querySelectorAll("details.ssel[open]").forEach(x => { if (!x.contains(e.target)) x.open = false; }); });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const abierto = document.querySelector("details.ssel[open]");
    if (abierto) { e.preventDefault(); e.stopPropagation(); abierto.open = false; abierto.querySelector("summary").focus(); }
  }, true);
  new MutationObserver(() => { if (document.body.classList.contains("en-tarea")) return; requestAnimationFrame(() => escanea()); }).observe(document.body, { childList: true, subtree: true });
  window.Selectores = { refresca: () => escanea() };
  escanea();
})();
