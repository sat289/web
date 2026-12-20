window.STConsent = (function () {
  const KEY = 'sttw_consent_v1';
  const DEF = { essential: true, analytics: false, advertising: false, personalization: false, updatedAt: null };
  const listeners = [];
  const get = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}'), essential: true }; } catch (_) { return { ...DEF }; } };
  const hasDecided = () => !!localStorage.getItem(KEY);
  function set(p) {
    const next = { essential: true, analytics: !!p.analytics, advertising: !!p.advertising, personalization: !!p.personalization, updatedAt: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(next));
    listeners.forEach(fn => { try { fn(next); } catch (_) {} });
    document.getElementById('stConsentBanner')?.remove();
    document.getElementById('stConsentModal')?.classList.remove('open');
    return next;
  }
  function openModal() {
    let m = document.getElementById('stConsentModal'); const c = get();
    if (!m) {
      m = document.createElement('div'); m.id = 'stConsentModal'; m.className = 'st-modal-backdrop';
      m.innerHTML = `<div class="st-modal" role="dialog" aria-modal="true" aria-labelledby="stConsentTitle"><div class="st-modal-head"><h3 id="stConsentTitle" style="margin:0">Manage Privacy Preferences</h3><button type="button" class="st-icon-btn" id="stConsentClose" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><p class="muted" style="font-size:0.86rem">Non-essential categories stay off until you allow them.</p><div class="field"><label><input type="checkbox" checked disabled> Essential Storage (Always Active)</label></div><div class="field"><label><input type="checkbox" id="cAnalytics"> Analytics (when configured)</label></div><div class="field"><label><input type="checkbox" id="cAdvertising"> Advertising (when approved & configured)</label></div><div class="field"><label><input type="checkbox" id="cPersonalization"> Personalization</label></div><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button type="button" class="btn btn-sm" id="stConsentRejectModal">Reject Non-Essential</button><button type="button" class="btn btn-sm btn-primary" id="stConsentSaveModal">Save Preferences</button></div></div>`;
      document.body.appendChild(m);
      document.getElementById('stConsentClose').onclick = () => m.classList.remove('open');
      document.getElementById('stConsentRejectModal').onclick = () => set({ analytics: false, advertising: false, personalization: false });
      document.getElementById('stConsentSaveModal').onclick = () => set({ analytics: document.getElementById('cAnalytics').checked, advertising: document.getElementById('cAdvertising').checked, personalization: document.getElementById('cPersonalization').checked });
    }
    document.getElementById('cAnalytics').checked = c.analytics; document.getElementById('cAdvertising').checked = c.advertising; document.getElementById('cPersonalization').checked = c.personalization;
    m.classList.add('open');
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (hasDecided() || document.getElementById('stConsentBanner')) return;
    const b = document.createElement('aside'); b.id = 'stConsentBanner'; b.className = 'st-consent-banner'; b.setAttribute('role', 'dialog');
    b.innerHTML = `<div style="flex:1;min-width:220px"><strong>Your Privacy Choices</strong><p style="margin:4px 0 0;font-size:0.84rem">Essential storage runs the site. Optional Analytics, Advertising, and Personalization stay off unless you opt in. <a href="cookie-policy.html" style="color:var(--st-cyan);text-decoration:underline">Cookie Policy</a></p></div><div class="st-consent-actions"><button type="button" class="btn btn-sm" id="stConsentReject">Reject Non-Essential</button><button type="button" class="btn btn-sm" id="stConsentManage">Manage Preferences</button><button type="button" class="btn btn-sm btn-primary" id="stConsentAccept">Accept All</button></div>`;
    document.body.appendChild(b);
    document.getElementById('stConsentAccept').onclick = () => set({ analytics: true, advertising: true, personalization: true });
    document.getElementById('stConsentReject').onclick = () => set({ analytics: false, advertising: false, personalization: false });
    document.getElementById('stConsentManage').onclick = openModal;
  });
  return { get, set, hasDecided, onChange: (fn) => listeners.push(fn), openModal };
})();
