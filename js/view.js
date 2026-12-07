function start(){
  const wrap = document.getElementById('wrap'), cover = document.getElementById('cover');
  const T = window.TIMELINE.steps;
  const deck = mode === 'live' ? window.SUBS : window.PROJ;
  const st = Common.state;
  let shown = null, stage = null;
  function paint(){
    const [bi, si] = T[st.step] || [0, -1];
    const bg = mode === 'live' ? st.liveBg : null;
    let slide = null, key;
    if (mode === 'live') {
      slide = (si >= 0 && !st.liveHide) ? deck.slides[si] : null;
      key = 'L' + (slide ? si : 'x') + bg;
    } else { slide = deck.slides[bi]; key = 'P' + bi; }
    if (key !== shown) {
      shown = key;
      if (slide) stage = Render.render(wrap, deck, slide, { bg, interactive: mode === 'proj', shrinkAll: mode === 'live', skin: mode === 'live', clampBottom: mode === 'proj' });
      else { wrap.innerHTML = ''; stage = null; }
      if (mode === 'live') document.body.style.background = st.liveBg;
      layout();
    }
    cover.style.display = (mode === 'proj' && st.black) ? 'block' : 'none';
  }
  function layout(){ if (stage) Common.scaleStage(wrap, stage); }
  window.addEventListener('resize', layout);
  if (Common.ch) {
    Common.ch.onmessage = e => { if (e.data.t === 'state') { Object.assign(st, e.data.s); paint(); } };
    Common.ch.postMessage({ t: 'hello', who: mode });
  }
  const cmd = (c, v) => Common.ch && Common.ch.postMessage({ t: 'cmd', c, v });
  document.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(k)) { cmd('next'); e.preventDefault(); }
    else if (['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)) { cmd('prev'); e.preventDefault(); }
    else if (k === 'Home') cmd('first');
    else if (k === 'End') cmd('last');
    else if (k === 'b' || k === 'B' || k === '.') cmd('black');
    else if (k === 'l' || k === 'L') cmd('liveHide');
    else if (k === 'f' || k === 'F' || k === 'F11') { e.preventDefault(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
  });
  wrap.addEventListener('click', e => {
    const l = e.target.closest('.lnk');
    if (l && mode === 'proj') cmd('goSlide', +l.dataset.go);
    else if (mode === 'proj' && e.button === 0) cmd('next');
  });
  wrap.addEventListener('contextmenu', e => { e.preventDefault(); cmd('prev'); });
  paint();
}
