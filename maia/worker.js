/* Ejecuta Maia-3 con ONNX Runtime fuera del hilo de la página.
   Los dos archivos grandes se guardan con la Cache API para no descargarlos otra vez. */
// En iPhone, reservar los 4 GB que pide ONNX Runtime por defecto puede fallar. Maia usa menos de 200 MB.
// (Solución tomada de CSSLab/maia-platform-frontend, GPL-3.0.)
const NativeMemory = WebAssembly.Memory;
WebAssembly.Memory = function Memory(d) {
  return new NativeMemory(d && d.shared && d.maximum > 4096 ? { ...d, maximum: 4096 } : d);
};
WebAssembly.Memory.prototype = NativeMemory.prototype;

importScripts('ort/ort.wasm.min.js');
ort.env.wasm.wasmPaths = new URL('ort/', self.location.href).href;
ort.env.wasm.numThreads = 1;

const CACHE = 'maia3-v1'; // cambiar el número si se cambia alguno de los archivos
const FILES = [
  { url: new URL('maia3.onnx', self.location.href).href, size: 45683801 },
  { url: new URL('ort/ort-wasm-simd-threaded.wasm', self.location.href).href, size: 11815498 }
];
const TOTAL = FILES.reduce((a, f) => a + f.size, 0);
const openCache = () => self.caches ? caches.open(CACHE).catch(() => null) : Promise.resolve(null);
const say = (k, o) => postMessage({ k, ...o });
let session = null;

async function saved(cache, f) {
  const r = cache && await cache.match(f.url), b = r && await r.arrayBuffer();
  return b && b.byteLength === f.size ? b : null;
}
async function fetchFile(f, base) {
  const r = await fetch(f.url, { cache: 'no-cache' });
  if (!r.ok) throw new Error('descarga');
  const out = new Uint8Array(f.size), reader = r.body.getReader();
  let n = 0, last = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length > f.size) throw new Error('descarga');
    out.set(value, n); n += value.length;
    if (Date.now() - last > 200) { last = Date.now(); say('progress', { p: (base + n) / TOTAL }); }
  }
  if (n !== f.size) throw new Error('descarga');
  return out.buffer;
}
async function prepare(download) {
  const cache = await openCache(), data = [];
  let base = 0;
  for (const f of FILES) {
    let b = await saved(cache, f);
    if (!b) {
      if (!download) return say('state', { s: 'falta' });
      b = await fetchFile(f, base);
      // Si no hay espacio para guardarlo, Maia funciona igual en esta visita.
      if (cache) await cache.put(f.url, new Response(b.slice(0))).catch(() => {});
    }
    base += f.size; data.push(b);
    if (download) say('progress', { p: base / TOTAL });
  }
  say('state', { s: 'cargando' });
  ort.env.wasm.wasmBinary = data[1];
  session = await ort.InferenceSession.create(new Uint8Array(data[0]), { graphOptimizationLevel: 'basic' });
  say('state', { s: 'lista' });
}
async function run({ id, x, elo }) {
  const T = (d, s) => new ort.Tensor('float32', d, s), e = () => Float32Array.of(elo);
  const r = await session.run({ tokens: T(x, [1, 64, 12]), elo_self: T(e(), [1]), elo_oppo: T(e(), [1]) });
  say('out', { id, move: new Float32Array(r.logits_move.data), value: new Float32Array(r.logits_value.data) });
}
self.onmessage = async e => {
  try { await (e.data.k === 'prepare' ? prepare(e.data.download) : run(e.data)); }
  catch (err) {
    console.error(err);
    say('fail', { text: err.message === 'descarga' || err instanceof TypeError ? 'La descarga se cortó. Revisa la conexión e inténtalo de nuevo.' : 'Maia no pudo ejecutarse en este aparato.' });
  }
};
