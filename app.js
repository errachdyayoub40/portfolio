(() => {
const S = window.SITE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- bind content ---------- */
$$("[data-bind]").forEach(el => el.textContent = S[el.dataset.bind]);
$$("[data-bind-html]").forEach(el => el.innerHTML = S[el.dataset.bindHtml]);
document.title = `${S.fullName} · ${S.role}`;
$("#bookBtn").href = S.bookingUrl;
$("#cvBtn").href = S.cvUrl;
$("#liBtn").href = S.linkedin;
$("#ghBtn").href = S.github;
$("#year").textContent = new Date().getFullYear();

const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800); };

/* ---------- curtain ---------- */
addEventListener("load", () => setTimeout(() => $("#curtain").classList.add("gone"), 500));
setTimeout(() => $("#curtain").classList.add("gone"), 2500);

/* ---------- ticker ---------- */
const tickHtml = S.ticker.map(t => `<span>${esc(t)}</span>`).join("");
$("#ticker").innerHTML = tickHtml.repeat(4);

/* ---------- rotating title ---------- */
const rot = $("#rotator");
let ri = 0;
function showTitle(text) {
  rot.innerHTML = text.split(" ").map(w =>
    `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join("")}</span>`
  ).join(" ");
  $$(".ch", rot).forEach((c, i) => c.style.animationDelay = i * 28 + "ms");
}
function nextTitle() {
  const chars = $$(".ch", rot);
  chars.forEach((c, i) => { c.style.animationDelay = i * 12 + "ms"; c.classList.add("out"); });
  setTimeout(() => { ri = (ri + 1) % S.rotatingTitles.length; showTitle(S.rotatingTitles[ri]); }, 300 + chars.length * 12);
}
showTitle(S.rotatingTitles[0]);
setInterval(nextTitle, 3800);

/* ---------- clay head ---------- */
const svg = $("#clay");
const CX = 300, CY = 265, RX = 150, RY = 185, N = 28;
const base = [], off = [], vel = [];
for (let i = 0; i < N; i++) {
  const a = (i / N) * Math.PI * 2 - Math.PI / 2;
  // slightly egg-shaped: narrower chin
  const sq = Math.sin(a) > 0 ? 0.86 + 0.14 * (1 - Math.sin(a)) : 1;
  base.push([CX + Math.cos(a) * RX * sq, CY + Math.sin(a) * RY]);
  off.push([0, 0]); vel.push([0, 0]);
}
const pt = i => { i = (i + N) % N; return [base[i][0] + off[i][0], base[i][1] + off[i][1]]; };

