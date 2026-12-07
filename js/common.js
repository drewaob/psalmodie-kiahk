(function(){
  const ch = ('BroadcastChannel' in window) ? new BroadcastChannel('psalmodie-kiahk') : null;
  const state = { step: 0, black: false, liveHide: false, liveBg: '#008c01' };
  function scaleStage(host, stage){
    const w = host.clientWidth, h = host.clientHeight;
    const s = Math.min(w/1280, h/720);
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = ((w - 1280*s)/2) + 'px';
    stage.style.top = ((h - 720*s)/2) + 'px';
  }
  window.Common = { ch, state, scaleStage };
})();
