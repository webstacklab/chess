// Arrastrar también funciona con los mismos controles y reglas que los toques.
(() => {
  const board = document.getElementById('board');
  if (!board || !window.PointerEvent) return;
  board.style.touchAction = 'none';
  let drag = null, suppressClick = false;
  const squareAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest && el.closest('#board [data-s]');
  };
  function clear() {
    if (!drag) return;
    if (drag.ghost) drag.ghost.remove();
    if (drag.piece) drag.piece.style.visibility = '';
  }
  board.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || document.getElementById('bPen')?.getAttribute('aria-pressed') === 'true') return;
    const sq = e.target.closest('[data-s]'), piece = sq?.querySelector('piece');
    if (!piece) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, source:sq.dataset.s, piece, ghost:null };
    sq.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y) < 8) return;
    if (!drag.ghost) {
      const rect=drag.piece.getBoundingClientRect(), ghost=drag.piece.cloneNode(true);
      const style=getComputedStyle(drag.piece);
      Object.assign(ghost.style,{position:'fixed',inset:'auto',width:rect.width+'px',height:rect.height+'px',margin:'0',zIndex:'9999',pointerEvents:'none',backgroundImage:style.backgroundImage,backgroundSize:'cover',color:style.color,webkitTextStroke:style.webkitTextStroke});
      document.body.appendChild(ghost);drag.ghost=ghost;drag.piece.style.visibility='hidden';
    }
    drag.ghost.style.left=(e.clientX-drag.ghost.offsetWidth/2)+'px';
    drag.ghost.style.top=(e.clientY-drag.ghost.offsetHeight/2)+'px';
    e.preventDefault();
  });
  board.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d=drag, target=d.ghost && squareAt(e.clientX,e.clientY);clear();drag=null;
    if (!d.ghost) return;
    suppressClick=true;setTimeout(()=>{suppressClick=false},400);
    if (!target || target.dataset.s===d.source) return;
    const source=board.querySelector(`[data-s="${d.source}"]`);
    if (source && !source.classList.contains('sel') && !source.classList.contains('selected')) source.click();
    const destination=board.querySelector(`[data-s="${target.dataset.s}"]`);
    if (destination) destination.click();
  });
  board.addEventListener('pointercancel', () => { clear();drag=null; });
  board.addEventListener('click', e => {if(suppressClick && e.isTrusted){suppressClick=false;e.stopImmediatePropagation();e.preventDefault();}}, true);
})();