function smoothPath(points, closed = true) {
  const n = points.length; let d = "";
  const P = i => closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  d += `M${P(0)[0].toFixed(1)} ${P(0)[1].toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + (closed ? "Z" : "");
}

// how much a feature at (x,y) moves with the clay around it
function localShift(x, y, k = 0.75) {
  let sx = 0, sy = 0, sw = 0;
  for (let i = 0; i < N; i++) {
    const dx = base[i][0] - x, dy = base[i][1] - y;
    const w = Math.exp(-(dx * dx + dy * dy) / (2 * 110 * 110));
    sx += off[i][0] * w; sy += off[i][1] * w; sw += w;
  }
  return [sx / sw * k, sy / sw * k];
}

let mouse = [CX, CY + 400], blink = 1, flip = 1, backSide = false;
let grab = null; // {i, sx, sy}
const els = Object.fromEntries(["head", "hairPath", "ear1", "ear2", "brow1", "brow2", "eye1", "eye2", "pupil1", "pupil2", "nose", "mouth", "face", "headGroup"].map(id => [id, document.getElementById(id)]));

function render() {
  const pts = Array.from({ length: N }, (_, i) => pt(i));
  els.head.setAttribute("d", smoothPath(pts));

  // ears follow side points
  const ears = [[N * 0.25 | 0, 1], [N * 0.75 | 0, -1]];
  [els.ear2, els.ear1].forEach((el, k) => {
    const [i, s] = ears[k]; const p = pt(i);
    const x = p[0] + s * 10, y = p[1] + 10;
    el.setAttribute("d", `M${x - s * 6} ${y - 34} C${x + s * 34} ${y - 44} ${x + s * 40} ${y + 30} ${x - s * 4} ${y + 34}Z`);
  });

  // hair: top arc of head pushed outward + fringe
  const top = [];
  for (let i = -8; i <= 8; i++) {
    const p = pt(i), c = [CX, CY];
    top.push([c[0] + (p[0] - c[0]) * 1.07, c[1] + (p[1] - c[1]) * 1.07 - 6]);
  }
  const L = pt(-8), R = pt(8);
  const fringeY = backSide ? CY + RY * 0.9 : CY - 70;
  const sh = localShift(CX, CY - 80);
  let d = smoothPath(top, false);
  if (backSide) {
    const bottom = [pt(8), pt(10), pt(14), pt(18), pt(20)];
    d += smoothPath(bottom, false).replace("M", "L") + "Z";
  } else {
    d += ` C${R[0] - 10} ${R[1] - 60} ${CX + 90 + sh[0]} ${fringeY - 10 + sh[1]} ${CX + 40 + sh[0]} ${fringeY - 30 + sh[1]}`
      + ` C${CX + 10 + sh[0]} ${fringeY + 6 + sh[1]} ${CX - 60 + sh[0]} ${fringeY - 8 + sh[1]} ${CX - 90 + sh[0]} ${fringeY - 20 + sh[1]}`
      + ` C${CX - 120 + sh[0]} ${fringeY - 10 + sh[1]} ${L[0] + 10} ${L[1] - 40} ${L[0] + 4} ${L[1]}Z`;
  }
  els.hairPath.setAttribute("d", d);

  els.face.style.display = backSide ? "none" : "";
  if (!backSide) {
    const pulling = !!grab;
    const look = [(mouse[0] - CX) / 600, (mouse[1] - CY) / 600].map(v => Math.max(-1, Math.min(1, v)));
    [[-58, els.eye1, els.pupil1, els.brow1, -1], [58, els.eye2, els.pupil2, els.brow2, 1]].forEach(([dx, eye, pup, brow, s]) => {
      const bx = CX + dx, by = CY + 5, [sx, sy] = localShift(bx, by);
      const ex = bx + sx, ey = by + sy;
      eye.setAttribute("cx", ex); eye.setAttribute("cy", ey);
      eye.setAttribute("ry", (pulling ? 16 : 12) * blink);
      pup.setAttribute("cx", ex + look[0] * 8); pup.setAttribute("cy", ey + look[1] * 5);
      pup.setAttribute("r", pulling ? 5 : 7.5);
      pup.style.opacity = blink < 0.3 ? 0 : 1;
      const lift = pulling ? -14 : 0;
      brow.setAttribute("d", `M${ex - 26} ${ey - 26 + lift + (s < 0 ? 4 : 0)} Q${ex} ${ey - 40 + lift} ${ex + 26} ${ey - 26 + lift + (s > 0 ? 4 : 0)}`);
    });
    const [nx, ny] = localShift(CX, CY + 50);
    els.nose.setAttribute("d", `M${CX - 4 + nx} ${CY + 20 + ny} Q${CX - 20 + nx} ${CY + 62 + ny} ${CX + 4 + nx} ${CY + 70 + ny}`);
    const [mx, my] = localShift(CX, CY + 110);
    const x = CX + mx, y = CY + 108 + my;
    els.mouth.setAttribute("d", pulling
      ? `M${x - 18} ${y} C${x - 18} ${y - 26} ${x + 18} ${y - 26} ${x + 18} ${y} C${x + 18} ${y + 30} ${x - 18} ${y + 30} ${x - 18} ${y}Z`
      : `M${x - 44} ${y - 6} Q${x} ${y + 34} ${x + 44} ${y - 6} Q${x} ${y + 12} ${x - 44} ${y - 6}Z`);
  }
  els.headGroup.setAttribute("transform", `translate(${CX} 0) scale(${flip} 1) translate(${-CX} 0)`);
}

// spring physics
function step() {
  for (let i = 0; i < N; i++) {
    if (grab) {
      // grabbed region follows pointer with falloff
      let di = Math.abs(i - grab.i); di = Math.min(di, N - di);
      const w = Math.exp(-(di * di) / 6);
      const tx = grab.dx * w, ty = grab.dy * w;
      off[i][0] += (tx - off[i][0]) * 0.35; off[i][1] += (ty - off[i][1]) * 0.35;
      vel[i] = [0, 0];
    } else {
      vel[i][0] = (vel[i][0] - off[i][0] * 0.09) * 0.86;
      vel[i][1] = (vel[i][1] - off[i][1] * 0.09) * 0.86;
      off[i][0] += vel[i][0]; off[i][1] += vel[i][1];
    }
  }
  render();
  requestAnimationFrame(step);
}

function svgPoint(e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
svg.addEventListener("pointerdown", e => {
  const p = svgPoint(e);
  if (Math.hypot((p.x - CX) / (RX + 60), (p.y - CY) / (RY + 60)) > 1) return;
  let best = 0, bd = Infinity;
  for (let i = 0; i < N; i++) { const q = pt(i), d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < bd) { bd = d; best = i; } }
  grab = { i: best, sx: p.x, sy: p.y, dx: 0, dy: 0 };
  svg.setPointerCapture(e.pointerId); svg.classList.add("grabbing");
  $("#pullHint").classList.add("hide");
});
svg.addEventListener("pointermove", e => {
  const p = svgPoint(e); mouse = [p.x, p.y];
  if (!grab) return;
  const dx = p.x - grab.sx, dy = p.y - grab.sy, len = Math.hypot(dx, dy);
  const max = 170, k = len > 0 ? max * Math.tanh(len / max) / len : 0; // rubbery resistance
  grab.dx = dx * k; grab.dy = dy * k;
});
const release = () => {
  if (!grab) return;
  // fling: give velocity so it wobbles back
  for (let i = 0; i < N; i++) vel[i] = [-off[i][0] * 0.15, -off[i][1] * 0.15];
  grab = null; svg.classList.remove("grabbing");
};
svg.addEventListener("pointerup", release);
svg.addEventListener("pointercancel", release);
addEventListener("pointermove", e => { if (!grab) { const p = svgPoint(e); mouse = [p.x, p.y]; } });

// blink
(function blinkLoop() {
  setTimeout(() => {
    const t0 = performance.now();
    (function b(t) { const k = Math.max(0, (t - t0) / 160); blink = k < 1 ? Math.abs(1 - k * 2) * 0.9 + 0.1 : 1; if (k < 1) requestAnimationFrame(b); })(t0);
    blinkLoop();
  }, 2200 + Math.random() * 3000);
})();

// flip
let flipping = false;
$("#flipBtn").onclick = () => {
  if (flipping) return; flipping = true;
  const t0 = performance.now(), dur = 900;
  let swapped = false;
  (function f(t) {
    const k = Math.max(0, Math.min(1, (t - t0) / dur));
    flip = Math.cos(k * Math.PI);
    if (!swapped && k > 0.5) { backSide = !backSide; swapped = true; $("#flipBtn").textContent = backSide ? "Back to clay" : "Flip me"; }
    flip = Math.abs(flip) < 0.02 ? 0.02 : Math.abs(flip);
    if (k < 1) requestAnimationFrame(f); else { flip = 1; flipping = false; }
  })(t0);
};
requestAnimationFrame(step);

/* ---------- stats count-up + reveal ---------- */
$("#stats").innerHTML = S.stats.map((s, i) =>
  `<div class="stat reveal" style="transition-delay:${i * 90}ms"><b data-v="${s.value}" data-p="${esc(s.prefix || "")}" data-s="${esc(s.suffix || "")}">${esc(s.prefix || "")}0${esc(s.suffix || "")}</b><p>${esc(s.label)}</p></div>`).join("");
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add("in"); io.unobserve(en.target);
  const b = $("b[data-v]", en.target); if (!b) return;
  const v = +b.dataset.v, t0 = performance.now();
  (function c(t) { const k = Math.max(0, Math.min(1, (t - t0) / 1400)), e = 1 - Math.pow(1 - k, 3);
    b.textContent = b.dataset.p + Math.round(v * e) + b.dataset.s; if (k < 1) requestAnimationFrame(c); })(t0);
}), { threshold: .3 });
$$(".reveal").forEach(el => io.observe(el));

/* ---------- case deck ---------- */
const deck = $("#deck"); let cards = [], idx = 0, mode = "pro";
const rnd = i => ((i * 7919) % 9 - 4) * 1.1; // stable pseudo-random tilt

function buildDeck(items, personal = false) {
  deck.innerHTML = ""; idx = 0;
  cards = items.map((c, i) => {
    const el = document.createElement("article");
    el.className = "card";
    el.style.background = c.color || ["#F1DCC6", "#E3BB96", "#F6E7D8"][i % 3];
    el.innerHTML = personal
      ? `<div class="meta"><b>Off the clock</b><span>${i + 1} / ${items.length}</span></div>
         <div class="art">♥</div>
         <div><h3>${esc(c.title)}</h3><p class="sub">${esc(c.sub)}</p></div>`
      : `<div class="meta"><span><b>${esc(c.company)}</b>${c.years ? " · " + esc(c.years) : ""}</span><span><b>${i + 1}</b> / ${items.length}</span></div>
         <div class="art">${esc(c.numbers[0][0])}</div>
         <div><h3>${esc(c.title)}</h3><p class="sub">${esc(c.sub)}</p></div>
         <span class="chip open">${esc(c.tag)} · open →</span>`;
    deck.appendChild(el);
    dragCard(el, i, personal);
    return el;
  });
  $("#caseTotal").textContent = items.length; $("#doneN").textContent = items.length;
  layout();
}
function layout() {
  cards.forEach((el, i) => {
    const k = i - idx;
    if (k < 0) { el.style.transform = `translate(-130vw, 40px) rotate(-30deg)`; el.style.opacity = 0; el.style.zIndex = 0; }
    else {
      el.style.opacity = k > 3 ? 0 : 1;
      el.style.zIndex = 100 - k;
      el.style.transform = `translate(${k * 10}px, ${k * 12}px) rotate(${k === 0 ? 0 : rnd(i)}deg) scale(${1 - k * 0.04})`;
    }
  });
  $("#caseIdx").textContent = Math.min(idx + 1, cards.length);
  $("#deckDone").classList.toggle("show", idx >= cards.length);
}
function dragCard(el, i, personal) {
  let sx = 0, sy = 0, dx = 0, dy = 0, down = false;
  el.addEventListener("pointerdown", e => {
    if (i !== idx) return;
    down = true; sx = e.clientX; sy = e.clientY; dx = dy = 0;
    el.setPointerCapture(e.pointerId); el.classList.add("dragging");
  });
  el.addEventListener("pointermove", e => {
    if (!down) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 14}deg)`;
  });
  const up = () => {
    if (!down) return; down = false; el.classList.remove("dragging");
    if (dx < -90) { idx++; layout(); }
    else if (dx > 90 && idx > 0) { idx--; layout(); }
    else if (Math.hypot(dx, dy) < 6 && !personal) openCase(i);
    else layout();
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
}
addEventListener("keydown", e => {
  if ($("#modal").classList.contains("open") || document.activeElement.matches("input,textarea")) return;
  if (e.key === "ArrowRight" && idx < cards.length) { idx++; layout(); }
  if (e.key === "ArrowLeft" && idx > 0) { idx--; layout(); }
});
$("#shuffleBtn").onclick = $("#profBtn").onclick = () => { mode = "pro"; buildDeck(S.cases); };
$("#persBtn").onclick = () => { mode = "personal"; buildDeck(S.personal, true); };
buildDeck(S.cases);

