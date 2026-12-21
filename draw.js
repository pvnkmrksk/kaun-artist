// Shared drawing board. Strokes are stored in 0..1 coordinates so every
// phone draws the same picture whatever its screen size.
// A stroke: { c: "#color", p: [[x, y], ...] }
(() => {
function Board(canvas, opts = {}) {
  const ctx = canvas.getContext("2d");
  let strokes = [], live = null, remote = null, enabled = false, color = "#16130f";
  let lastSend = 0, sentUpTo = 0;
  const width = () => canvas.clientWidth;

  // opts.fill: grow to the largest square that fits the parent box
  function fit() {
    if (opts.fill) {
      const box = canvas.parentElement, side = Math.floor(Math.min(box.clientWidth, box.clientHeight));
      if (side > 0) { canvas.style.width = side + "px"; canvas.style.height = side + "px"; }
    }
    const w = width(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }
  function line(s, w) {
    if (!s || !s.p.length) return;
    ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
    ctx.lineWidth = Math.max(3, w * 0.012); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (s.p.length === 1) { ctx.beginPath(); ctx.arc(s.p[0][0] * w, s.p[0][1] * w, ctx.lineWidth / 2, 0, 7); ctx.fill(); return; }
    ctx.beginPath(); ctx.moveTo(s.p[0][0] * w, s.p[0][1] * w);
    for (let i = 1; i < s.p.length; i++) ctx.lineTo(s.p[i][0] * w, s.p[i][1] * w);
    ctx.stroke();
  }
  function render() {
    const w = width();
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, w);
    strokes.forEach(s => line(s, w)); line(remote, w); line(live, w);
  }
  const pt = e => {
    const r = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
  };
  canvas.addEventListener("pointerdown", e => {
    if (!enabled || live) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    live = { c: color, p: [pt(e)] }; sentUpTo = 0; render();
  });
  canvas.addEventListener("pointermove", e => {
    if (!live) return;
    e.preventDefault();
    const p = pt(e), q = live.p[live.p.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.004) return;
    live.p.push(p); render();
    const now = performance.now();
    if (opts.onLive && now - lastSend > 60) { lastSend = now; opts.onLive({ c: live.c, p: live.p.slice() }); }
  });
  const end = e => {
    if (!live) return;
    const s = live; live = null;
    strokes.push(s); render();
    if (opts.onStroke) opts.onStroke(s);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.style.touchAction = "none";
  const ro = new ResizeObserver(fit);
  ro.observe(opts.fill ? canvas.parentElement : canvas);

  return {
    set(list) { strokes = (list || []).slice(); remote = null; render(); },
    add(s) { strokes.push(s); remote = null; render(); },
    showLive(s) { remote = s; render(); },
    undo() { strokes.pop(); render(); return strokes.length; },
    enable(on, c) { enabled = !!on; if (c) color = c; canvas.classList.toggle("on", enabled); },
    strokes: () => strokes.slice(),
    toPNG(size) {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const x = c.getContext("2d"); x.drawImage(canvas, 0, 0, size, size);
      return c.toDataURL("image/png");
    },
    fit
  };
}
window.Board = Board;
})();
