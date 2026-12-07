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
    paintMenu();
    cover.style.display = (mode === 'proj' && st.black) ? 'block' : 'none';
  }
  let menuEl = null, btnEl = null;
  function paintMenu(){
    if (mode !== 'live') return;
    if (!btnEl) {
      btnEl = document.createElement('button'); btnEl.id = 'menuBtn'; btnEl.textContent = 'Menu';
      btnEl.onclick = () => cmd('menu'); document.body.appendChild(btnEl);
    }
    btnEl.style.display = st.menu ? 'none' : 'block';
    btnEl.style.background = Common.shade(st.liveBg, 0.92); btnEl.style.color = Common.shade(st.liveBg, 0.72);
    if (!st.menu) { if (menuEl) { menuEl.remove(); menuEl = null; } return; }
    if (menuEl) return;
    menuEl = document.createElement('div'); menuEl.id = 'menuLive';
    menuEl.style.background = st.liveBg;
    menuEl.style.setProperty('--card', Common.shade(st.liveBg, 0.92)); menuEl.style.setProperty('--txt', Common.shade(st.liveBg, 0.72)); menuEl.style.setProperty('--hi', Common.shade(st.liveBg, 0.8));
    const cur = (() => { let c = null; for (const ch of window.TIMELINE.chapters) { if (ch.s <= st.step) c = ch; else break; } return c; })();
    let h = '<div class="mh"><h1>Menu de la Psalmodie de Kiahk</h1><button id="menuBack">Retour</button></div><div class="mg">';
    window.TIMELINE.chapters.forEach(ch => {
      h += '<div class="mc' + (ch === cur ? ' cur' : '') + '" data-s="' + ch.s + '"><span>' + Common.copTitle(ch.n) + '</span></div>';
    });
    menuEl.innerHTML = h + '</div>';
    menuEl.addEventListener('click', e => {
      if (e.target.id === 'menuBack') return cmd('menu');
      const c = e.target.closest('.mc'); if (c) cmd('goStep', +c.dataset.s);
    });
    document.body.appendChild(menuEl);
    const cc = menuEl.querySelector('.cur'); if (cc) cc.scrollIntoView({ block: 'center' });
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
    else if (k === 'm' || k === 'M' || (k === 'Escape' && st.menu)) cmd('menu');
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
