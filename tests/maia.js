// Codificación para Maia: índices sin choques, simetría entre colores y elección de jugadas.
const C = require('../maia.js'), E = require('../engine.js')();
let fail = 0;
const test = (ok, t) => { console.log((ok ? 'OK   ' : 'FALLA ') + t); if (!ok) fail++; };
const W = 'r3k2r/pPppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
const mirror = fen => {
  const [b, s, c] = fen.split(' '), sw = x => x.replace(/[a-z]/gi, l => l === l.toLowerCase() ? l.toUpperCase() : l.toLowerCase());
  return `${sw(b.split('/').reverse().join('/'))} ${s === 'w' ? 'b' : 'w'} ${sw(c)} - 0 1`;
};
const read = fen => { E.load(fen); const b = E.turn() === 8; return { x: C.encode(E).join(''), i: E.legal().map(m => C.index(m, b)).sort((p, q) => p - q) }; };
const a = read(W), b = read(mirror(W));
test(new Set(a.i).size === a.i.length && a.i.every(i => i >= 0 && i < 4352), `${a.i.length} jugadas con índice único`);
test(a.x === b.x && a.i.join() === b.i.join(), 'blancas y negras se ven igual al reflejar el tablero');
E.load('8/P6k/8/8/8/8/6K1/8 w - - 0 1');
test(E.legal().filter(m => m.pr).map(m => C.index(m, false)).join() === '4096,4097,4098,4099', 'coronaciones: dama, torre, alfil, caballo');
const ms = [{ p: .7 }, { p: .285 }, { p: .015 }];
test(C.pick(ms, 0) === ms[0] && C.pick(ms, .99) === ms[1], 'elige por probabilidad y descarta las rarezas');
process.exit(fail ? 1 : 0);
