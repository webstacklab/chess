// Sonidos breves generados en el navegador, sin archivos externos.
const ChessSound = (() => {
  let context;
  const enabled = () => localStorage.getItem('chess-sound') !== 'off';
  function play(kind = 'move') {
    try {
      if (!enabled()) return;
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume();
      const notes = {move:[420],capture:[230,160],check:[620,780],mate:[660,880,1050],wrong:[180,140],success:[520,660,820] }[kind] || [420];
      notes.forEach((frequency,i) => {
        const start=context.currentTime+i*.09, osc=context.createOscillator(), gain=context.createGain();
        osc.type='sine'; osc.frequency.setValueAtTime(frequency,start);
        gain.gain.setValueAtTime(.0001,start); gain.gain.exponentialRampToValueAtTime(.13,start+.008); gain.gain.exponentialRampToValueAtTime(.0001,start+.12);
        osc.connect(gain); gain.connect(context.destination); osc.start(start); osc.stop(start+.13);
      });
    } catch (_) {} // Audio may be unavailable or blocked by the browser.
  }
  function attach(button) {
    function update(){button.textContent=enabled()?'Sonido: activado':'Sonido: apagado';button.setAttribute('aria-pressed',String(enabled()));}
    button.onclick=()=>{localStorage.setItem('chess-sound',enabled()?'off':'on');update();if(enabled())play()}; update();
  }
  return {play,attach};
})();
