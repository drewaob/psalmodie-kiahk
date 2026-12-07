/* Moteur de rendu des diapos (positions, polices, tailles reprises du PPTX d'origine) */
(function () {
  const EMU = 9525;                 // 1 px = 9525 EMU  (diapo = 1280 x 720 px)
  const PT = 12700 / 9525;          // 1 pt = 1.3333 px
  const FONT_FALLBACK = {
    'Book Antiqua': "'Book Antiqua','Palatino Linotype',Palatino,'URW Palladio L','TeX Gyre Pagella',Georgia,serif",
    'Calibri': "Calibri,Carlito,'Segoe UI',Arial,sans-serif",
    'Aharoni': "Aharoni,Arial,sans-serif",
    'Arial': "Arial,'Liberation Sans',Helvetica,sans-serif",
  };
  const DEFAULT_FONT = "Aptos,Calibri,Carlito,'Segoe UI',Arial,sans-serif";
  const ARABIC_FALLBACK = ",'Traditional Arabic','Segoe UI','Arial','Noto Naskh Arabic','Noto Sans Arabic',Tahoma,sans-serif";

  function fam(f) {
    if (!f) return DEFAULT_FONT + ARABIC_FALLBACK;
    return (FONT_FALLBACK[f] || ("'" + f + "'," + DEFAULT_FONT)) + ARABIC_FALLBACK;
  }
  function px(e) { return (e / EMU) + 'px'; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  const ALIGN = { l: 'left', r: 'right', ctr: 'center', just: 'justify', dist: 'justify' };

  function shade(hex, f){
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    const n = parseInt(m[1], 16);
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
  }
  function runsHTML(p, shape, k, cfg) {
    let h = '';
    const runs = [];
    for (const r of p.r) {
      if (cfg.skin && !r.go && (!r.f || !/Shenouda|Avva|Coptic/.test(r.f)) && !/[\u0600-\u06FF]/.test(r.t) && /[`<}\]¡]|(^|\s)[:;][A-Za-z]/.test(r.t)) {
        const toks = r.t.split(/(\s+)/); const isC = toks.map(t => /[`<}\]¡]|^[:;][A-Za-z]/.test(t));
        toks.forEach((t, i) => { if (!isC[i] && t.trim() && /[A-Za-z]/.test(t) && i > 1 && i < toks.length - 2 && isC[i - 2] && isC[i + 2]) isC[i] = true; });
        let cur = '', curC = null;
        const flush = () => { if (cur) runs.push(Object.assign({}, r, { t: cur, f: curC ? 'CS Avva Shenouda' : r.f })); cur = ''; };
        toks.forEach((t, i) => { const c = t.trim() ? isC[i] : (curC === null ? false : curC && i + 1 < toks.length && isC[i + 1]); if (curC !== null && c !== curC) flush(); curC = c; cur += t; });
        flush(); continue;
      }
      if (cfg.skin && r.f && /Shenouda/.test(r.f) && r.t.length > 1 && r.t[0] === '%') {
        runs.push(Object.assign({}, r, { t: '%', f: 'Avva_Marcos' }), Object.assign({}, r, { t: r.t.slice(1) }));
      } else runs.push(r);
    }
    for (const r of runs) {
      let sz = (r.sz || p.esz || cfg.defSz) * k * PT;
      let family = fam(r.f), bold = r.b, color = r.c;
      if (cfg.skin) {
        const isAr = /[\u0600-\u06FF]/.test(r.t);
        const isCop = r.f && /Shenouda|Avva|Coptic/.test(r.f);
        if (isAr) { family = "'Amiri','Traditional Arabic','Noto Naskh Arabic','Segoe UI',Arial,serif"; bold = true; sz *= 1.12; }
        else if (!isCop && r.t.trim() && !r.c) { family = "'Playfair Display','Book Antiqua','Palatino Linotype',Georgia,serif"; bold = true; }
        if (!color) color = '#14171c';
      }
      if (cfg.skin && color === '#25f10d') color = shade(cfg.bg || '#008c01', 0.86);
      let st = 'font-size:' + sz.toFixed(2) + 'px;font-family:' + family + ';';
      if (bold) st += 'font-weight:700;';
      if (r.i) st += 'font-style:italic;';
      if (color) st += 'color:' + color + ';';
      if (r.u || r.go !== undefined) st += 'text-decoration:underline;';
      const attrs = r.go !== undefined ? ' class="lnk" data-go="' + r.go + '"' : '';
      h += '<span' + attrs + ' style="' + st + '" data-sz="' + (r.sz || p.esz || cfg.defSz) + '">' + esc(r.t).replace(/\n/g, '<br>') + '</span>';
    }
    return h;
  }

  function textHTML(t, shape, cfg) {
    const k = t.sc || 1;
    const lnRed = t.lr || 0;
    let h = '';
    t.p.forEach((p, idx) => {
      let ln = p.ln || (shape.ph ? 0.9 : 1);
      ln = Math.max(0.5, ln - lnRed);
      const arText = p.r.some(x => /[\u0600-\u06FF]/.test(x.t));
      const hasAr = p.rtl || p.r.some(x => /[\u0600-\u06FF]/.test(x.t));
      let st = 'text-align:' + (ALIGN[p.al] || (p.rtl && arText ? 'right' : 'left')) + ';';
      st += 'direction:' + (p.rtl && arText ? 'rtl' : 'ltr') + ';';
      st += 'line-height:' + Math.max(ln * 1.2, hasAr ? 1.42 : 0).toFixed(3) + ';';
      if (p.sb && idx > 0) st += 'margin-top:' + (p.sb * PT).toFixed(1) + 'px;';
      if (p.sa) st += 'margin-bottom:' + (p.sa * PT).toFixed(1) + 'px;';
      if (!p.r.length || p.r.every(r => r.t === '')) {
        const sz = (p.esz || cfg.defSz) * k * PT;
        h += '<div class="pp" style="' + st + 'min-height:' + (sz * ln * 1.2).toFixed(1) + 'px"><span style="font-size:' + sz.toFixed(1) + 'px">&#8203;</span></div>';
      } else {
        h += '<div class="pp" style="' + st + '">' + runsHTML(p, shape, k, cfg) + '</div>';
      }
    });
    return h;
  }

  function shapeEl(shape, cfg) {
    const d = document.createElement('div');
    d.className = 'sh';
    const g = shape.g;
    let st = 'left:' + px(g[0]) + ';top:' + px(g[1]) + ';width:' + px(g[2]) + ';height:' + px(g[3]) + ';';
    if (shape.fill) st += 'background:' + shape.fill + ';';
    if (shape.ln) st += 'border:' + Math.max(1, shape.ln[1] / EMU).toFixed(1) + 'px solid ' + shape.ln[0] + ';';
    if (shape.geom === 'ellipse') st += 'border-radius:50%;';
    if (shape.geom === 'roundRect') st += 'border-radius:12px;';
    d.style.cssText = st;
    if (shape.go !== undefined) { d.classList.add('lnk'); d.dataset.go = shape.go; }
    if (shape.img) {
      let src = shape.img;
      if (shape.crop && (shape.crop[0] || shape.crop[1] || shape.crop[2] || shape.crop[3])) {
        const [l, t, r, b] = shape.crop.map(v => v / 100000);
        const w = 1 - l - r, h = 1 - t - b;
        d.style.overflow = 'hidden';
        d.innerHTML = '<img src="' + src + '" draggable="false" style="position:absolute;width:' + (100 / w).toFixed(3) + '%;height:' + (100 / h).toFixed(3) + '%;left:' + (-l / w * 100).toFixed(3) + '%;top:' + (-t / h * 100).toFixed(3) + '%">';
      } else {
        d.innerHTML = '<img src="' + src + '" draggable="false" style="width:100%;height:100%">';
      }
      return d;
    }
    if (shape.tbl) { d.appendChild(tableEl(shape, cfg)); return d; }
    const t = shape.t;
    if (t) {
      d.classList.add('tb');
      const ins = t.ins;
      const anchor = t.anchor === 'ctr' ? 'center' : t.anchor === 'b' ? 'flex-end' : 'flex-start';
      d.style.justifyContent = anchor;
      d.style.padding = ins.map(v => (v / EMU).toFixed(1) + 'px').join(' ');
      if (t.wrap === 'none') d.style.whiteSpace = 'nowrap';
      const cfg2 = Object.assign({}, cfg, { defSz: 18 });
      const inner = document.createElement('div');
      inner.className = 'tx';
      inner.innerHTML = textHTML(t, shape, cfg2);
      inner.style.color = cfg.color || '#000';
      d.appendChild(inner);
      if (t.fit === 'norm' || t.shrink || cfg.shrinkAll && shape.ph) d.dataset.fit = '1';
      else if (t.fit === 'shape' && g[1] < 6300000 && cfg.clampBottom) d.dataset.fit = 'b';
      if (cfg.skin && !shape.ph && g[1] < 5000000) { d.dataset.fit = '1'; d.dataset.maxb = (5060000 / EMU).toFixed(1); }
    }
    return d;
  }

  function tableEl(shape, cfg) {
    const tb = shape.tbl;
    const el = document.createElement('table');
    el.className = 'tbl';
    el.style.width = px(tb.cols.reduce((a, b) => a + b, 0));
    let h = '<colgroup>' + tb.cols.map(w => '<col style="width:' + px(w) + '">').join('') + '</colgroup>';
    for (const row of tb.rows) {
      h += '<tr style="height:' + px(row.h) + '">';
      for (const c of row.c) {
        if (c.hm) continue;
        const mar = c.mar || {};
        const pad = [mar.t ?? 45720, mar.r ?? 91440, mar.b ?? 45720, mar.l ?? 91440].map(v => (v / EMU).toFixed(1) + 'px').join(' ');
        let st = 'padding:' + pad + ';vertical-align:' + (c.anchor === 'ctr' ? 'middle' : c.anchor === 'b' ? 'bottom' : 'top') + ';';
        if (c.fill) st += 'background:' + c.fill + ';';
        h += '<td' + (c.span ? ' colspan="' + c.span + '"' : '') + ' style="' + st + '">' +
          (c.t ? textHTML(c.t, { }, { defSz: 18 }) : '') + '</td>';
      }
      h += '</tr>';
    }
    el.innerHTML = h;
    el.style.color = cfg.color || '#000';
    return el;
  }

  function fitTables(root) {
    root.querySelectorAll('.tbl').forEach(tb => {
      const holder = tb.parentElement;
      const top = parseFloat(holder.style.top) || 0;
      const declared = parseFloat(holder.style.height) || 0;
      const limit = Math.max(692 - top, declared) + 2;   // hauteur d'origine du tableau, sinon au-dessus du bandeau rouge
      const spans = tb.querySelectorAll('span[data-sz]');
      const base = [...spans].map(s => parseFloat(s.style.fontSize));
      let k = 1, guard = 0;
      while (tb.offsetHeight > limit && k > 0.3 && guard++ < 40) {
        k *= 0.94;
        spans.forEach((s, i) => { s.style.fontSize = (base[i] * k).toFixed(2) + 'px'; });
      }
    });
  }
  function fitShapes(root) {
    fitTables(root);
    root.querySelectorAll('.tb[data-fit]').forEach(box => {
      const inner = box.firstElementChild;
      const cs = getComputedStyle(box);
      let avail = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (box.dataset.fit === 'b') avail = 690 - (parseFloat(box.style.top) || 0) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (box.dataset.maxb) avail = Math.min(avail, parseFloat(box.dataset.maxb) - (parseFloat(box.style.top) || 0) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
      if (avail <= 0) return;
      let k = 1;
      let guard = 0;
      const spans = inner.querySelectorAll('span[data-sz]');
      const base = [...spans].map(s => parseFloat(s.style.fontSize));
      const kmin = box.dataset.fit === 'b' ? 0.82 : 0.3;
      while (inner.offsetHeight > avail + 1 && k > kmin && guard++ < 40) {
        k *= 0.94;
        spans.forEach((s, i) => { s.style.fontSize = (base[i] * k).toFixed(2) + 'px'; });
      }
    });
  }

  /* Dessine une diapo dans `host` (div). deck = {w,h,layouts}, slide = objet diapo */
  function renderBase(host, deck, slide, cfg) {
    cfg = cfg || {};
    host.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'stage';
    stage.style.background = cfg.bg || slide.bg || '#000';
    if (slide && cfg.skin && /slideLayout[14]\.xml/.test(slide.lay || '')) {
      const emp = x => !(x.t && x.t.p.some(p => p.r.some(r => r.t.trim())));
      const cols = slide.sh.filter(x => x.t && x.g[2] < 4400000 && x.g[0] > 1500000 && x.g[1] > 5000000).sort((a, b) => a.g[0] - b.g[0]);
      const ne = cols.filter(x => !emp(x));
      if ((cols.length === 3 || cols.length === 2) && ne.length === 1) {
        slide = Object.assign({}, slide, { one: true, sh: slide.sh.filter(x => cols.indexOf(x) < 0 || x === ne[0]).map(x => x === ne[0] ? Object.assign({}, x, { g: [1748234, x.g[1], 8530771 - 160000, x.g[3]] }) : x) });
      } else if (cols.length === 3 && ne.length === 2) {
        const keep = ne;
        const L = 1668234, W = 8690771, hw = W / 2 - 160000;
        slide = Object.assign({}, slide, { two: true, sh: slide.sh.filter(x => cols.indexOf(x) < 0 || keep.indexOf(x) >= 0).map(x => {
          const i = keep.indexOf(x); if (i < 0) return x;
          return Object.assign({}, x, { g: [L + 80000 + i * (W / 2 + 80000), x.g[1], hw, x.g[3]] });
        }) });
      }
    }
    const isJump = x => x.go !== undefined && x.t && x.t.p[0] && /^Sauter/.test(x.t.p[0].r.map(r => r.t).join(''));
    if (slide && !cfg.skin && slide.sh.some(isJump)) {
      const jumps = slide.sh.filter(isJump).sort((m, n) => n.g[0] - m.g[0]);
      const place = new Map(); let right = 11704356;
      jumps.forEach(x => {
        const runs = x.t.p[0].r.map(r => Object.assign({}, r)); runs[0] = Object.assign({}, runs[0], { t: runs[0].t.replace(/^Sauter vers\s*:\s*/, '') });
        const rr = runs.filter(r => r.t.trim()).map(r => Object.assign(r, { sz: 16, b: true, c: '#ffffff', f: r.f && /Shenouda|Avva|Coptic/.test(r.f) ? r.f : 'Book Antiqua' }));
        const w = Math.max(1100000, rr.reduce((n, r) => n + r.t.length, 0) * 165000 + 500000);
        place.set(x, Object.assign({}, x, { fill: '#4f81bd', g: [right - w, 5943600, w, 410344],
          t: Object.assign({}, x.t, { anchor: 'ctr', fit: null, p: [{ al: 'ctr', r: rr }] }) }));
        right -= w + 120000;
      });
      slide = Object.assign({}, slide, { sh: slide.sh.map(x => place.get(x) || x) });
    }
    if (slide) {
      const lay = (deck.layouts && deck.layouts[slide.lay]) || [];
      const bs = cfg._bs || 1, BOT = 6770000;
      const grow = g => (bs === 1 || g[1] < 5000000 || g[1] + g[3] > BOT + 100000) ? g : [g[0], BOT - (BOT - g[1]) * bs, g[2], g[3] * bs];
      for (const s0 of lay) {
        const s = bs === 1 ? s0 : Object.assign({}, s0, { g: grow(s0.g) });
        if (cfg.skin) {
          const el = shapeEl(Object.assign({}, s, { fill: '#f7f3e8' }), cfg);
          el.classList.add('skinbar'); stage.appendChild(el);
          const g = s.g, two = slide.two || /slideLayout4/.test(slide.lay);
          const xs = slide.one ? [] : two ? [6095000] : [4584058, 7436114];
          for (const x of xs) {
            const d = document.createElement('div'); d.className = 'divider';
            d.style.left = (x / EMU) + 'px'; d.style.top = ((g[1] + g[3] * 0.16) / EMU) + 'px'; d.style.height = (g[3] * 0.68 / EMU) + 'px';
            stage.appendChild(d);
          }
        } else stage.appendChild(shapeEl(s, cfg));
      }
      for (const s0 of slide.sh) {
        const s = bs === 1 ? s0 : Object.assign({}, s0, { g: grow(s0.g) });
        const sc = Object.assign({}, cfg);
        stage.appendChild(shapeEl(s, sc));
      }
    }
    host.appendChild(stage);
    if (!cfg.interactive) stage.classList.add('static');
    fitShapes(stage);
    return stage;
  }

  /* live : agrandit le cadre vers le haut quand le texte est trop long (sinon police minuscule) */
  function render(host, deck, slide, cfg) {
    cfg = cfg || {};
    if (!cfg.skin || !slide || !/slideLayout/.test(slide.lay || '')) return renderBase(host, deck, slide, cfg);
    let stage = null;
    for (const bs of [1]) {
      stage = renderBase(host, deck, slide, Object.assign({}, cfg, { _bs: bs }));
      let worst = 1;
      stage.querySelectorAll('.tb[data-fit]').forEach(box => {
        if (box.classList.contains('skinbar') || (parseFloat(box.style.top) || 0) < 520) return;
        box.querySelectorAll('span[data-sz]').forEach(sp => {
          if (sp.textContent.trim().length < 4) return;
          const r = parseFloat(sp.style.fontSize) / ((parseFloat(sp.dataset.sz) || 18) * 1.3333);
          if (r < worst) worst = r;
        });
      });
      if (worst >= 0.7) break;
    }
    return stage;
  }
  window.Render = { render, fitShapes };
})();
