// Los proyectos se leen del HTML (lista «Explorador»): una sola fuente para el mapa, la consola y los filtros.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");
const items = $$(".rows li").map(el => ({ el, ...el.dataset, temas: el.dataset.temas.split(",") }));
const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const open = url => window.open(url, "_blank", "noopener");
const seen = (el, fn, opt) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, opt); o.observe(el); };

/* Demo incrustada */
const dlg = $("#demo"), frame = $("iframe", dlg);
const showDemo = (url, name) => { $("#demo-t").textContent = name; $(".bar a", dlg).href = url; frame.title = "Demo de " + name; frame.src = url; dlg.showModal(); };
$(".bar button", dlg).onclick = () => dlg.close();
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onclose = () => { if (!dlg.open) frame.src = "about:blank"; };
$$("[data-demo]").forEach(b => b.onclick = () => showDemo(b.dataset.demo, b.dataset.name));

/* Pestañas (patrón de 21st: Featured Project Hero) */
const tabs = $$("[role=tab]"), panels = $$("[role=tabpanel]");
// Desde 900 px la lista es vertical y se recorre con las flechas de arriba y abajo.
const tall = matchMedia("(min-width:900px)"), turn = () => tabs[0].parentElement.setAttribute("aria-orientation", tall.matches ? "vertical" : "horizontal");
turn(); tall.onchange = turn;
const pick = (i, focus) => tabs.forEach((t, k) => {
  const on = k === i; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; panels[k].hidden = !on; panels[k].classList.toggle("in", on);
  if (on && focus) { t.focus({ preventScroll: true }); t.scrollIntoView({ inline: "nearest", block: "nearest" }); }
});
pick(0); panels[0].classList.remove("in");
tabs.forEach((t, i) => {
  t.onclick = () => pick(i, true);
  t.onkeydown = e => { const next = (i + 1) % tabs.length, prev = (i - 1 + tabs.length) % tabs.length; const n = { ...(tall.matches ? { ArrowDown: next, ArrowUp: prev } : { ArrowRight: next, ArrowLeft: prev }), Home: 0, End: tabs.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); pick(n, true); } };
});

/* Cifras: cuentan una vez al entrar en pantalla */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "\u202f");
if (!calm.matches) {
  $$(".num").forEach(el => seen(el, () => {
    const to = +el.dataset.n, t0 = performance.now();
    const f = t => { const k = Math.min((t - t0) / 1400, 1); el.textContent = fmt(to * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }));
  const fig = $("figure"); fig.classList.add("wait");
  seen(fig, () => { fig.classList.remove("wait"); $(".chart").classList.add("grow"); }, { threshold: .3 });
}
const chart = $(".chart"), tip = $(".tip"), bars = $$("rect", chart);
let week = 52;
const showWeek = i => {
  week = Math.max(0, Math.min(bars.length - 1, i)); const w = chart.clientWidth;
  bars.forEach((b, k) => b.classList.toggle("on", k === week)); tip.hidden = false; tip.textContent = bars[week].dataset.t;
  const h = tip.offsetWidth / 2; tip.style.left = Math.max(h, Math.min(w - h, (week + .5) / bars.length * w)) + "px";
};
const hideWeek = () => { tip.hidden = true; bars.forEach(b => b.classList.remove("on")); };
chart.onpointermove = chart.onpointerdown = e => { const r = chart.getBoundingClientRect(); showWeek(Math.floor((e.clientX - r.left) / r.width * bars.length)); };
chart.onpointerleave = e => { if (e.pointerType === "mouse") hideWeek(); };
chart.onfocus = () => { if (chart.matches(":focus-visible")) showWeek(week); };
chart.onblur = hideWeek;
chart.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); showWeek(week + d); } };

