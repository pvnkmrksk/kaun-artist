// Kaun Artist
// Pass-and-play runs entirely on one phone (works offline).
// Party mode connects phones with PeerJS; the host's phone is the referee.
(() => {
const $ = id => document.getElementById(id);
const W = window.WORDS;
const THEMES = Object.keys(W);
const CATS = ["Mixed", ...THEMES];
const CUSTOM = "Custom word";
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const SEATS = 12;
const COLORS = ["#e63946", "#2340ff", "#1fb36b", "#ff8c00", "#9b30ff", "#00a5b5", "#d6336c", "#6b4f2a", "#16130f", "#7cb518", "#f72585", "#3a86ff"];
const LAPS = 2;
const { faceSVG, randomFace } = window.Faces;

/* ---------- helpers ---------- */
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("ka." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("ka." + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem("ka." + k); } catch (e) {} }
};
let toastT;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.remove("hide"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add("hide"), 2600); }
const SCREENS = ["home", "setup", "play", "pdraw", "presult", "profile", "hostset", "join", "lobby", "game"];
const TIGHT = ["play", "pdraw", "game"];
function show(id) {
  SCREENS.forEach(s => $(s).classList.toggle("hide", s !== id));
  document.body.classList.toggle("tight", TIGHT.includes(id));
  $(id).scrollTop = 0;
}
function netChip(text, bad) { if (bad && navigator.onLine === false) text = "No internet"; const c = $("netChip"); c.classList.toggle("hide", !text); c.classList.toggle("bad", !!bad); c.textContent = text || ""; }
const plural = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;