$("#caseList").innerHTML = S.cases.map((c, i) =>
  `<button class="case-row reveal" data-case="${i}"><small>${esc(c.company)} · ${esc(c.tag)}</small><b>${esc(c.title)}</b></button>`).join("");
$$(".case-row").forEach(b => { io.observe(b); b.onclick = () => openCase(+b.dataset.case); });

/* ---------- modal ---------- */
function openCase(i) {
  const c = S.cases[i];
  $("#mTag").textContent = `${c.company} · ${c.tag}`;
  $("#mBody").innerHTML = `<p class="muted">${esc(c.company)}${c.years ? " · " + esc(c.years) : ""}</p>
    <h1>${esc(c.title)}</h1>
    <p class="muted" style="margin-bottom:12px">The project in numbers</p>
    <div class="nums">${c.numbers.map(([n, l]) => `<div><b>${esc(n)}</b>${esc(l)}</div>`).join("")}</div>
    <ul>${c.body.map(([k, v]) => `<li><b>${esc(k)}</b> ${esc(v)}</li>`).join("")}</ul>`;
  $("#modal").classList.add("open"); $("#modal").setAttribute("aria-hidden", "false");
  history.replaceState(null, "", "#case-" + (i + 1));
  document.body.style.overflow = "hidden";
}
function closeModal() {
  $("#modal").classList.remove("open"); $("#modal").setAttribute("aria-hidden", "true");
  history.replaceState(null, "", location.pathname); document.body.style.overflow = "";
}
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
$("#copyLink").onclick = () => navigator.clipboard.writeText(location.href).then(() => toast("Link copied"));
const m = location.hash.match(/^#case-(\d+)$/); if (m && S.cases[m[1] - 1]) openCase(m[1] - 1);

/* ---------- chat ---------- */
const chat = $("#chat"), msgs = $("#msgs");
function addMsg(text, who) {
  const d = document.createElement("div"); d.className = "msg " + who; d.textContent = text;
  msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d;
}
function reply(text) {
  const d = addMsg("", "bot typing");
  setTimeout(() => {
    d.classList.remove("typing"); let i = 0;
    (function type() { d.textContent = text.slice(0, ++i); msgs.scrollTop = msgs.scrollHeight; if (i < text.length) setTimeout(type, 14); })();
  }, 600);
}
function ask(q) {
  addMsg(q, "me");
  let a = S.chat[q];
  if (!a) {
    const words = q.toLowerCase().match(/\w{3,}/g) || [];
    let best = null, score = 0;
    for (const k in S.chat) { const s = words.filter(w => k.toLowerCase().includes(w)).length; if (s > score) { score = s; best = k; } }
    a = best ? S.chat[best] : `Good question! I don't have that answer ready. Email me at ${S.email} and I'll reply myself.`;
  }
  reply(a);
}
$("#qs").innerHTML = Object.keys(S.chat).map(q => `<button class="chip">${esc(q)}</button>`).join("");
$$("#qs .chip").forEach(b => b.onclick = () => ask(b.textContent));
$("#askForm").onsubmit = e => { e.preventDefault(); const v = $("#askInput").value.trim(); if (v) { ask(v); $("#askInput").value = ""; } };
let greeted = false;
function openChat() {
  chat.classList.add("open"); chat.setAttribute("aria-hidden", "false");
  if (!greeted) { greeted = true; reply(`Hi! I'm ${S.name}, in clay. Ask me anything, or pick a question below.`); }
}
$("#chatBtn").onclick = openChat;

/* ---------- open / close helpers ---------- */
$$("[data-open]").forEach(b => b.onclick = () => {
  if (b.dataset.open === "about") { openChat(); setTimeout(() => ask("Tell me about yourself"), 400); }
  if (b.dataset.open === "contact") { $("#contact").scrollIntoView(); setTimeout(() => $$(".tab")[1].click(), 500); }
});
$$("[data-close]").forEach(b => b.onclick = () => {
  if (b.dataset.close === "chat") { chat.classList.remove("open"); chat.setAttribute("aria-hidden", "true"); }
  else closeModal();
});
addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); chat.classList.remove("open"); } });
$("#toTop").onclick = e => { e.preventDefault(); scrollTo({ top: 0 }); };