/* Filtros y vista previa */
$$(".filters button").forEach(b => b.onclick = () => {
  $$(".filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  let n = 0; items.forEach(p => { p.el.hidden = b.dataset.f && p.tipo !== b.dataset.f; if (!p.el.hidden) n++; });
  $("#count").textContent = n + (n === 1 ? " proyecto" : " proyectos");
});
const peek = $("#peek");
if (matchMedia("(hover: hover) and (min-width: 1001px)").matches) items.forEach(p => {
  if (!p.img) return;
  p.el.onpointerenter = () => { peek.src = `assets/shots/${p.img}.webp`; peek.hidden = false; };
  p.el.onpointermove = e => { const y = Math.min(e.clientY + 24, innerHeight - 210); peek.style.transform = `translate(${Math.min(e.clientX + 28, innerWidth - 370)}px,${y}px)`; };
  p.el.onpointerleave = () => { peek.hidden = true; };
});

/* Consola */
const log = $("#log"), cmd = $("#cmd"), past = []; let at = 0;
const put = (txt, cls, url) => { const d = document.createElement("div"); if (cls) d.className = cls; if (url) { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = txt; d.append(a); } else d.textContent = txt; log.append(d); };
const find = q => items.find(p => plain(p.id) === q) || items.find(p => plain(p.id + " " + p.name).includes(q));
const cmds = {
  ayuda: () => [["proyectos", "lista de proyectos"], ["proyectos cursos", "filtra por tipo o tema"], ["abrir <nombre>", "abre un proyecto"], ["temas", "en qué trabajo"], ["contacto", "dónde escribirme"], ["limpiar", "vacía la pantalla"]].forEach(([a, b]) => put(a + ": " + b)),
  proyectos: q => { const k = q.replace(/s$/, ""), l = items.filter(p => !k || plain(p.tipo + " " + p.temas.join(" ") + (p.tipo === "Charla" ? " clase" : "")).includes(k)); l.length ? l.forEach(p => put(p.name, "", p.url)) : put(`No hay proyectos de «${q}». Prueba con «temas».`); },
  temas: () => temas.forEach(t => put(`${t.padEnd(18)}${items.filter(p => p.temas.includes(t)).length} proyectos`)),
  contacto: () => { put("LinkedIn", "", "https://linkedin.com/in/ulisesgonzalez"); put("GitHub", "", "https://github.com/gonzalezulises"); put("2nmas1.com", "", "https://2nmas1.com"); },
  limpiar: () => { log.textContent = ""; },
  abrir: q => { const p = q && find(q); if (!p) return put(q ? `No encuentro «${q}». Escribe «proyectos» para ver los nombres.` : "Falta el nombre. Ejemplo: abrir climalab"); put("Abriendo " + p.name + "…"); p.emb === "1" ? showDemo(p.url, p.name) : open(p.url); }
};
const temas = [...new Set(items.flatMap(p => p.temas))];
const run = raw => {
  const [c, ...r] = plain(raw.trim()).split(/\s+/); if (!c) return;
  past.push(raw); at = past.length; put("$ " + raw, "in");
  Object.hasOwn(cmds, c) ? cmds[c](r.join(" ")) : put(`«${c}» no es un comando. Escribe «ayuda».`);
  log.scrollTop = log.scrollHeight;
};
$("#cli").onsubmit = e => { e.preventDefault(); run(cmd.value); cmd.value = ""; };
cmd.onkeydown = e => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === "ArrowUp" ? -1 : 1))); cmd.value = past[at] || ""; } };
$$("[data-c]").forEach(b => b.onclick = () => run(b.dataset.c));
run("ayuda");
$(".hero [href='#consola']").addEventListener("click", () => cmd.focus({ preventScroll: true }));

