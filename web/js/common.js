(function(){
  const ch = ('BroadcastChannel' in window) ? new BroadcastChannel('psalmodie-kiahk') : null;
  const state = { step: 0, black: false, liveHide: false, liveBg: '#008c01', menu: false };
  function scaleStage(host, stage){
    const w = host.clientWidth, h = host.clientHeight;
    const s = Math.min(w/1280, h/720);
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = ((w - 1280*s)/2) + 'px';
    stage.style.top = ((h - 720*s)/2) + 'px';
  }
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
  function shade(hex, f){
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    const n = parseInt(m[1], 16);
    const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  window.Common = { ch, state, scaleStage, copTitle, shade };
})();