/* ---------- contact ---------- */
let topic = "A design role";
$$("#topics .chip").forEach(c => c.onclick = () => { $$("#topics .chip").forEach(x => x.classList.remove("on")); c.classList.add("on"); topic = c.textContent; updateLinks(); });
$$(".tab").forEach(t => t.onclick = () => {
  $$(".tab").forEach(x => x.classList.toggle("on", x === t));
  $$(".panel").forEach(p => p.classList.toggle("on", p.dataset.panel === t.dataset.tab));
});
function updateLinks() {
  const body = encodeURIComponent($("#cMsg").value);
  const su = encodeURIComponent(topic);
  $("#gmailLink").href = `https://mail.google.com/mail/?view=cm&to=${S.email}&su=${su}&body=${body}`;
  $("#mailtoLink").href = `mailto:${S.email}?subject=${su}&body=${body}`;
}
$("#cMsg").addEventListener("input", updateLinks); updateLinks();
$("#copyMail").onclick = () => navigator.clipboard.writeText(S.email).then(() => toast("Email copied"));
$("#contactForm").onsubmit = e => {
  e.preventDefault();
  const body = `${$("#cMsg").value}\n\nFrom: ${$("#cEmail").value}`;
  location.href = `mailto:${S.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`;
  toast("Opening your mail app…");
};
})();