/* Mapa: cada proyecto se une a sus temas; se arrastra y se abre (idea de 21st: Network Graph) */
const map = $("#map"), cv = $("canvas", map), ctx = cv.getContext("2d");
let W, H, dpr, box, alpha = 1, raf = 0, visible = false, grab = null, hot = null;
const nodes = [], links = [];
const mk = (cls, name) => { const e = document.createElement("span"); e.className = "node " + cls; map.append(e); return { e, name, x: 0, y: 0, vx: 0, vy: 0 }; };
temas.forEach(t => { const n = mk("tema", t); n.e.textContent = t; n.tema = true; nodes.push(n); });
items.forEach(p => {
  const n = mk(p.img ? "shot" : "dot", p.name); n.p = p;
  if (p.img) { const i = new Image(); i.src = `assets/shots/${p.img}.webp`; i.alt = ""; i.draggable = false; n.e.append(i); }
  const b = document.createElement("b"); b.textContent = p.name; n.e.append(b); nodes.push(n);
  p.temas.forEach(t => links.push([nodes[temas.indexOf(t)], n]));
});
const size = () => {
  W = map.clientWidth; H = map.clientHeight; dpr = Math.min(devicePixelRatio, 2); cv.width = W * dpr; cv.height = H * dpr;
  const wide = innerWidth > 1000, w = wide ? Math.min(132, W * .085) : Math.max(62, Math.min(104, W * .15));
  map.style.setProperty("--w", w + "px");
  box = wide ? [W * .5, 40, W - 40, H - 64] : [10, 10, W - 10, H - 30];
  nodes.forEach(n => { n.w = n.e.offsetWidth; n.h = n.e.offsetHeight; });
};
const seed = () => nodes.forEach((n, i) => { const a = i * 2.4, r = Math.sqrt(i / nodes.length); n.x = (box[0] + box[2]) / 2 + Math.cos(a) * r * (box[2] - box[0]) / 2; n.y = (box[1] + box[3]) / 2 + Math.sin(a) * r * (box[3] - box[1]) / 2; });
const step = () => {
  const bw = box[2] - box[0], bh = box[3] - box[1], L = Math.sqrt(bw * bh / nodes.length);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j]; let dx = b.x - a.x || .1, dy = b.y - a.y || .1; const d2 = dx * dx + dy * dy, f = Math.min(L * L * .55 / d2, 2) * alpha, d = Math.sqrt(d2);
    a.vx -= dx / d * f * 2; a.vy -= dy / d * f * 2; b.vx += dx / d * f * 2; b.vy += dy / d * f * 2;
    // choque entre rectángulos: ninguna captura tapa a otra
    const ox = (a.w + b.w) / 2 + 12 - Math.abs(dx), oy = (a.h + b.h) / 2 + 12 - Math.abs(dy);
    if (ox > 0 && oy > 0) { if (ox < oy) { const s = Math.sign(dx) * ox * .25; a === grab || (a.x -= s); b === grab || (b.x += s); } else { const s = Math.sign(dy) * oy * .25; a === grab || (a.y -= s); b === grab || (b.y += s); } }
  }
  links.forEach(([a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - L * 1.05) * .012 * alpha; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; });
  nodes.forEach(n => { if (n !== grab) { n.x += n.vx *= .82; n.y += n.vy *= .82; } n.x = Math.max(box[0] + n.w / 2, Math.min(box[2] - n.w / 2, n.x)); n.y = Math.max(box[1] + n.h / 2, Math.min(box[3] - n.h / 2, n.y)); });
  alpha = Math.max(alpha * .985, 0);
};
const draw = t => {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  nodes.forEach((n, i) => { const k = calm.matches || n === grab || hot ? 0 : 3; n.dx = n.x + Math.sin(t / 1900 + i * 1.7) * k; n.dy = n.y + Math.cos(t / 2300 + i * 2.1) * k; n.e.style.transform = `translate(${n.dx - n.w / 2}px,${n.dy - n.h / 2}px)`; });
  links.forEach(([a, b], i) => {
    const on = hot && (a === hot || b === hot);
    ctx.strokeStyle = on ? "rgba(244,241,234,.9)" : hot ? "rgba(244,241,234,.07)" : "rgba(244,241,234,.26)"; ctx.lineWidth = on ? 1.75 : 1;
    ctx.beginPath(); ctx.moveTo(a.dx, a.dy); ctx.lineTo(b.dx, b.dy); ctx.stroke();
    if (calm.matches || (hot && !on)) return;
    const k = (t / 3800 + i * .37) % 1; ctx.fillStyle = "rgba(244,241,234,.85)"; ctx.beginPath(); ctx.arc(a.dx + (b.dx - a.dx) * k, a.dy + (b.dy - a.dy) * k, 1.8, 0, 7); ctx.fill();
  });
};
const loop = t => { raf = 0; if (alpha > .01 || grab) step(); draw(t); if (visible && !document.hidden && (!calm.matches || grab || alpha > .01)) raf = requestAnimationFrame(loop); };
const wake = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
const light = n => { if (hot === n) return; hot = n; map.classList.toggle("focus", !!n); nodes.forEach(m => { m.e.classList.toggle("me-hot", m === n); m.e.classList.toggle("hot", !!n && (m === n || links.some(l => l.includes(n) && l.includes(m)))); }); if (n && !n.tema) { const b = $("b", n.e), h = b.offsetWidth / 2 + 6; b.style.marginLeft = Math.max(h, Math.min(W - h, n.x)) - n.x + "px"; } wake(); };
nodes.forEach(n => {
  let sx, sy, moved;
  n.e.onpointerenter = e => { if (e.pointerType === "mouse" && !grab) light(n); };
  n.e.onpointerleave = e => { if (e.pointerType === "mouse" && !grab) light(null); };
  n.e.onpointerdown = e => { sx = e.clientX; sy = e.clientY; moved = false; if (e.pointerType === "mouse") { e.preventDefault(); n.e.setPointerCapture(e.pointerId); grab = n; } };
  n.e.onpointermove = e => { if (grab !== n) return; if (Math.hypot(e.clientX - sx, e.clientY - sy) > 5) moved = true; if (moved) { const r = map.getBoundingClientRect(); n.x = e.clientX - r.left; n.y = e.clientY - r.top; n.vx = n.vy = 0; alpha = Math.max(alpha, .5); wake(); } };
  n.e.onpointerup = n.e.onpointercancel = () => { if (grab === n) grab = null; };
  n.e.onclick = () => { // en táctil, el primer toque muestra el nombre y el segundo abre
    if (moved) return; if (hot !== n) return light(n);
    if (n.p) n.p.emb === "1" ? showDemo(n.p.url, n.p.name) : open(n.p.url);
  };
});
map.onpointerdown = e => { if (e.target === cv) light(null); };
const settle = rest => { alpha = 1; for (let i = 0; i < 260; i++) step(); alpha = rest; draw(0); wake(); };
size(); seed(); settle(calm.matches ? 0 : .25); map.classList.add("on");
new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(map);
document.addEventListener("visibilitychange", wake);
let lastW = innerWidth; addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; size(); seed(); settle(calm.matches ? 0 : .25); });
document.fonts.ready.then(() => { size(); settle(calm.matches ? 0 : .4); });

/* Sección activa en la cabecera */
const nav = $$(".nav nav a"); const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) nav.forEach(a => a.hash === "#" + e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); }), { rootMargin: "-45% 0px -50%" });
$$("section[id]").forEach(s => spy.observe(s));
