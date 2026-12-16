// Sonidos generados en el navegador, sin archivos externos.
// Las jugadas imitan madera: un chasquido de ruido filtrado más resonancias que se apagan rápido.
// Los avisos (jaque, final, acierto) son notas suaves de campana que suenan después del golpe.
const ChessSound = (() => {
  let context, master, noise;
  let on = true; // Si el navegador bloquea localStorage, el ajuste vale solo para esta visita.
  try { on = localStorage.getItem('chess-sound') !== 'off'; } catch (_) {}
  const enabled = () => on;

  function output(ctx) {
    const gain = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
    gain.gain.value = .8; limiter.threshold.value = -10; limiter.ratio.value = 8; limiter.attack.value = .002; limiter.release.value = .12;
    gain.connect(limiter); limiter.connect(ctx.destination);
    return gain;
  }
  function noiseBuffer(ctx) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .06), ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  function envelope(ctx, t, level, attack, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
    return g;
  }
  function tone(ctx, out, t, frequency, level, attack, decay) {
    const osc = ctx.createOscillator(), g = envelope(ctx, t, level, attack, decay);
    osc.frequency.value = frequency; osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + attack + decay + .02);
  }
  // Golpe de pieza. pitch > 1 suena más agudo y seco; la variación evita que todas las jugadas suenen idénticas.
  function wood(ctx, out, buf, t, level = 1, pitch = 1) {
    const p = pitch * (.96 + Math.random() * .08);
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = envelope(ctx, t, .9 * level, .001, .028);
    src.buffer = buf; filter.type = 'bandpass'; filter.frequency.value = 2100 * p; filter.Q.value = .9;
    src.connect(filter); filter.connect(g); g.connect(out); src.start(t);
    [[215, .42, .085], [540, .34, .06], [1130, .16, .035]].forEach(([f, l, d]) => tone(ctx, out, t, f * p, l * level, .0015, d));
  }
  function bell(ctx, out, t, frequency, level = .2, decay = .45) {
    tone(ctx, out, t, frequency, level, .006, decay);
    tone(ctx, out, t, frequency * 2, level * .28, .004, decay * .55);
    tone(ctx, out, t, frequency * 3, level * .09, .003, decay * .3);
  }
  const KINDS = {
    move: (w) => w(0),
    capture: (w) => { w(0, .8, 1.55); w(.045, 1.1, .88); },
    castle: (w) => { w(0, .9, 1.05); w(.12, 1, .92); },
    promotion: (w, b) => { w(0); [523, 659, 784].forEach((f, i) => b(.09 + i * .07, f, .15, .35)); },
    check: (w, b) => { w(0); b(.07, 784, .2, .3); b(.17, 988, .2, .4); },
    win: (w, b) => { w(0); [523, 659, 784, 1047].forEach((f, i) => b(.14 + i * .12, f, .2, i === 3 ? .9 : .4)); },
    lose: (w, b) => { w(0); [523, 440, 349].forEach((f, i) => b(.14 + i * .2, f, .2, i === 2 ? .9 : .45)); },
    draw: (w, b) => { w(0); b(.14, 587, .18, .45); b(.36, 587, .16, .7); },
    success: (w, b) => { b(.12, 784, .18, .3); b(.22, 1175, .18, .6); },
    wrong: (w, b) => { b(0, 311, .24, .16); b(.12, 262, .24, .26); }
  };
  // Programa un sonido en cualquier contexto de audio (también sirve para renderizarlo en las pruebas).
  function render(ctx, out, buf, kind, t) {
    (KINDS[kind] || KINDS.move)((d, l, p) => wood(ctx, out, buf, t + d, l, p), (d, f, l, k) => bell(ctx, out, t + d, f, l, k));
  }
  function play(kind = 'move') {
    try {
      if (!enabled()) return;
      if (!context) { context = new (window.AudioContext || window.webkitAudioContext)(); master = output(context); noise = noiseBuffer(context); }
      if (context.state !== 'running') context.resume();
      render(context, master, noise, kind, context.currentTime + .005);
    } catch (_) {} // El audio puede no existir o estar bloqueado.
  }
  function attach(button) {
    function update() { button.textContent = enabled() ? 'Sonido: activado' : 'Sonido: apagado'; button.setAttribute('aria-pressed', String(enabled())); }
    button.onclick = () => { on = !on; try { localStorage.setItem('chess-sound', on ? 'on' : 'off'); } catch (_) {} update(); if (on) play(); };
    update();
  }
  return { play, attach, render, output, noiseBuffer, kinds: Object.keys(KINDS) };
})();
