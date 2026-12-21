// Phone-to-phone connection using PeerJS (WebRTC).
// The host's phone is the referee: guests connect to it and it relays.
// PeerJS's free public server only introduces the phones to each other;
// game data then flows directly between them.
// For local testing, open the site with ?peer=localhost:9000 to use your own
// PeerJS server (npx peerjs --port 9000).
(() => {
const PREFIX = "kaunartist-v1-";
function peerOptions() {
  const q = new URLSearchParams(location.search).get("peer");
  if (!q) return { debug: 0 };
  const [host, port] = q.split(":");
  return { host, port: +port || 9000, path: "/", secure: false, debug: 0 };
}

// Host: listens on a fixed id made from the party code.
function hostParty(code, on) {
  const conns = new Map(); // peerId -> DataConnection
  let peer, closed = false, retry = 0;
  function start() {
    peer = new Peer(PREFIX + code, peerOptions());
    peer.on("open", () => { retry = 0; on.status("open"); });
    peer.on("connection", conn => {
      conn.on("open", () => { conns.set(conn.peer, conn); });
      conn.on("data", msg => on.message(conn.peer, msg));
      const gone = () => { if (conns.get(conn.peer) === conn) { conns.delete(conn.peer); on.left(conn.peer); } };
      conn.on("close", gone); conn.on("error", gone);
    });
    peer.on("disconnected", () => { if (!closed) { on.status("reconnecting"); setTimeout(() => !closed && !peer.destroyed && peer.reconnect(), 1500); } });
    peer.on("error", err => {
      if (closed) return;
      // After a reload the old id can stay taken for a little while.
      if (err.type === "unavailable-id" && retry < 20) { retry++; on.status("waiting-id"); peer.destroy(); setTimeout(start, 2000); return; }
      if (err.type === "network" || err.type === "server-error" || err.type === "socket-error" || err.type === "socket-closed") { on.status("offline"); return; }
      if (err.type === "browser-incompatible") { on.status("unsupported"); return; }
    });
  }
  start();
  return {
    send(peerId, msg) { const c = conns.get(peerId); if (c && c.open) try { c.send(msg); } catch (e) {} },
    broadcast(msg) { conns.forEach(c => { if (c.open) try { c.send(msg); } catch (e) {} }); },
    close() { closed = true; try { peer.destroy(); } catch (e) {} }
  };
}

// Guest: connects to the host's id; reconnects on its own if the link drops.
function joinParty(code, on) {
  let peer, conn, closed = false, timer = null, ready = false;
  function connect() {
    if (closed) return;
    if (!peer || peer.destroyed) {
      peer = new Peer(undefined, peerOptions());
      peer.on("open", openConn);
      peer.on("error", err => {
        if (closed) return;
        if (err.type === "peer-unavailable") on.status("no-host");
        else if (err.type === "browser-incompatible") return on.status("unsupported");
        else on.status("offline");
        schedule();
      });
      peer.on("disconnected", () => { if (!closed) schedule(); });
    } else if (peer.disconnected) { peer.reconnect(); }
    else openConn();
  }
  function openConn() {
    if (closed) return;
    on.status("connecting");
    conn = peer.connect(PREFIX + code, { reliable: true });
    const c = conn;
    c.on("open", () => { if (c !== conn) return; ready = true; on.status("connected"); on.open(); });
    c.on("data", msg => on.message(msg));
    c.on("close", () => { if (c !== conn) return; ready = false; on.status("lost"); schedule(); });
    c.on("error", () => { if (c !== conn) return; ready = false; schedule(); });
    setTimeout(() => { if (c === conn && !ready && !closed) { on.status("no-host"); schedule(); } }, 9000);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => { if (!ready) connect(); }, 2500); }
  connect();
  return {
    send(msg) { if (conn && conn.open) try { conn.send(msg); } catch (e) {} },
    close() { closed = true; clearTimeout(timer); try { peer && peer.destroy(); } catch (e) {} }
  };
}
window.Net = { hostParty, joinParty, available: () => typeof Peer === "function" };
})();
