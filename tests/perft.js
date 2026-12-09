// Comprueba el generador de jugadas contra las posiciones de prueba estándar (perft).
// Uso: node tests/perft.js
const makeEngine = require('../engine.js');
const E = makeEngine();
const T = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
];
let fail = 0;
for (const [fen, d, n] of T) {
  E.load(fen);
  const r = E.perft(d);
  console.log(r === n ? 'OK  ' : 'FALLA', `profundidad ${d}: ${r} (esperado ${n})`);
  if (r !== n) fail++;
}
// Un mate en 1 que cualquier nivel debe encontrar.
E.load('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
const m = E.search({ depth: 2 }).move;
const san = E.san(E.find(m.f, m.t, m.pr));
console.log(san === 'Rd8#' ? 'OK  ' : 'FALLA', `mate en 1: ${san}`);
if (san !== 'Rd8#') fail++;
process.exit(fail ? 1 : 0);
