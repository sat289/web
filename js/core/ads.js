window.STAds = (function () {
  async function init() {
    const slots = document.querySelectorAll('[data-ad-slot]'); if (!slots.length) return;
    const cfg = await window.STStore.fetchJSON('data/ads-settings.json', { adsEnabled: false, disallowedPages: [] });
    const page = location.pathname.split('/').pop() || 'index.html';
    const consent = window.STConsent ? window.STConsent.get() : { advertising: false };
    const allowed = cfg.adsEnabled === true && cfg.publisherId && /^ca-pub-[0-9]{10,20}$/.test(cfg.publisherId) && !(cfg.disallowedPages || []).includes(page) && (!cfg.requireAdvertisingConsent || consent.advertising === true);
    slots.forEach(el => {
      el.classList.remove('active'); el.innerHTML = '';
      if (!allowed) return;
      const p = cfg.placements && cfg.placements[el.dataset.adSlot];
      if (!p || !p.enabled || !p.slotId) return;
      el.classList.add('active');
      el.innerHTML = `<div class="muted" style="font-size:0.7rem;margin-bottom:6px">Advertisement</div><ins class="adsbygoogle" style="display:block" data-ad-client="${window.STStore.esc(cfg.publisherId)}" data-ad-slot="${window.STStore.esc(p.slotId)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    });
  }
  document.addEventListener('DOMContentLoaded', () => { init(); if (window.STConsent) window.STConsent.onChange(init); });
  return { init };
})();
