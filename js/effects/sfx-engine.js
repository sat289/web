window.STSFX = (function () {
  let ctx = null, enabled = false, volume = 0.22;
  const P = { click:{f:520,d:0.045,t:'sine'}, menuOpen:{f:420,d:0.07,t:'triangle'}, menuClose:{f:340,d:0.06,t:'triangle'}, aiSend:{f:620,d:0.06,t:'sine'}, aiReply:{f:780,d:0.09,t:'sine'}, success:{f:880,d:0.12,t:'sine'}, warning:{f:320,d:0.12,t:'triangle'}, error:{f:220,d:0.14,t:'sawtooth'}, notify:{f:700,d:0.08,t:'sine'}, transition:{f:480,d:0.05,t:'sine'} };
  function play(name = 'click') {
    if (!enabled) return; const p = P[name] || P.click;
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume(); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = p.t; o.frequency.setValueAtTime(p.f, ctx.currentTime); g.gain.setValueAtTime(Math.min(volume, 0.35) * 0.18, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + p.d); o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + p.d); } catch (_) {}
  }
  document.addEventListener('click', (e) => { if (enabled && e.target.closest('.btn,.st-icon-btn')) play('click'); });
  return { play, enable: () => { enabled = true; play('success'); return true; }, disable: () => { enabled = false; return false; }, toggle: () => enabled ? (enabled = false) : (enabled = true, play('success'), true), setVolume: v => { volume = Math.max(0, Math.min(1, Number(v) || 0.22)); }, isEnabled: () => enabled };
})();
