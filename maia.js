// Maia-3: rival que predice la jugada de una persona de cierto nivel (red neuronal de CSSLab, Universidad de Toronto).
// Todo corre en el navegador: maia/worker.js descarga el modelo, lo guarda y lo ejecuta.
const MaiaCodec = {
  // Tablero como 64 casillas x 12 piezas, siempre visto desde quien mueve (con negras se refleja y se cambian los colores).
  encode(E) {
    const B = E.board(), black = E.turn() === 8, x = new Float32Array(768);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = B[r * 16 + f];
      if (!p) continue;
      const mine = (p & 8) === E.turn();
      x[((black ? 7 - r : r) * 8 + f) * 12 + (p & 7) - 1 + (mine ? 0 : 6)] = 1;
    }
    return x;
  },
  // Posición de una jugada en la salida del modelo: 64x64 normales y 256 coronaciones (dama, torre, alfil, caballo).
  index(m, black) {
    const s = v => (black ? 7 - (v >> 4) : v >> 4) * 8 + (v & 7);
    if (m.pr) return 4096 + ((m.f & 7) * 8 + (m.t & 7)) * 4 + (5 - m.pr);
    return s(m.f) * 64 + s(m.t);
  },
  // Probabilidad de cada jugada legal, de mayor a menor, y probabilidad de que ganen las blancas.
  decode(E, logits, wdl) {
    const black = E.turn() === 8, ms = E.legal(), v = ms.map(m => logits[MaiaCodec.index(m, black)]), top = Math.max(...v);
    const e = v.map(x => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
    const moves = ms.map((m, i) => ({ m, p: e[i] / sum })).sort((a, b) => b.p - a.p);
    const w = Math.max(...wdl), q = [...wdl].map(x => Math.exp(x - w)), mine = (q[2] + q[1] / 2) / (q[0] + q[1] + q[2]);
    return { moves, white: black ? 1 - mine : mine };
  },
  // Elige al azar según esas probabilidades, para que no juegue siempre igual. Descarta las rarezas (< 2 %).
  pick(moves, rnd = Math.random()) {
    const ok = moves.filter((x, i) => !i || x.p >= .02), sum = ok.reduce((a, x) => a + x.p, 0);
    let r = rnd * sum;
    return ok.find(x => (r -= x.p) < 0) || ok[0];
  }
};

/* Estados: 'nuevo' (sin comprobar), 'falta' (sin descargar), 'bajando', 'cargando', 'lista', 'error'. */
function makeMaia(onState) {
  let worker = null, state = 'nuevo', error = '', progress = 0, nextId = 0, waiters = [];
  const jobs = new Map();
  function set(s, info) {
    state = s; error = info || ''; onState();
    if (s === 'lista' || s === 'falta' || s === 'error') { waiters.forEach(f => f(s === 'lista')); waiters = []; }
  }
  function fail(text) {
    jobs.forEach(j => j.no(new Error(text))); jobs.clear();
    if (worker) { worker.terminate(); worker = null; }
    set('error', text);
  }
  function start() {
    if (worker) return;
    worker = new Worker('maia/worker.js?v=1');
    worker.onerror = () => fail('No se pudo iniciar Maia en este navegador.');
    worker.onmessage = e => {
      const d = e.data;
      if (d.k === 'state') set(d.s);
      else if (d.k === 'progress') { progress = d.p; onState(); }
      else if (d.k === 'fail') fail(d.text);
      else if (d.k === 'out') { const j = jobs.get(d.id); jobs.delete(d.id); if (j) j.ok(d); }
    };
  }
  // Prepara el modelo. Solo lo descarga si download es true; resuelve a true cuando está lista.
  function prepare(download) {
    if (state === 'lista') return Promise.resolve(true);
    const done = new Promise(f => waiters.push(f));
    if (state === 'bajando' || state === 'cargando') return done;
    try { start(); } catch (_) { fail('Este navegador no permite ejecutar Maia.'); return done; }
    set(download ? 'bajando' : 'cargando');
    worker.postMessage({ k: 'prepare', download });
    return done;
  }
  async function move(E, elo) {
    const out = await new Promise((ok, no) => {
      const id = ++nextId, x = MaiaCodec.encode(E);
      jobs.set(id, { ok, no }); worker.postMessage({ k: 'run', id, x, elo }, [x.buffer]);
    });
    const r = MaiaCodec.decode(E, out.move, out.value);
    return Object.assign(r, { pick: MaiaCodec.pick(r.moves) });
  }
  return { prepare, move, get state() { return state; }, get progress() { return progress; }, get error() { return error; } };
}
if (typeof module !== 'undefined') module.exports = MaiaCodec;
