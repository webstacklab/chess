// Comprueba que todas las líneas de los puzzles sean legales y que la triple repetición se detecte a tiempo.
const fs = require('fs'), path = require('path'), E = require('../engine.js')();
const src = fs.readFileSync(path.join(__dirname, '../puzzle-data.js'), 'utf8');
const PUZZLES = new Function(src + ';return PUZZLES')();
const uci = m => E.sq(m.f) + E.sq(m.t) + (m.pr ? { 5: 'q', 4: 'r', 3: 'b', 2: 'n' }[m.pr] : '');
const go = u => { const m = E.legal().find(x => uci(x) === u); if (m) E.play(m); return !!m; };
let fail = 0;
const test = (ok, t) => { console.log((ok ? 'OK   ' : 'FALLA ') + t); if (!ok) fail++; };

const bad = PUZZLES.filter(p => { E.load(p.fen); return p.line.length % 2 || !p.line.every(go); });
test(!bad.length, `${PUZZLES.length} puzzles con línea legal ${bad.map(p => p.id).join(' ')}`);

const LOOP = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
E.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
['e2e4', 'e7e5', ...LOOP].forEach(go);
test(E.status() === 'juego', 'dos apariciones no son tablas');
LOOP.forEach(go);
test(E.status() === 'repeticion', 'triple repetición tras un avance doble sin captura al paso posible');

// Con captura al paso posible, la primera posición es distinta: hace falta una vuelta más.
E.load('rnbqkbnr/pppppppp/8/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
['d7d5', ...LOOP, ...LOOP].forEach(go);
test(E.status() === 'juego', 'la captura al paso posible distingue la posición');
LOOP.forEach(go);
test(E.status() === 'repeticion', 'y se repite tres veces sin ella');
process.exit(fail ? 1 : 0);
