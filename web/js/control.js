(function(){
  const $ = id => document.getElementById(id);
  const TL = window.TIMELINE, T = TL.steps, N = T.length;
  const st = Common.state;
  const saved = JSON.parse(localStorage.getItem('psalmodie') || '{}');
  if (saved.step < N) st.step = saved.step || 0;
  if (saved.liveBg) st.liveBg = saved.liveBg;
  $('bgc').value = st.liveBg;
  const api = window.electronAPI;

  /* ---- sections */
  const chapters = TL.chapters;
  function curChapter(){
    let c = null;
    for (const ch of chapters) { if (ch.s <= st.step) c = ch; else break; }
    return c;
  }
  const list = $('list');
  const FR = /^(cantiques?|psalie|pour|le|la|les|du|de|des|et|hos|commentaires?|interpr[ée]tations?|partie|th[ée]otokies?|conclusions?|doxologies?|explication|commémoration|introduction|adam|watos|tables|matières|mati[èe]res|saints?|saint|sainte|trinité|jeunes|marc|georges|vierge|marie|dieu|dit|moïse|david|chantez|avec|ô|fille|je|loue|tes|compassions|ouvriers|des|mercorios|mina|samuel|confesseur|michel|archange|raphaël|philopatir|noir|maxime|dom[ée]tien|antoine|pichoï|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|mois|kiahk|1[èe]re|2nde|3[èe]me|4[èe]me|5[èe]me|6[èe]me|7[èe]me|8[èe]me|9[èe]me|1er|2nd|[0-9]+|semaine|interpr[ée]tation|tout|c[œo]eur|nous|suivons|levons-nous|lobsh|jours|prières|introduction|théotokie|mois|mais|à|en|au|aux|un|une|1ère|2nde)$/i;
  const COP = /[`;<}\]¡:@¢]/;
  function copTitle(n){
    const esc = t => t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
    return n.split(/(\s*[–-]\s+|[–]\s*)/).map(seg => {
      if (/^\s*[–-]\s*$/.test(seg)) return esc(seg);
      const toks = seg.split(/(\s+)/);
      const words = toks.filter(t => t.trim());
      const hasFr = words.some(w => FR.test(w.replace(/[«»()(),.]/g,'')) || /[éèêàôçïœ«»]|[\u0600-\u06FF]/.test(w));
      if (!hasFr && words.length && !words.some(w => /[\u0600-\u06FF]/.test(w))) return '<span class="cop">' + esc(seg) + '</span>';
      return toks.map(t => (t.trim() && COP.test(t) && !/[\u0600-\u06FF]/.test(t)) ? '<span class="cop">' + esc(t) + '</span>' : esc(t)).join('');
    }).join('');
  }
  function fillChapters(){
    list.innerHTML = '';
    chapters.forEach((c, i) => {
      const d = document.createElement('div'); d.className = 'it'; d.dataset.i = i;
      d.innerHTML = '<span>' + copTitle(c.n) + '</span><small>diapo ' + (c.sl + 1) + '</small>';
      d.onclick = () => go(c.s);
      list.appendChild(d);
    });
  }
  function markChapter(){
    const c = curChapter();
    list.querySelectorAll('.it').forEach(el => el.classList.toggle('cur', c && chapters[+el.dataset.i] === c));
    const cur = list.querySelector('.cur'); if (cur && !$('q').value) cur.scrollIntoView({ block: 'nearest' });
  }
  /* ---- recherche */
  const norm = s => s.normalize('NFD').replace(/[̀-ًͯ-ٟ]/g, '').toLowerCase();
  let idx = null;
  $('q').addEventListener('input', () => {
    const q = norm($('q').value.trim());
    if (!q) { fillChapters(); markChapter(); return; }
    if (!idx) idx = window.SEARCH.map(norm);
    list.innerHTML = '';
    let n = 0;
    for (let i = 0; i < idx.length && n < 80; i++) {
      if (idx[i].includes(q)) {
        n++;
        const d = document.createElement('div'); d.className = 'it';
        d.innerHTML = '<span>' + (i + 1) + '</span><small>' + window.SEARCH[i].slice(0, 90).replace(/</g,'&lt;') + '</small>';
        d.onclick = () => go(i); list.appendChild(d);
      }
    }
    if (!n) list.innerHTML = '<div class="it"><small>Aucun résultat</small></div>';
  });

  /* ---- aperçus */
  const pvP = $('pvP'), pvL = $('pvL'), pvN = $('pvN');
  let kP = null, kL = null, kN = null, stP, stL, stN;
  function paintPreviews(){
    const [bi, si] = T[st.step];
    if (kP !== bi) { kP = bi; stP = Render.render(pvP, window.PROJ, window.PROJ.slides[bi], { clampBottom: true }); }
    Common.scaleStage(pvP, stP);
    const key = si + '|' + st.liveBg;
    if (kL !== key) { kL = key; pvL.style.background = st.liveBg;
      stL = si >= 0 ? Render.render(pvL, window.SUBS, window.SUBS.slides[si], { bg: st.liveBg, shrinkAll: true, skin: true }) : (pvL.innerHTML = '', null); }
    if (stL) Common.scaleStage(pvL, stL);
    pvL.style.opacity = st.liveHide ? .25 : 1;
    pvP.style.opacity = st.black ? .25 : 1;
    const nxt = T[Math.min(N - 1, st.step + 1)];
    if (kN !== nxt[0]) { kN = nxt[0]; stN = Render.render(pvN, window.PROJ, window.PROJ.slides[nxt[0]], { clampBottom: true }); }
    Common.scaleStage(pvN, stN);
  }
  /* ---- état */
  function broadcast(){
    localStorage.setItem('psalmodie', JSON.stringify({ step: st.step, liveBg: st.liveBg }));
    Common.ch && Common.ch.postMessage({ t: 'state', s: st });
    ui();
  }
  function ui(){
    const c = curChapter();
    $('pos').textContent = 'Étape ' + (st.step + 1) + ' / ' + N + ' · diapo ' + (T[st.step][0] + 1);
    $('sec').textContent = c ? c.n : '';
    $('gn').placeholder = T[st.step][0] + 1;
    $('bBlack').classList.toggle('on', st.black);
    $('bHide').classList.toggle('on', st.liveHide);
    $('pvInfo').textContent = 'diapo ' + (T[st.step][0] + 1);
    $('lvInfo').textContent = T[st.step][1] < 0 ? 'aucun sous-titre ici' : '';
    markChapter(); paintPreviews();
  }
  function go(s){ st.step = Math.max(0, Math.min(N - 1, s)); broadcast(); }
  function goSlide(n){
    const s = T.findIndex(x => x[0] === n);
    if (s >= 0) go(s);
  }
  const cmds = {
    next: () => go(st.step + 1), prev: () => go(st.step - 1),
    first: () => go(0), last: () => go(N - 1),
    black: () => { st.black = !st.black; broadcast(); },
    liveHide: () => { st.liveHide = !st.liveHide; broadcast(); },
  };
  function onCmd(c, v){ if (c === 'goSlide') goSlide(v); else if (cmds[c]) cmds[c](); }
  if (Common.ch) Common.ch.onmessage = e => {
    if (e.data.t === 'hello') Common.ch.postMessage({ t: 'state', s: st });
    else if (e.data.t === 'cmd') onCmd(e.data.c, e.data.v);
  };
  $('bNext').onclick = cmds.next; $('bPrev').onclick = cmds.prev;
  $('bBlack').onclick = cmds.black; $('bHide').onclick = cmds.liveHide;
  $('bGo').onclick = () => { const n = +$('gn').value; if (n) goSlide(n - 1); $('gn').value = ''; };
  $('gn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('bGo').click(); });
  $('q').addEventListener('keydown', e => e.stopPropagation());
  $('bgc').oninput = () => { st.liveBg = $('bgc').value; broadcast(); };
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.key;
    if (['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(k)) { cmds.next(); e.preventDefault(); }
    else if (['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)) { cmds.prev(); e.preventDefault(); }
    else if (k === 'Home') cmds.first(); else if (k === 'End') cmds.last();
    else if (k === 'b' || k === 'B' || k === '.') cmds.black();
    else if (k === 'l' || k === 'L') cmds.liveHide();
  });
  window.addEventListener('resize', paintPreviews);

  /* ---- fenêtres de diffusion */
  async function setupDisplays(){
    const selP = $('dP'), selL = $('dL');
    if (api) {
      const ds = await api.displays();
      for (const sel of [selP, selL]) {
        sel.innerHTML = ds.map(d => '<option value="' + d.id + '">' + d.label + '</option>').join('');
      }
      const ext = ds.find(d => !d.primary);
      if (ext) { selP.value = ext.id; }
      $('envInfo').textContent = 'Application bureau : la projection s’ouvre en plein écran sur l’écran choisi.';
    } else {
      selP.parentElement.style.display = selL.parentElement.style.display = 'none';
      $('envInfo').textContent = 'Mode navigateur : après ouverture, glissez la fenêtre projection sur le projecteur puis appuyez sur F.';
    }
  }
  function openView(m, sel){
    if (api) api.openView({ m, display: +sel.value, fullscreen: m === 'proj' || $('fsLive').checked });
    else window.open('view.html?m=' + m, 'psalmodie_' + m, 'popup=yes,width=1280,height=720');
  }
  $('oP').onclick = () => openView('proj', $('dP'));
  $('oL').onclick = () => openView('live', $('dL'));
  fillChapters(); setupDisplays(); broadcast();
})();
