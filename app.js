// Kaun Artist — no server needed.
// Every round is computed from a seed, so phones in a party never have to
// talk to each other: the same party code + round number gives every phone
// the same word, the same con artist and the same first player.
(() => {
const $ = id => document.getElementById(id);
const W = window.WORDS;
const CATS = ["Mixed", ...Object.keys(W)];
const CUSTOM = "Custom word";
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 symbols, no I/O/0/1

/* ---------- deterministic randomness ---------- */
function mix(...xs) {
  let h = 0x811c9dc5;
  for (const x of xs) {
    h = Math.imul(h ^ (x >>> 0), 16777619);
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  }
  return h >>> 0;
}
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffled(list, seed) {
  const a = list.slice(), r = rng(seed);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Fresh seed: crypto randomness mixed with time and Math.random, so even a
// browser with a broken crypto source never repeats a seed.
function freshSeed() {
  let c = 0;
  try { const a = new Uint32Array(2); crypto.getRandomValues(a); c = a[0] ^ a[1]; } catch (e) {}
  return mix(c, Date.now() % 0xffffffff, (performance.now() * 1000) >>> 0, Math.random() * 0xffffffff) & 0xfffff;
}

/* ---------- party code: seed(20b) | n-3(4b) | cat(4b) | showCat(1b) -> 6 chars ---------- */
function encode(g) {
  // settings bits are XOR-masked by the seed so codes don't all start alike
  const set = ((g.n - 3) | (g.cat << 4) | ((g.showCat ? 1 : 0) << 8)) ^ (mix(g.seed, 99) & 0x1ff);
  let v = g.seed | (set << 20);
  let s = "";
  for (let i = 0; i < 6; i++) { s = ALPH[v & 31] + s; v >>>= 5; }
  return s;
}
function decode(code) {
  code = (code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/I/g, "1");
  if (code.length !== 6) return null;
  let v = 0;
  for (const ch of code) { const k = ALPH.indexOf(ch); if (k < 0) return null; v = v * 32 + k; }
  const seed = v & 0xfffff, set = ((v >>> 20) & 0x1ff) ^ (mix(seed, 99) & 0x1ff);
  const g = { seed, n: (set & 15) + 3, cat: (set >>> 4) & 15, showCat: !!((set >>> 8) & 1) };
  if (g.n > 15 || g.cat >= CATS.length || v >>> 29) return null; // 1 in 3 random codes is rejected
  return g;
}

/* ---------- the deal for one round ---------- */
function deal(g, round) {
  let pool;
  if (g.cat === 0) pool = Object.keys(W).flatMap(c => W[c].map(w => ({ c, w })));
  else { const c = CATS[g.cat]; pool = W[c].map(w => ({ c, w })); }
  const order = shuffled(pool, mix(g.seed, g.cat, 101));
  const pick = order[round % order.length];
  return { ...pick, con: conFor(g, round), first: (mix(g.seed, 13) + round) % g.n };
}

// Balanced con artist: rounds come in blocks of n. Each block is a fresh
// random shuffle of the players, so within every n rounds each player is the
// con artist exactly once. The first round of a block never repeats the last
// con of the previous block. Same seed + round gives the same answer on every
// phone, so party mode stays in sync.
function conFor(g, round) {
  const n = g.n, block = Math.floor(round / n);
  const perm = b => shuffled([...Array(n).keys()], mix(g.seed, b, 7));
  const a = perm(block);
  if (block > 0 && a[0] === perm(block - 1)[n - 1]) [a[0], a[1]] = [a[1], a[0]];
  return a[round % n];
}

const esc = s => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("ka." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("ka." + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem("ka." + k); } catch (e) {} }
};

function cardHTML(d, g, isCon, custom) {
  if (isCon) {
    const hint = g.showCat && !custom ? "Category: " + esc(d.c) : "Fake it. Blend in.";
    return `<span class="lab">You are the</span><span class="word">Con artist</span><span class="lab">${hint}</span>`;
  }
  return `<span class="lab">${custom ? "Your word" : esc(d.c)}</span><span class="word">${esc(d.w)}</span>`;
}
const answerHTML = d => `<span class="lab">The word was</span><span class="word">${esc(d.w)}</span><span class="lab" style="font-size:20px;color:var(--red)">Con artist: Player ${d.con + 1}</span>`;

/* ---------- screens ---------- */
const SCREENS = ["home", "setup", "play", "done", "share", "join", "seat", "party"];
function show(id) { SCREENS.forEach(s => $(s).classList.toggle("hide", s !== id)); window.scrollTo(0, 0); }

/* ---------- setup ---------- */
let mode = "pass";
const prefs = store.get("prefs", {});
let n = prefs.n || 5;
$("cat").innerHTML = [...CATS, CUSTOM].map(c => `<option>${esc(c)}</option>`).join("");
if (prefs.cat && [...CATS, CUSTOM].includes(prefs.cat)) $("cat").value = prefs.cat;
if (prefs.showCat === false) $("showCat").checked = false;
const savePrefs = () => store.set("prefs", { n, cat: $("cat").value, showCat: $("showCat").checked });
const setN = v => { n = Math.max(3, Math.min(15, v)); $("n").textContent = n; savePrefs(); };
setN(n);
$("minus").onclick = () => setN(n - 1);
$("plus").onclick = () => setN(n + 1);
function syncCat() {
  const opt = [...$("cat").options].find(o => o.value === CUSTOM);
  opt.disabled = mode === "host";
  if (mode === "host" && $("cat").value === CUSTOM) $("cat").value = "Mixed";
  $("customWrap").classList.toggle("hide", $("cat").value !== CUSTOM);
  savePrefs();
}
$("cat").onchange = syncCat;
$("showCat").onchange = savePrefs;

function openSetup(m) {
  mode = m;
  $("setupTitle").textContent = m === "host" ? "Host a party" : "Pass one phone";
  $("start").textContent = m === "host" ? "Make party code" : "Deal the words";
  $("setupNote").textContent = m === "host"
    ? "Each person plays on their own phone. Nothing is sent over the internet: the code alone decides every round."
    : "One random player becomes the con artist; everyone else gets the same word. Pass the phone around.";
  syncCat();
  show("setup");
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (!b) return;
  const to = b.dataset.go;
  if (to === "setup") openSetup(b.dataset.mode);
  else if (to === "home") showHome();
  else if (to === "join") { $("joinErr").classList.add("hide"); show("join"); setTimeout(() => $("codeIn").focus(), 50); }
  else show(to);
});

/* ---------- pass and play ---------- */
let P = null;
function passDeal() {
  const catName = $("cat").value;
  let custom = null;
  if (catName === CUSTOM) { custom = $("custom").value.trim(); if (!custom) { $("custom").focus(); return; } }
  // One running game per player count, remembered across reloads, so the
  // con-artist deck keeps cycling fairly instead of restarting.
  let st = store.get("pass", null);
  if (!st || st.n !== n || typeof st.seed !== "number") st = { seed: freshSeed(), n, round: 0 };
  else st.round++;
  store.set("pass", st);
  P = { g: { seed: st.seed, n, cat: custom ? 0 : CATS.indexOf(catName), showCat: $("showCat").checked }, n, catName, round: st.round };
  const d = deal(P.g, st.round);
  if (custom) d.w = custom, d.c = "Custom";
  P.d = d; P.custom = !!custom; P.i = 0; P.open = false;
  $("answer").classList.add("hide"); $("showAns").classList.remove("hide");
  show("play"); passTurn();
}
function passTurn() {
  $("dots").innerHTML = Array.from({ length: P.n }, (_, k) => `<i class="${k < P.i ? "on" : ""}"></i>`).join("");
  $("whoLab").textContent = "Pass the phone to";
  $("who").textContent = `Player ${P.i + 1}`;
  const c = $("card"); c.className = "reveal";
  c.innerHTML = '<span class="covered">Make sure nobody else is looking</span>';
  $("act").textContent = "Tap to see your word"; P.open = false;
}
$("act").onclick = () => {
  if (!P.open) {
    const isCon = P.i === P.d.con, c = $("card");
    c.className = "reveal" + (isCon ? " con" : "");
    c.innerHTML = cardHTML(P.d, P.g, isCon, P.custom);
    $("whoLab").textContent = "Only for";
    $("act").textContent = P.i === P.n - 1 ? "Hide and finish" : "Hide and pass on";
    P.open = true; return;
  }
  P.i++;
  if (P.i < P.n) return passTurn();
  $("first").textContent = `Player ${P.d.first + 1}`;
  $("roundNote").textContent = `Round ${P.round + 1}. Every ${P.n} rounds, each player is the con artist exactly once.`;
  show("done");
};
$("showAns").onclick = () => { $("answer").innerHTML = answerHTML(P.d); $("answer").classList.remove("hide"); $("showAns").classList.add("hide"); };
$("again").onclick = () => {
  if ($("cat").value === CUSTOM) { $("custom").value = ""; openSetup("pass"); return; }
  passDeal();
};

/* ---------- party ---------- */
let Y = store.get("party", null); // { code, seat, round }
const partyUrl = code => location.origin + location.pathname + "#" + code;

$("start").onclick = () => {
  if (mode === "pass") return passDeal();
  const g = { seed: freshSeed(), n, cat: CATS.indexOf($("cat").value), showCat: $("showCat").checked };
  Y = { code: encode(g), seat: null, round: 0 }; store.set("party", Y);
  openShare();
};

function openShare() {
  const g = decode(Y.code);
  $("codeBig").textContent = Y.code;
  $("partyInfo").textContent = `${g.n} players · ${CATS[g.cat]}${g.showCat ? "" : " · con artist gets no category"}`;
  $("qr").innerHTML = "";
  if (window.qrcode) {
    try { const q = qrcode(0, "M"); q.addData(partyUrl(Y.code)); q.make(); $("qr").innerHTML = q.createSvgTag({ margin: 0, scalable: true }); } catch (e) {}
  }
  $("shareLink").classList.toggle("hide", !navigator.share);
  $("toSeat").textContent = Y.seat == null ? "Pick my seat" : "Back to game";
  show("share");
}
$("shareLink").onclick = () => navigator.share({ title: "Kaun Artist", text: "Join my Kaun Artist party: " + Y.code, url: partyUrl(Y.code) }).catch(() => {});
$("copyLink").onclick = async () => {
  try { await navigator.clipboard.writeText(partyUrl(Y.code)); $("copyLink").textContent = "Copied"; }
  catch (e) { $("copyLink").textContent = "Copy failed"; }
  setTimeout(() => $("copyLink").textContent = "Copy link", 1500);
};
$("toSeat").onclick = () => Y.seat == null ? openSeat() : openParty();

function joinCode(code) {
  const g = decode(code);
  if (!g) { $("joinErr").classList.remove("hide"); return false; }
  const clean = encode(g);
  if (!Y || Y.code !== clean) Y = { code: clean, seat: null, round: 0 };
  store.set("party", Y);
  Y.seat == null ? openSeat() : openParty();
  return true;
}
$("joinGo").onclick = () => joinCode($("codeIn").value);
$("codeIn").addEventListener("keydown", e => { if (e.key === "Enter") joinCode($("codeIn").value); });
$("codeIn").addEventListener("input", () => $("joinErr").classList.add("hide"));

function openSeat() {
  const g = decode(Y.code);
  $("seats").innerHTML = Array.from({ length: g.n }, (_, k) => `<button data-seat="${k}">${k + 1}</button>`).join("");
  show("seat");
}
$("seats").onclick = e => {
  const b = e.target.closest("[data-seat]"); if (!b) return;
  Y.seat = +b.dataset.seat; store.set("party", Y); openParty();
};

let peek = false;
function openParty() {
  const g = decode(Y.code), d = deal(g, Y.round);
  peek = false;
  $("pMe").textContent = `Player ${Y.seat + 1}`;
  $("pRound").textContent = Y.round + 1;
  const c = $("pCard"); c.className = "reveal tap";
  c.innerHTML = '<span class="covered">Tap to peek at your word</span>';
  $("pFirst").innerHTML = `<b>Player ${d.first + 1}</b> draws first.`;
  $("pAnswer").classList.add("hide");
  $("pReveal").textContent = "Reveal answer"; $("pReveal").dataset.armed = "";
  $("pPrev").disabled = Y.round === 0;
  show("party");
}
$("pCard").onclick = () => {
  const g = decode(Y.code), d = deal(g, Y.round), c = $("pCard");
  peek = !peek;
  if (peek) { const isCon = Y.seat === d.con; c.className = "reveal tap" + (isCon ? " con" : ""); c.innerHTML = cardHTML(d, g, isCon, false) + '<span class="lab">Tap to hide</span>'; }
  else { c.className = "reveal tap"; c.innerHTML = '<span class="covered">Tap to peek at your word</span>'; }
};
$("pNext").onclick = () => { Y.round++; store.set("party", Y); openParty(); };
$("pPrev").onclick = () => { if (Y.round > 0) { Y.round--; store.set("party", Y); openParty(); } };
$("pReveal").onclick = () => {
  const b = $("pReveal");
  if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Tap again to reveal"; return; }
  const d = deal(decode(Y.code), Y.round);
  $("pAnswer").innerHTML = answerHTML(d); $("pAnswer").classList.remove("hide");
  b.textContent = "Revealed";
};
$("pCode").onclick = openShare;
$("pLeave").onclick = () => { Y = null; store.del("party"); showHome(); };
function showHome() {
  const ok = Y && Y.seat != null && decode(Y.code);
  $("resume").classList.toggle("hide", !ok);
  if (ok) $("resume").textContent = `Continue party ${Y.code} · round ${Y.round + 1}`;
  show("home");
}
$("resume").onclick = openParty;

/* ---------- start ---------- */
const hashCode = location.hash.slice(1);
if (hashCode && decode(hashCode)) { history.replaceState(null, "", location.pathname); $("codeIn").value = hashCode.toUpperCase(); joinCode(hashCode); }
else { showHome(); }

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- install as app ---------- */
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let deferred = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; if (!standalone) { $("install").classList.remove("hide"); $("installBtn").classList.remove("hide"); $("installTip").textContent = "Works offline once installed."; } });
window.addEventListener("appinstalled", () => $("install").classList.add("hide"));
$("installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $("install").classList.add("hide"); };
if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
  $("install").classList.remove("hide"); $("installBtn").classList.add("hide");
  $("installTip").textContent = "To install: tap the Share button in Safari, then Add to Home Screen.";
}

window.KA = { encode, decode, deal, CATS }; // handy for debugging in the console
})();
