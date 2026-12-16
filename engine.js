/* Motor de ajedrez clásico: tablero 0x88, minimax con poda alfa-beta.
   Sin redes neuronales: solo búsqueda y una evaluación sencilla (material, y opcionalmente posición). */
function makeEngine() {
  const V = [0, 100, 300, 300, 500, 900, 0];      // material puro
  const VP = [0, 100, 320, 330, 500, 900, 0];     // material del modo posicional
  const KN = [33, 31, 18, 14, -33, -31, -18, -14], KG = [16, -16, 1, -1, 17, 15, -17, -15];
  const BD = [17, 15, -17, -15], RD = [16, -16, 1, -1];
  const MATE = 100000, INF = 1e9;
  const CR = new Uint8Array(128).fill(15);
  CR[0] = 13; CR[7] = 14; CR[4] = 12; CR[112] = 7; CR[119] = 11; CR[116] = 3;
  let B = new Int8Array(128), side = 0, castle = 0, ep = -1, half = 0, full = 1;
  const K = [0, 0];
  let st = [], keys = [];
  const off = s => s & 0x88;

  function load(fen) {
    B.fill(0);
    const [pos, sd, cs, e, h, f] = fen.split(' ');
    let r = 7, fl = 0;
    for (const ch of pos) {
      if (ch === '/') { r--; fl = 0; }
      else if (ch >= '1' && ch <= '8') fl += +ch;
      else {
        const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1, c = ch === ch.toLowerCase() ? 8 : 0;
        B[r * 16 + fl] = t | c;
        if (t === 6) K[c >> 3] = r * 16 + fl;
        fl++;
      }
    }
    side = sd === 'b' ? 8 : 0;
    castle = (cs.includes('K') ? 1 : 0) | (cs.includes('Q') ? 2 : 0) | (cs.includes('k') ? 4 : 0) | (cs.includes('q') ? 8 : 0);
    ep = !e || e === '-' ? -1 : (e.charCodeAt(0) - 97) + (+e[1] - 1) * 16;
    half = +h || 0; full = +f || 1;
    st = []; keys = [key()];
  }

  function fen() {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let n = 0;
      for (let f = 0; f < 8; f++) {
        const p = B[r * 16 + f];
        if (!p) { n++; continue; }
        if (n) { s += n; n = 0; }
        const ch = ' pnbrqk'[p & 7];
        s += p & 8 ? ch : ch.toUpperCase();
      }
      if (n) s += n;
      if (r) s += '/';
    }
    const cs = (castle & 1 ? 'K' : '') + (castle & 2 ? 'Q' : '') + (castle & 4 ? 'k' : '') + (castle & 8 ? 'q' : '');
    return `${s} ${side ? 'b' : 'w'} ${cs || '-'} ${ep < 0 ? '-' : sq(ep)} ${half} ${full}`;
  }

  const sq = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  // La casilla al paso solo distingue posiciones si de verdad se puede capturar (regla de la triple repetición).
  const key = () => B.join(',') + side + '|' + castle + '|' + (ep >= 0 && legal().some(m => m.fl === 1) ? ep : -1);

  function attacked(s, by) {
    if (by === 0) { if ((!off(s - 15) && B[s - 15] === 1) || (!off(s - 17) && B[s - 17] === 1)) return true; }
    else if ((!off(s + 15) && B[s + 15] === 9) || (!off(s + 17) && B[s + 17] === 9)) return true;
    for (const d of KN) { const t = s + d; if (!off(t) && B[t] === (2 | by)) return true; }
    for (const d of KG) { const t = s + d; if (!off(t) && B[t] === (6 | by)) return true; }
    for (const d of BD) { let t = s + d; while (!off(t)) { const p = B[t]; if (p) { if (p === (3 | by) || p === (5 | by)) return true; break; } t += d; } }
    for (const d of RD) { let t = s + d; while (!off(t)) { const p = B[t]; if (p) { if (p === (4 | by) || p === (5 | by)) return true; break; } t += d; } }
    return false;
  }

  function gen(q) {
    const ms = [], us = side, them = side ^ 8;
    for (let s = 0; s < 128; s++) {
      if (off(s)) { s += 7; continue; }
      const p = B[s];
      if (!p || (p & 8) !== us) continue;
      const t = p & 7;
      if (t === 1) {
        const dir = us ? -16 : 16, start = us ? 6 : 1, last = us ? 0 : 7, one = s + dir;
        if (!B[one]) {
          if ((one >> 4) === last) { for (const pr of q ? [5] : [5, 4, 3, 2]) ms.push({ f: s, t: one, pr, c: 0, fl: 0 }); }
          else if (!q) {
            ms.push({ f: s, t: one, pr: 0, c: 0, fl: 0 });
            if ((s >> 4) === start && !B[one + dir]) ms.push({ f: s, t: one + dir, pr: 0, c: 0, fl: 4 });
          }
        }
        for (const x of [one - 1, one + 1]) {
          if (off(x)) continue;
          const c = B[x];
          if (c && (c & 8) === them) {
            if ((x >> 4) === last) { for (const pr of q ? [5] : [5, 4, 3, 2]) ms.push({ f: s, t: x, pr, c, fl: 0 }); }
            else ms.push({ f: s, t: x, pr: 0, c, fl: 0 });
          } else if (x === ep) ms.push({ f: s, t: x, pr: 0, c: 1 | them, fl: 1 });
        }
      } else {
        const dirs = t === 2 ? KN : t === 3 ? BD : t === 4 ? RD : KG, slide = t >= 3 && t <= 5;
        for (const d of dirs) {
          let x = s + d;
          while (!off(x)) {
            const c = B[x];
            if (c) { if ((c & 8) === them) ms.push({ f: s, t: x, pr: 0, c, fl: 0 }); break; }
            if (!q) ms.push({ f: s, t: x, pr: 0, c: 0, fl: 0 });
            if (!slide) break;
            x += d;
          }
        }
        const b = us ? 112 : 0, cr = us ? 4 : 1;
        if (t === 6 && !q && s === b + 4) {
          if ((castle & cr) && !B[b + 5] && !B[b + 6] && B[b + 7] === (4 | us) &&
            !attacked(b + 4, them) && !attacked(b + 5, them) && !attacked(b + 6, them))
            ms.push({ f: s, t: b + 6, pr: 0, c: 0, fl: 2 });
          if ((castle & cr * 2) && !B[b + 3] && !B[b + 2] && !B[b + 1] && B[b] === (4 | us) &&
            !attacked(b + 4, them) && !attacked(b + 3, them) && !attacked(b + 2, them))
            ms.push({ f: s, t: b + 2, pr: 0, c: 0, fl: 2 });
        }
      }
    }
    return ms;
  }

  function mk(m) {
    st.push([castle, ep, half, m]);
    const p = B[m.f], us = side;
    B[m.t] = m.pr ? (m.pr | us) : p; B[m.f] = 0;
    if (m.fl === 1) B[m.t + (us ? 16 : -16)] = 0;
    if (m.fl === 2) {
      const b = us ? 112 : 0;
      if (m.t === b + 6) { B[b + 5] = B[b + 7]; B[b + 7] = 0; } else { B[b + 3] = B[b]; B[b] = 0; }
    }
    if ((p & 7) === 6) K[us >> 3] = m.t;
    ep = m.fl === 4 ? (m.f + m.t) >> 1 : -1;
    half = (p & 7) === 1 || m.c ? 0 : half + 1;
    castle &= CR[m.f] & CR[m.t];
    if (us) full++;
    side ^= 8;
  }

  function um() {
    const [c, e, h, m] = st.pop();
    side ^= 8;
    const us = side;
    if (us) full--;
    const p = m.pr ? (1 | us) : B[m.t];
    B[m.f] = p; B[m.t] = m.fl === 1 ? 0 : m.c;
    if (m.fl === 1) B[m.t + (us ? 16 : -16)] = m.c;
    if (m.fl === 2) {
      const b = us ? 112 : 0;
      if (m.t === b + 6) { B[b + 7] = B[b + 5]; B[b + 5] = 0; } else { B[b] = B[b + 3]; B[b + 3] = 0; }
    }
    if ((p & 7) === 6) K[us >> 3] = m.f;
    castle = c; ep = e; half = h;
  }

  const inCheck = () => attacked(K[side >> 3], side ^ 8);
  const illegalAfter = () => attacked(K[(side ^ 8) >> 3], side);
  function legal() { return gen(false).filter(m => { mk(m); const ok = !illegalAfter(); um(); return ok; }); }

  /* ---------- evaluación ---------- */
  function ps(t, s, c, endg) {
    const f = s & 7, r = s >> 4, rr = c ? 7 - r : r, man = Math.abs(f - 3.5) + Math.abs(r - 3.5);
    switch (t) {
      case 1: return (rr - 1) * 6 + ((f === 3 || f === 4) && rr >= 3 ? 12 : 0);
      case 2: return 30 - 8 * man;
      case 3: return 15 - 4 * man + (rr === 0 ? -10 : 0);
      case 4: return rr === 6 ? 15 : 0;
      case 5: return 6 - 2 * man;
      case 6: return endg ? 20 - 8 * man : rr === 0 ? (f <= 2 || f >= 6 ? 20 : 0) : -15 * rr;
    }
    return 0;
  }
  function evaluate(pos) {
    let s = 0;
    if (!pos) {
      for (let i = 0; i < 128; i++) { if (i & 0x88) { i += 7; continue; } const p = B[i]; if (p) s += p & 8 ? -V[p & 7] : V[p & 7]; }
    } else {
      let heavy = 0;
      for (let i = 0; i < 128; i++) { if (i & 0x88) { i += 7; continue; } const t = B[i] & 7; if (t >= 2 && t <= 5) heavy += VP[t]; }
      const endg = heavy <= 2600;
      for (let i = 0; i < 128; i++) {
        if (i & 0x88) { i += 7; continue; }
        const p = B[i];
        if (!p) continue;
        const t = p & 7, c = p & 8, v = VP[t] + ps(t, i, c, endg);
        s += c ? -v : v;
      }
    }
    return side ? -s : s;
  }

  /* ---------- búsqueda ---------- */
  let nodes = 0, stop = false, deadline = 0, prevBest = null;
  const pvT = Array.from({ length: 80 }, () => []), pvLen = new Int32Array(81);
  const same = (a, b) => a && b && a.f === b.f && a.t === b.t && a.pr === b.pr;
  function order(ms) {
    for (const m of ms) m.o = (m.c ? V[m.c & 7] * 10 - V[B[m.f] & 7] / 10 + 1000 : 0) + (m.pr === 5 ? 900 : 0);
    ms.sort((a, b) => b.o - a.o);
  }
  function tick() { if ((++nodes & 2047) === 0 && Date.now() > deadline) stop = true; return stop; }

  function qs(a, b, ply, o) {
    pvLen[ply] = ply;
    if (tick()) return 0;
    const sp = evaluate(o.pos);
    if (sp >= b || ply >= 70) return sp;
    if (sp > a) a = sp;
    const ms = gen(true); order(ms);
    for (const m of ms) {
      mk(m);
      if (illegalAfter()) { um(); continue; }
      const sc = -qs(-b, -a, ply + 1, o);
      um();
      if (stop) return 0;
      if (sc > a) { a = sc; if (a >= b) return a; }
    }
    return a;
  }

  function ab(d, ply, a, b, o) {
    pvLen[ply] = ply;
    if (d <= 0) return o.q ? qs(a, b, ply, o) : (tick(), evaluate(o.pos));
    if (tick()) return 0;
    if (half >= 100) return 0;
    const ms = gen(false); order(ms);
    let n = 0, best = -INF;
    for (const m of ms) {
      mk(m);
      if (illegalAfter()) { um(); continue; }
      n++;
      const sc = -ab(d - 1, ply + 1, -b, -a, o);
      um();
      if (stop) return 0;
      if (sc > best) {
        best = sc;
        if (sc > a) {
          a = sc;
          pvT[ply][ply] = m;
          for (let j = ply + 1; j < pvLen[ply + 1]; j++) pvT[ply][j] = pvT[ply + 1][j];
          pvLen[ply] = Math.max(pvLen[ply + 1], ply + 1);
          if (a >= b) return a;
        }
      }
    }
    if (!n) return inCheck() ? -MATE + ply : 0;
    return best;
  }

  /* Busca con profundidad creciente. En la raíz usa la ventana (mejor-1, +inf) para
     saber exactamente qué jugadas empatan con la mejor y elegir una al azar entre ellas. */
  function search(o, onInfo) {
    const t0 = Date.now();
    deadline = t0 + (o.time || 15000); stop = false; nodes = 0;
    const root = legal();
    if (!root.length) return null;
    for (let i = root.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [root[i], root[j]] = [root[j], root[i]]; }
    order(root);
    let res = null;
    for (let d = 1; d <= o.depth; d++) {
      let best = -INF, ties = [], line = [];
      for (const m of root) {
        mk(m);
        const sc = -ab(d - 1, 1, -INF, -(best - 1), o);
        um();
        if (stop) break;
        m.s = sc;
        if (sc > best) { best = sc; ties = [m]; line = [m, ...pvT[1].slice(1, pvLen[1])]; }
        else if (sc === best) ties.push(m);
      }
      if (stop) break;
      const pick = ties[Math.floor(Math.random() * ties.length)];
      if (pick !== ties[0]) line = [pick];
      res = { move: pick, score: best, line: line.map(m => ({ f: m.f, t: m.t, pr: m.pr })), ties: ties.length, depth: d, nodes, ms: Date.now() - t0, total: root.length };
      if (onInfo) onInfo(res);
      root.sort((a, b) => b.s - a.s);
      if (Math.abs(best) > MATE - 500) break;
    }
    if (!res) { const m = root[0]; res = { move: m, score: 0, line: [m], ties: 1, depth: 0, nodes, ms: Date.now() - t0, total: root.length }; }
    res.move = { f: res.move.f, t: res.move.t, pr: res.move.pr };
    res.line = res.line.map(m => ({ f: m.f, t: m.t, pr: m.pr }));
    return res;
  }

  /* ---------- utilidades para la interfaz ---------- */
  const LET = ['', '', 'N', 'B', 'R', 'Q', 'K']; // notación inglesa, la que leen Chess.com y Lichess
  function san(m, list) {
    list = list || legal();
    let s;
    const p = B[m.f] & 7;
    if (m.fl === 2) s = (m.t & 7) === 6 ? 'O-O' : 'O-O-O';
    else if (p === 1) s = (m.c ? 'abcdefgh'[m.f & 7] + 'x' : '') + sq(m.t) + (m.pr ? '=' + LET[m.pr] : '');
    else {
      const rivals = list.filter(x => x.t === m.t && x.f !== m.f && (B[x.f] & 7) === p);
      let dis = '';
      if (rivals.length) {
        if (!rivals.some(x => (x.f & 7) === (m.f & 7))) dis = 'abcdefgh'[m.f & 7];
        else if (!rivals.some(x => (x.f >> 4) === (m.f >> 4))) dis = '' + ((m.f >> 4) + 1);
        else dis = sq(m.f);
      }
      s = LET[p] + dis + (m.c ? 'x' : '') + sq(m.t);
    }
    mk(m);
    if (inCheck()) s += legal().length ? '+' : '#';
    um();
    return s;
  }
  function insufficient() {
    const minors = [];
    for (let i = 0; i < 128; i++) {
      if (i & 0x88) { i += 7; continue; }
      const t = B[i] & 7;
      if (t === 1 || t === 4 || t === 5) return false;
      if (t === 2 || t === 3) minors.push(t);
    }
    return minors.length <= 1;
  }
  function status() {
    const n = legal().length;
    if (!n) return inCheck() ? 'mate' : 'ahogado';
    if (half >= 100) return 'cincuenta';
    const k = keys[keys.length - 1];
    if (keys.filter(x => x === k).length >= 3) return 'repeticion';
    if (insufficient()) return 'material';
    return inCheck() ? 'jaque' : 'juego';
  }
  function play(m) { mk(m); keys.push(key()); }
  function back() { um(); keys.pop(); }
  function find(f, t, pr) { return legal().find(m => m.f === f && m.t === t && (m.pr || 0) === (pr || 0)); }

  load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  return {
    load, fen, legal, play, back, san, status, search, find, inCheck, evaluate,
    board: () => B, turn: () => side, king: c => K[c >> 3], sq, MATE,
    perft(d) { if (!d) return 1; let n = 0; for (const m of gen(false)) { mk(m); if (!illegalAfter()) n += this.perft(d - 1); um(); } return n; }
  };
}

/* Dentro de un Web Worker: recibe una posición y devuelve la jugada elegida. */
if (typeof window === 'undefined' && typeof importScripts === 'function') {
  const E = makeEngine();
  self.onmessage = e => {
    E.load(e.data.fen);
    const r = E.search(e.data.opt, info => self.postMessage({ k: 'info', id: e.data.id, r: info }));
    self.postMessage({ k: 'done', id: e.data.id, r });
  };
}
if (typeof module !== 'undefined') module.exports = makeEngine;