/* ---------- randomness ---------- */
function mix(...xs) {
  let h = 0x811c9dc5;
  for (const x of xs) { h = Math.imul(h ^ (x >>> 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffled(list, seed) {
  const a = list.slice(), r = rng(seed);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function freshSeed() {
  let c = 0;
  try { const a = new Uint32Array(2); crypto.getRandomValues(a); c = a[0] ^ a[1]; } catch (e) {}
  return mix(c, Date.now() % 0xffffffff, (performance.now() * 1000) >>> 0, Math.random() * 0xffffffff);
}
const rand = k => freshSeed() % k;

// Balanced con artist for pass-and-play: rounds come in blocks of n; each
// block is a fresh shuffle of the players, so each is con once per block
// and never twice in a row.
function conFor(seed, n, round) {
  const block = Math.floor(round / n);
  const perm = b => shuffled([...Array(n).keys()], mix(seed, b, 7));
  const a = perm(block);
  if (block > 0 && a[0] === perm(block - 1)[n - 1]) [a[0], a[1]] = [a[1], a[0]];
  return a[round % n];
}

// Word picking without repeats until a theme's list runs out.
function pickWord(catIdx, usedKey) {
  const used = new Set(store.get(usedKey, []));
  const theme = catIdx > 0 ? THEMES[catIdx - 1] : null;
  const pool = theme ? W[theme].map(w => ({ c: theme, w })) : THEMES.flatMap(t => W[t].map(w => ({ c: t, w })));
  let left = pool.filter(x => !used.has(x.w));
  if (!left.length) { pool.forEach(x => used.delete(x.w)); left = pool; }
  const pick = left[rand(left.length)];
  used.add(pick.w); store.set(usedKey, [...used].slice(-400));
  return pick;
}

// Scoring. Everyone who votes for the real con artist gets 1 point.
// The con artist gets 1 point for every player who voted for someone else.
// Wrongly accused players and wrong guessers get nothing.
function scoreRound(players, con, votes) {
  const delta = {}, why = {};
  players.forEach(id => { delta[id] = 0; });
  let fooled = 0, caught = 0;
  players.forEach(v => {
    if (v === con || votes[v] == null) return;
    if (votes[v] === con) { delta[v] += 1; why[v] = "spotted the con artist"; caught++; }
    else { fooled++; why[v] = "wrong guess"; }
  });
  delta[con] = fooled;
  why[con] = fooled ? `con artist, fooled ${plural(fooled, "player")}` : "con artist, fooled nobody";
  players.forEach(id => { if (!why[id]) why[id] = "didn't vote"; });
  return { delta, why, caught, fooled };
}

/* ================= PASS AND PLAY ================= */
const prefs = store.get("prefs", {});
let n = prefs.n || 5;
const catOpts = withCustom => [...CATS, ...(withCustom ? [CUSTOM] : [])].map(c => `<option>${esc(c)}</option>`).join("");
$("cat").innerHTML = catOpts(true);
$("hcat").innerHTML = catOpts(false);
if (prefs.cat && [...CATS, CUSTOM].includes(prefs.cat)) $("cat").value = prefs.cat;
if (prefs.hcat && CATS.includes(prefs.hcat)) $("hcat").value = prefs.hcat;
["showCat", "drawApp", "hShowCat", "hDrawApp"].forEach(id => { if (prefs[id] === false) $(id).checked = false; });
const savePrefs = () => store.set("prefs", { n, cat: $("cat").value, showCat: $("showCat").checked, drawApp: $("drawApp").checked, hcat: $("hcat").value, hShowCat: $("hShowCat").checked, hDrawApp: $("hDrawApp").checked });
const passState = () => store.get("pass", null);
function syncResetBtn() { const st = passState(); $("resetScores").classList.toggle("hide", !(st && st.n === n && st.scores && st.scores.some(x => x))); }
const setN = v => { n = Math.max(3, Math.min(12, v)); $("n").textContent = n; savePrefs(); syncResetBtn(); };
setN(n);
$("minus").onclick = () => setN(n - 1);
$("plus").onclick = () => setN(n + 1);
const syncCat = () => { $("customWrap").classList.toggle("hide", $("cat").value !== CUSTOM); savePrefs(); };
$("cat").onchange = syncCat; syncCat();
["showCat", "drawApp", "hcat", "hShowCat", "hDrawApp"].forEach(id => $(id).onchange = savePrefs);
$("resetScores").onclick = () => { const st = passState(); if (st) { st.scores = Array(st.n).fill(0); store.set("pass", st); } syncResetBtn(); toast("Scores reset"); };

let P = null;
const pBoard = window.Board($("pBoard"), { fill: true, onStroke: s => passStroke(s) });
const pName = i => `Player ${i + 1}`;
const dot = i => `<i style="background:${COLORS[i % COLORS.length]}"></i>`;

function cardHTML(card, showCat) {
  if (card.con) {
    const hint = showCat && card.c !== "Custom" ? "Theme: " + esc(card.c) : "Fake it. Blend in.";
    return `<span class="lab">You are the</span><span class="word">Con artist</span><span class="lab">${hint}</span>`;
  }
  return `<span class="lab">${card.c === "Custom" ? "Your word" : esc(card.c)}</span><span class="word">${esc(card.w)}</span>`;
}
function passDeal() {
  const catName = $("cat").value;
  let custom = null;
  if (catName === CUSTOM) { custom = $("custom").value.trim(); if (!custom) { $("custom").focus(); return; } }
  let st = passState();
  if (!st || st.n !== n || typeof st.seed !== "number") st = { seed: freshSeed(), n, round: 0, scores: Array(n).fill(0) };
  else { st.round++; if (!st.scores) st.scores = Array(n).fill(0); }
  store.set("pass", st);
  const word = custom ? { c: "Custom", w: custom } : pickWord(CATS.indexOf(catName), "usedPass");
  P = { n, round: st.round, word, con: conFor(st.seed, n, st.round), first: (mix(st.seed, 13) + st.round) % n,
        showCat: $("showCat").checked, draw: $("drawApp").checked, stage: "reveal", i: 0, open: false,
        turn: 0, strokes: [], undoable: false, votes: {} };
  show("play"); passTurn();
}
function passTurn() {
  $("dots").innerHTML = Array.from({ length: P.n }, (_, k) => `<i class="${k < P.i ? "on" : ""}"></i>`).join("");
  $("whoLab").textContent = "Pass the phone to";
  $("who").textContent = pName(P.i);
  const c = $("card"); c.className = "reveal grow";
  c.innerHTML = `<span class="covered">${P.stage === "vote" ? "Vote in secret" : "Make sure nobody else is looking"}</span>`;
  $("act").textContent = P.stage === "vote" ? `I'm ${pName(P.i)}, let me vote` : "Tap to see your word";
  $("act").disabled = false;
  P.open = false;
}
$("act").onclick = () => {
  const c = $("card");
  if (!P.open) {
    $("whoLab").textContent = "Only for";
    if (P.stage === "reveal") {
      const isCon = P.i === P.con;
      c.className = "reveal grow" + (isCon ? " con" : "");
      c.innerHTML = cardHTML({ con: isCon, ...P.word }, P.showCat);
      $("act").textContent = P.i === P.n - 1 ? "Hide and start drawing" : "Hide and pass on";
    } else {
      c.className = "reveal grow";
      c.innerHTML = `<div class="votegrid" style="width:100%;max-height:none"><div class="vote-help">Who's the con artist?</div>${
        Array.from({ length: P.n }, (_, k) => k === P.i ? "" : `<button data-v="${k}" aria-pressed="false"><span class="chip">${dot(k)}</span><span class="nm">${pName(k)}</span></button>`).join("")}</div>`;
      $("act").textContent = P.i === P.n - 1 ? "Hide and see results" : "Hide and pass on";
      $("act").disabled = true;
    }
    P.open = true; return;
  }
  P.i++;
  if (P.i < P.n) return passTurn();
  if (P.stage === "reveal") { show("pdraw"); pBoard.fit(); passDrawUI(); }
  else passResults();
};
$("card").addEventListener("click", e => {
  const b = e.target.closest("[data-v]"); if (!b || !P || P.stage !== "vote") return;
  P.votes[P.i] = +b.dataset.v;
  $("card").querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", x === b));
  $("act").disabled = false;
});
const passDrawer = () => (P.first + P.turn) % P.n;
function passDrawUI() {
  const total = P.n * LAPS, done = P.turn >= total;
  pBoard.set(P.strokes);
  $("pBoard").parentElement.classList.toggle("hide", !P.draw);
  const chips = Array.from({ length: P.n }, (_, k) => { const s = (P.first + k) % P.n; return `<span class="chip${P.draw && !done && s === passDrawer() ? " now" : ""}">${dot(s)}${pName(s)}</span>`; }).join("");
  let msg;
  if (!P.draw) msg = `${pName(P.first)} starts. Draw on paper, one line each, ${LAPS} times round. Then vote.`;
  else if (done) msg = "Everyone has drawn twice. Time to vote.";
  else msg = `${pName(passDrawer())}: draw one line, then pass the phone. (${P.turn + 1}/${total})`;
  $("pTurn").innerHTML = `<div class="msgline">${esc(msg)}</div><div class="chiprow">${chips}</div>`;
  if (P.draw) pBoard.enable(!done, COLORS[passDrawer() % COLORS.length]);
  $("pUndo").classList.toggle("hide", !(P.draw && P.undoable));
  $("pVote").textContent = !P.draw || done ? "Vote" : "Skip to voting";
}
function passStroke(s) { P.strokes.push(s); P.turn++; P.undoable = true; passDrawUI(); }
$("pUndo").onclick = () => { if (!P.undoable) return; P.strokes.pop(); P.turn--; P.undoable = false; passDrawUI(); };
$("pVote").onclick = () => { pBoard.enable(false); P.stage = "vote"; P.i = 0; show("play"); passTurn(); };
function scoreRows(people, con, r, totals) {
  return people.slice().sort((a, b) => (totals[b.id] || 0) - (totals[a.id] || 0)).map(p =>
    `<div class="srow${p.id === con ? " con" : ""}">${p.face ? faceSVG(p.face) : `<span class="chip" style="padding:3px"><i style="background:${p.color};margin:0"></i></span>`}
     <span class="nm">${esc(p.name)}<span class="why">${esc(r.why[p.id])}${p.vote && p.id !== con ? ` · voted ${esc(p.vote)}` : ""}</span></span>
     <span class="plus">${r.delta[p.id] ? "+" + r.delta[p.id] : ""}</span><span class="pts">${totals[p.id] || 0}</span></div>`).join("");
}
function passResults() {
  const ids = [...Array(P.n).keys()];
  const r = scoreRound(ids, P.con, P.votes);
  const st = passState(); if (st && st.n === P.n) { ids.forEach(i => st.scores[i] = (st.scores[i] || 0) + r.delta[i]); store.set("pass", st); }
  const totals = st ? st.scores : ids.map(i => r.delta[i]);
  $("answer").innerHTML = `<span class="lab">The word was</span><span class="word">${esc(P.word.w)}</span>
    <span class="lab">${pName(P.con)} was the con artist. ${r.caught ? `${plural(r.caught, "player")} spotted them.` : "Nobody spotted them!"}</span>`;
  $("pScores").innerHTML = scoreRows(ids.map(i => ({ id: i, name: pName(i), face: null, color: COLORS[i % COLORS.length], vote: P.votes[i] != null ? pName(P.votes[i]) : null })), P.con, r, totals);
  show("presult");
}
$("again").onclick = () => { if ($("cat").value === CUSTOM) { $("custom").value = ""; show("setup"); return; } passDeal(); };
$("pSettings").onclick = () => { syncResetBtn(); show("setup"); };
$("start").onclick = passDeal;

/* ================= PROFILE ================= */
let me = store.get("me", null) || { name: "", face: randomFace() };
let cid = store.get("cid", null);
if (!cid) { cid = Array.from({ length: 12 }, () => ALPH[rand(32)]).join(""); store.set("cid", cid); }
let faceChoices = [], afterProfile = null;
const faceBoard = window.Board($("faceBoard"));
function renderFaces() {
  $("profFace").innerHTML = faceSVG(me.face);
  $("faceGrid").innerHTML = faceChoices.map((f, i) => `<button data-f="${i}" aria-label="Face ${i + 1}" aria-pressed="${me.face.g === f.g && !me.face.d}">${faceSVG(f)}</button>`).join("");
}
function newFaceChoices() { faceChoices = Array.from({ length: 12 }, randomFace); if (me.face.g != null && !me.face.d) faceChoices[0] = me.face; renderFaces(); }
$("faceGrid").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; me.face = faceChoices[+b.dataset.f]; renderFaces(); };
$("moreFaces").onclick = newFaceChoices;
$("drawFace").onclick = () => { $("faceDraw").classList.toggle("hide"); faceBoard.set([]); faceBoard.enable(true, "#16130f"); faceBoard.fit(); };
$("faceUndo").onclick = () => faceBoard.undo();
$("faceUse").onclick = () => { if (!faceBoard.strokes().length) return toast("Draw something first"); me.face = { d: faceBoard.toPNG(96) }; $("faceDraw").classList.add("hide"); renderFaces(); };
function openProfile(title, next) {
  afterProfile = next;
  $("profTitle").textContent = title;
  $("profName").value = me.name || "";
  $("faceDraw").classList.add("hide");
  newFaceChoices(); show("profile");
}
$("profGo").onclick = () => {
  const nm = $("profName").value.trim().slice(0, 14);
  if (!nm) { $("profName").focus(); return toast("Add a name or initials"); }
  me.name = nm; store.set("me", me);
  if (afterProfile) afterProfile();
};
$("profName").addEventListener("keydown", e => { if (e.key === "Enter") $("profGo").click(); });

/* ================= PARTY: shared view ================= */
// V is the public game state every phone renders. The host builds it from
// its private state H; guests receive it over the network.
let V = null, H = null, myCard = null, myVote = null, peek = false, role = null, link = null;
const gBoard = window.Board($("gBoard"), {
  fill: true,
  onStroke: s => { gBoard.enable(false); partySend({ t: "stroke", s }); },
  onLive: s => partySend({ t: "live", s })
});
const partyUrl = code => location.origin + location.pathname + "#" + code;
const playerById = id => V && V.players.find(p => p.id === id);
const nameOf = id => { const p = playerById(id); return p ? p.name : "?"; };
const seatColor = p => COLORS[(p && p.seat != null ? p.seat : 0) % COLORS.length];

function render() {
  if (!V) return;
  const mine = playerById(cid);
  const inGame = V.phase !== "lobby" && (role === "host" || (mine && mine.seat != null));
  if (inGame) renderGame(); else renderLobby();
}
function renderLobby() {
  if ($("lobby").classList.contains("hide")) show("lobby");
  $("codeBig").textContent = V.code;
  const seated = V.players.filter(p => p.seat != null);
  const mine = playerById(cid), host = playerById(V.host);
  const bySeat = {}; seated.forEach(p => bySeat[p.seat] = p);
  const count = Math.min(SEATS, Math.max(6, seated.length ? Math.max(...seated.map(p => p.seat)) + 3 : 6));
  const pts = p => V.round > 0 ? ` · ${plural(V.scores[p.id] || 0, "pt")}` : "";
  $("seats").innerHTML = Array.from({ length: count }, (_, s) => {
    const p = bySeat[s];
    if (!p) return `<button class="free" data-seat="${s}"><b>${s + 1}</b>Sit here</button>`;
    const isMe = p.id === cid;
    const label = !p.on ? "offline" : isMe ? "You · tap to stand" : role === "host" ? "Tap to remove" : `Seat ${s + 1}`;
    return `<button class="taken${isMe ? " mine" : ""}${p.on ? "" : " off"}" data-seat="${s}" ${!isMe && role !== "host" ? "disabled" : ""}>
      ${faceSVG(p.face)}<span class="nm">${esc(p.name)}</span><span class="num">${esc(label)}${pts(p)}</span></button>`;
  }).join("");
  const standing = V.players.filter(p => p.seat == null && p.on);
  $("standing").innerHTML = standing.length ? `<span class="who" style="flex-basis:100%">In the room, not seated yet</span>` + standing.map(p => `<span class="chip">${faceSVG(p.face)}${esc(p.name)}</span>`).join("") : "";
  const st = $("lobbyStatus"); st.classList.remove("ok");
  if (role === "host") {
    if (seated.length < 3) st.textContent = `Waiting for players to join… ${seated.length} seated, need at least 3.`;
    else { st.textContent = `${seated.length} players seated. Start when everyone's in.`; st.classList.add("ok"); }
  } else if (V.phase !== "lobby") st.textContent = "A round is in progress. Take a free seat to join from the next round.";
  else st.textContent = !mine || mine.seat == null ? "Pick a seat to play." : `Waiting for ${host ? host.name : "the host"} to start the game…`;
  $("startGame").classList.toggle("hide", role !== "host");
  $("startGame").disabled = seated.length < 3;
  $("startGame").textContent = V.round > 0 ? "Start next round" : "Start the game";
}
function renderGame() {
  if ($("game").classList.contains("hide")) { show("game"); gBoard.fit(); }
  $("game").className = "scr fixed ph-" + V.phase;
  const mine = playerById(cid), host = playerById(V.host), isHost = role === "host";
  const inRound = V.order.includes(cid);
  $("gMe").innerHTML = mine ? `${faceSVG(mine.face)}<span>${esc(mine.name)} <small>${plural(V.scores[cid] || 0, "pt")}</small></span>` : "";
  $("gRound").textContent = V.round;
  // word card
  const c = $("gCard"); c.className = "wordcard";
  if (V.phase === "answer" && V.answer) {
    const con = playerById(V.answer.con);
    c.innerHTML = `<span>It was</span><b>${esc(V.answer.w)}</b><span>· con artist</span>${con ? faceSVG(con.face) : ""}<b>${esc(con ? con.name : "?")}</b>`;
  } else if (!inRound) c.innerHTML = "You'll get a word next round";
  else if (!myCard || myCard.round !== V.round) c.innerHTML = "Getting your word…";
  else if (peek) {
    if (myCard.con) { c.classList.add("con"); c.innerHTML = `<b>You're the con artist</b><span>${V.showCat ? "Theme: " + esc(myCard.c) : "Blend in"}</span>`; }
    else c.innerHTML = `<span>${esc(myCard.c)}</span><b>${esc(myCard.w)}</b>`;
  } else c.innerHTML = "Tap to peek at your word";
  // turn line
  const nO = V.order.length, total = nO * LAPS;
  const drawing = V.phase === "play" && V.drawApp && V.turn < total;
  const drawer = drawing ? V.order[V.turn % nO] : null;
  let msg = "";
  if (V.phase === "play") {
    if (!V.drawApp) msg = `${nameOf(V.order[0])} starts. Draw on paper, one line each, ${LAPS} times round.`;
    else if (drawer === cid) msg = `Your turn: draw one line. (${V.turn + 1}/${total})`;
    else msg = `${nameOf(drawer)} is drawing… (${V.turn + 1}/${total})`;
  } else if (V.phase === "vote") msg = inRound ? "Vote in secret: who's the con artist?" : "Players are voting…";
  else msg = V.answer && V.answer.caught ? `${plural(V.answer.caught, "player")} spotted the con artist.` : "Nobody spotted the con artist!";
  const chips = V.phase === "answer" ? "" : V.order.map(id => { const p = playerById(id) || {}; const voted = V.phase === "vote" && V.voted.includes(id);
    return `<span class="chip${id === drawer ? " now" : ""}${p.on === false ? " off" : ""}"><i style="background:${seatColor(p)}"></i>${esc(p.name || "?")}${voted ? " ✓" : ""}</span>`; }).join("");
  $("gTurn").innerHTML = `<div class="msgline">${esc(msg)}</div>${chips ? `<div class="chiprow">${chips}</div>` : ""}`;
  // board
  $("gBoardBox").classList.toggle("hide", !V.drawApp);
  if (V.drawApp) gBoard.enable(drawer === cid, seatColor(mine));
  // vote grid or scores
  const g = $("gVote");
  if (V.phase === "vote" && inRound) {
    g.className = "votegrid";
    g.innerHTML = V.order.filter(id => id !== cid).map(id => { const p = playerById(id) || {};
      return `<button data-vote="${esc(id)}" aria-pressed="${myVote === id}">${faceSVG(p.face)}<span class="nm">${esc(p.name)}</span></button>`; }).join("");
  } else if (V.phase === "answer" && V.answer) {
    g.className = "scores votegrid";
    const people = V.order.map(id => { const p = playerById(id) || {}; return { id, name: p.name, face: p.face, vote: V.answer.votes[id] != null ? nameOf(V.answer.votes[id]) : null }; });
    g.innerHTML = scoreRows(people, V.answer.con, V.answer, V.scores);
  } else { g.className = "votegrid hide"; g.innerHTML = ""; }
  // actions
  $("gUndo").classList.toggle("hide", !(V.phase === "play" && V.drawApp && V.undoBy === cid));
  const hm = $("hMain");
  hm.classList.toggle("hide", !isHost);
  if (isHost) {
    const nv = V.voted.length;
    hm.textContent = V.phase === "play" ? (V.drawApp && V.turn < total ? "Skip to voting" : "Start voting")
      : V.phase === "vote" ? `Reveal answer (${nv}/${nO} voted)` : "Next round";
  }
  const w = $("gWait");
  w.classList.toggle("hide", isHost || V.phase === "play");
  w.textContent = V.phase === "vote" ? (myVote ? "Vote in. You can still change it. " : "") + `${host ? host.name : "The host"} reveals the answer.` : `${host ? host.name : "The host"} starts the next round.`;
}
$("gCard").onclick = () => { if (myCard && V && myCard.round === V.round && V.phase !== "answer") { peek = !peek; renderGame(); } };
$("gVote").onclick = e => {
  const b = e.target.closest("[data-vote]"); if (!b || !V || V.phase !== "vote") return;
  myVote = b.dataset.vote; partySend({ t: "vote", target: myVote }); renderGame();
};
$("gUndo").onclick = () => partySend({ t: "undo" });
$("hMain").onclick = () => {
  if (!H) return;
  if (H.phase === "play") { H.phase = "vote"; H.votes = {}; H.undoBy = null; hostPush(); }
  else if (H.phase === "vote") hostReveal();
  else startRound();
};
// menu
$("gMenuBtn").onclick = () => {
  const m = $("gMenu"), open = m.classList.toggle("hide") === false;
  $("gMenuBtn").setAttribute("aria-expanded", open);
  if (!open) return;
  m.innerHTML = `<div class="codeRow"><div><div class="who">Party code</div><div class="code">${esc(V.code)}</div></div><div class="qr">${$("qr").innerHTML}</div></div>
    <div class="row">${role === "host" ? '<button class="small" data-m="lobby">Back to lobby</button>' : ""}<button class="small" data-m="me">Change name or face</button><button class="small" data-m="leave">Leave party</button></div>`;
};
$("gMenu").onclick = e => {
  const b = e.target.closest("[data-m]"); if (!b) return;
  $("gMenu").classList.add("hide"); $("gMenuBtn").setAttribute("aria-expanded", false);
  if (b.dataset.m === "lobby" && H) { H.phase = "lobby"; hostPush(); }
  else if (b.dataset.m === "me") $("editMe").click();
  else if (b.dataset.m === "leave") tryLeave();
};

function partySend(msg) {
  if (role === "host") hostHandle(cid, msg);
  else if (link) link.send(msg);
}
$("seats").onclick = e => {
  const b = e.target.closest("[data-seat]"); if (!b || b.disabled) return;
  const s = +b.dataset.seat, p = V.players.find(x => x.seat === s);
  if (p && p.id === cid) return partySend({ t: "seat", seat: null });
  if (p && role === "host") { if (b.dataset.armed) hostHandle(cid, { t: "kick", id: p.id }); else { b.dataset.armed = 1; b.querySelector(".num").textContent = "Tap again to remove"; } return; }
  if (!p) partySend({ t: "seat", seat: s });
};
function drawQR(code) {
  $("qr").innerHTML = "";
  try { const q = qrcode(0, "M"); q.addData(partyUrl(code)); q.make(); $("qr").innerHTML = q.createSvgTag({ margin: 0, scalable: true }); } catch (e) {}
  $("shareLink").classList.toggle("hide", !navigator.share);
}
$("shareLink").onclick = () => navigator.share({ title: "Kaun Artist", text: "Join my Kaun Artist party: " + V.code, url: partyUrl(V.code) }).catch(() => {});
$("copyLink").onclick = async () => { try { await navigator.clipboard.writeText(partyUrl(V.code)); toast("Link copied"); } catch (e) { toast("Couldn't copy. Code: " + V.code); } };
$("editMe").onclick = () => openProfile("Change your name or face", () => { partySend({ t: "profile", name: me.name, face: me.face }); show(V && V.phase !== "lobby" ? "game" : "lobby"); render(); });
function leaveParty() {
  if (role === "host") { if (link) link.broadcast({ t: "end" }); store.del("hostState"); }
  const l = link; if (l) setTimeout(() => l.close(), 200);
  link = null; role = null; V = null; H = null; myCard = null; myVote = null;
  store.del("party"); netChip(""); showHome();
}
let leaveArmed = 0;
function tryLeave() {
  if (role === "host" && Date.now() - leaveArmed > 3000) { leaveArmed = Date.now(); return toast("Tap Leave again to end the party for everyone"); }
  leaveParty();
}
$("leave1").onclick = tryLeave;

/* ================= PARTY: host ================= */
const hostSave = () => store.set("hostState", H);
function newCode() { return Array.from({ length: 5 }, () => ALPH[rand(32)]).join(""); }
function publicView() {
  return {
    code: H.code, host: H.host, phase: H.phase, round: H.round, showCat: H.showCat, drawApp: H.drawApp,
    order: H.order, turn: H.turn, undoBy: H.undoBy, scores: H.scores,
    voted: H.phase === "vote" ? Object.keys(H.votes) : [],
    players: Object.entries(H.players).map(([id, p]) => ({ id, name: p.name, face: p.face, seat: p.seat, on: id === H.host ? true : !!p.peer })),
    answer: H.phase === "answer" ? H.result : null
  };
}
function hostPush() {
  if (!H) return;
  hostSave();
  V = publicView();
  if (link) link.broadcast({ t: "state", v: V });
  render();
}
function cardFor(id) { return H.order.includes(id) && H.word ? { round: H.round, con: id === H.con, c: H.word.c, w: id === H.con ? null : H.word.w } : null; }
function sendCard(id) {
  const c = cardFor(id); if (!c) return;
  if (id === H.host) { myCard = c; return; }
  const p = H.players[id]; if (p && p.peer && link) link.send(p.peer, { t: "card", card: c });
}
function startRound() {
  const seated = Object.entries(H.players).filter(([, p]) => p.seat != null).sort((a, b) => a[1].seat - b[1].seat).map(([id]) => id);
  if (seated.length < 3) { H.phase = "lobby"; hostPush(); return toast("Need at least 3 seated players"); }
  // balanced con artist: fewest turns so far, never the same person twice running
  const counts = seated.map(id => H.conCount[id] || 0), least = Math.min(...counts);
  let cands = seated.filter((id, i) => counts[i] === least);
  if (cands.length > 1) cands = cands.filter(id => id !== H.lastCon);
  H.con = cands[rand(cands.length)];
  H.conCount[H.con] = (H.conCount[H.con] || 0) + 1; H.lastCon = H.con;
  H.word = pickWord(H.cat, "usedParty");
  const k = H.round % seated.length;
  H.order = seated.slice(k).concat(seated.slice(0, k)); // first drawer rotates
  H.round++; H.turn = 0; H.strokes = []; H.phase = "play"; H.votes = {}; H.result = null; H.undoBy = null;
  peek = false; myCard = null; myVote = null;
  H.order.forEach(sendCard);
  if (link) link.broadcast({ t: "strokes", list: [] });
  gBoard.set([]);
  hostPush();
}
function hostReveal() {
  const r = scoreRound(H.order, H.con, H.votes);
  H.order.forEach(id => H.scores[id] = (H.scores[id] || 0) + r.delta[id]);
  H.result = { w: H.word.w, c: H.word.c, con: H.con, votes: H.votes, delta: r.delta, why: r.why, caught: r.caught };
  H.phase = "answer"; hostPush();
}
function hostHandle(id, msg) {
  if (!H || !msg || typeof msg !== "object") return;
  const p = H.players[id]; if (!p) return;
  if (msg.t === "profile") {
    p.name = String(msg.name || "").slice(0, 14) || p.name; if (msg.face) p.face = msg.face; hostPush();
  } else if (msg.t === "seat") {
    const s = msg.seat;
    if (H.phase !== "lobby" && H.order.includes(id)) return; // can't move mid-round
    if (s == null) p.seat = null;
    else {
      if (!Number.isInteger(s) || s < 0 || s >= SEATS) return;
      if (Object.values(H.players).some(q => q.seat === s)) return; // taken
      p.seat = s;
      const others = Object.keys(H.players).filter(x => x !== id && H.players[x].seat != null).map(x => H.conCount[x] || 0);
      if (!(id in H.conCount)) H.conCount[id] = others.length ? Math.min(...others) : 0;
    }
    hostPush();
  } else if (msg.t === "kick" && id === H.host) {
    const q = H.players[msg.id]; if (!q || msg.id === H.host) return;
    q.seat = null; if (!q.peer) delete H.players[msg.id];
    H.order = H.order.filter(x => x !== msg.id);
    hostPush();
  } else if (msg.t === "vote") {
    if (H.phase !== "vote" || !H.order.includes(id) || !H.order.includes(msg.target) || msg.target === id) return;
    H.votes[id] = msg.target; hostPush();
  } else if (msg.t === "undo") {
    // only your own latest line, and only once
    if (H.phase !== "play" || H.undoBy !== id || !H.strokes.length) return;
    H.strokes.pop(); H.turn = Math.max(0, H.turn - 1); H.undoBy = null;
    gBoard.set(H.strokes); if (link) link.broadcast({ t: "strokes", list: H.strokes });
    hostPush();
  } else if (msg.t === "stroke" || msg.t === "live") {
    if (H.phase !== "play" || !H.drawApp) return;
    const total = H.order.length * LAPS;
    if (H.turn >= total || H.order[H.turn % H.order.length] !== id) {
      if (msg.t === "stroke") { if (id === H.host) gBoard.set(H.strokes); else if (p.peer && link) link.send(p.peer, { t: "strokes", list: H.strokes }); }
      return;
    }
    const pts = Array.isArray(msg.s && msg.s.p) ? msg.s.p.slice(0, 2000).filter(q => Array.isArray(q) && q.length === 2 && q.every(v => typeof v === "number" && v >= 0 && v <= 1)) : [];
    if (!pts.length) return;
    const s = { c: COLORS[p.seat % COLORS.length], p: pts };
    if (msg.t === "live") { if (link) link.broadcast({ t: "live", s, by: id }); if (id !== H.host) gBoard.showLive(s); return; }
    H.strokes.push(s); H.turn++; H.undoBy = id;
    if (link) link.broadcast({ t: "stroke", s, by: id });
    if (id !== H.host) gBoard.add(s);
    hostPush();
  }
}
function hostOpen(resume) {
  role = "host";
  if (!resume) {
    H = { code: newCode(), host: cid, cat: CATS.indexOf($("hcat").value), showCat: $("hShowCat").checked, drawApp: $("hDrawApp").checked,
          players: { [cid]: { name: me.name, face: me.face, seat: null } }, phase: "lobby", round: 0, order: [], turn: 0, strokes: [],
          word: null, con: null, conCount: {}, lastCon: null, votes: {}, scores: {}, result: null, undoBy: null };
  } else {
    Object.values(H.players).forEach(p => p.peer = null);
    H.players[cid] = Object.assign(H.players[cid] || { seat: null }, { name: me.name, face: me.face });
    H.scores = H.scores || {}; H.votes = H.votes || {};
  }
  store.set("party", { role: "host", code: H.code });
  drawQR(H.code);
  netChip("Connecting…");
  if (!window.Net.available()) netChip("No connection library", true);
  else link = window.Net.hostParty(H.code, {
    status: s => netChip({ open: "Live", reconnecting: "Reconnecting…", "waiting-id": "Reopening party…", offline: "No internet", unsupported: "Browser can't connect" }[s] || s, s !== "open"),
    message: (peerId, msg) => {
      if (!H || !msg || typeof msg !== "object") return;
      if (msg.t === "hello") {
        const id = String(msg.cid || "").slice(0, 20); if (!id || id === H.host) return;
        const prev = H.players[id];
        H.players[id] = { name: String(msg.name || "Guest").slice(0, 14), face: msg.face || randomFace(), seat: prev ? prev.seat : null, peer: peerId };
        link.send(peerId, { t: "state", v: (V = publicView()) });
        link.send(peerId, { t: "strokes", list: H.strokes });
        if (H.votes[id]) link.send(peerId, { t: "myvote", target: H.votes[id] });
        sendCard(id);
        hostPush();
        return;
      }
      const id = Object.keys(H.players).find(k => H.players[k].peer === peerId);
      if (id) hostHandle(id, msg);
    },
    left: peerId => { if (!H) return; const id = Object.keys(H.players).find(k => H.players[k].peer === peerId); if (id) { H.players[id].peer = null; if (H.players[id].seat == null) delete H.players[id]; hostPush(); } }
  });
  gBoard.set(H.strokes || []);
  myCard = H.phase !== "lobby" ? cardFor(cid) : null;
  myVote = H.votes[cid] || null;
  hostPush();
}
$("startGame").onclick = () => startRound();

/* ================= PARTY: guest ================= */
function guestOpen(code) {
  role = "guest"; V = null; myCard = null; myVote = null;
  store.set("party", { role: "guest", code });
  drawQR(code);
  $("codeBig").textContent = code;
  show("lobby");
  $("seats").innerHTML = ""; $("standing").innerHTML = "";
  $("startGame").classList.add("hide");
  $("lobbyStatus").textContent = "Connecting to the party…";
  if (!window.Net.available()) { netChip("No connection library", true); return; }
  link = window.Net.joinParty(code, {
    status: s => {
      netChip({ connecting: "Connecting…", connected: "Connected", lost: "Reconnecting…", "no-host": "Can't find host", offline: "No internet", unsupported: "Browser can't connect" }[s] || s, s !== "connected");
      if (!V && s === "no-host") $("lobbyStatus").textContent = `Can't find party ${code}. Check the code, and that the host has the app open. Retrying…`;
    },
    open: () => link.send({ t: "hello", cid, name: me.name, face: me.face }),
    message: msg => {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "state") {
        const prevRound = V && V.round;
        V = msg.v; if (V.round !== prevRound) { peek = false; myVote = null; }
        render();
      } else if (msg.t === "card") { myCard = msg.card; render(); }
      else if (msg.t === "myvote") { myVote = msg.target; render(); }
      else if (msg.t === "strokes") gBoard.set(msg.list);
      else if (msg.t === "stroke") { if (msg.by !== cid) gBoard.add(msg.s); }
      else if (msg.t === "live") { if (msg.by !== cid) gBoard.showLive(msg.s); }
      else if (msg.t === "end") { toast("The host ended the party"); leaveParty(); }
    }
  });
}
function cleanCode(s) { return String(s || "").toUpperCase().replace(/O/g, "0").replace(/I/g, "1").replace(/[^A-Z0-9]/g, ""); }
function validCode(c) { return c.length === 5 && [...c].every(ch => ALPH.includes(ch)); }
$("joinGo").onclick = () => {
  const c = cleanCode($("codeIn").value);
  if (!validCode(c)) return $("joinErr").classList.remove("hide");
  openProfile("Who are you?", () => guestOpen(c));
};
$("codeIn").addEventListener("keydown", e => { if (e.key === "Enter") $("joinGo").click(); });
$("codeIn").addEventListener("input", () => $("joinErr").classList.add("hide"));

/* ================= navigation ================= */
function showHome() {
  const pt = store.get("party", null);
  const ok = pt && validCode(pt.code) && !role;
  $("resume").classList.toggle("hide", !ok);
  if (ok) $("resume").textContent = pt.role === "host" ? `Back to your party ${pt.code}` : `Back to party ${pt.code}`;
  show("home");
}
$("resume").onclick = () => {
  const pt = store.get("party", null); if (!pt) return;
  if (pt.role === "host") { H = store.get("hostState", null); if (H && H.code === pt.code) return hostOpen(true); store.del("party"); return showHome(); }
  guestOpen(pt.code);
};
$("logo").onclick = () => { if (role) { render(); return toast("Use the ⋯ menu to leave the party"); } showHome(); };
document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  const to = b.dataset.go;
  if (to === "setup") { syncResetBtn(); show("setup"); }
  else if (to === "host") openProfile("Who are you?", () => show("hostset"));
  else if (to === "join") { $("joinErr").classList.add("hide"); show("join"); setTimeout(() => $("codeIn").focus(), 50); }
});
$("hostGo").onclick = () => { savePrefs(); hostOpen(false); };

/* ---------- install as app ---------- */
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let deferred = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; if (!standalone) { $("install").classList.remove("hide"); $("installBtn").classList.remove("hide"); $("installTip").textContent = "Pass-and-play works offline once installed."; } });
window.addEventListener("appinstalled", () => $("install").classList.add("hide"));
$("installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $("install").classList.add("hide"); };
if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
  $("install").classList.remove("hide"); $("installBtn").classList.add("hide");
  $("installTip").textContent = "To install: tap the Share button in Safari, then Add to Home Screen.";
}

/* ---------- start ---------- */
const hashCode = cleanCode(location.hash.slice(1));
if (validCode(hashCode)) {
  history.replaceState(null, "", location.pathname + location.search);
  openProfile("Who are you?", () => guestOpen(hashCode));
} else showHome();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
window.KA = { conFor, scoreRound, get V() { return V; }, get H() { return H; } };
})();
