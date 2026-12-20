window.STShell = (function () {
  const page = location.pathname.split('/').pop() || 'index.html';
  const GOOGLE_G_SVG = '<svg class="st-google-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.25a12 12 0 0 0 0 10.74l4-3.1z"/><path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.87 8.86 4.75 12 4.75z"/></svg>';

  function toast(message, type = 'info') {
    let s = document.getElementById('stToastStack');
    if (!s) {
      s = document.createElement('div');
      s.id = 'stToastStack';
      s.className = 'st-toast-stack';
      s.setAttribute('aria-live', 'polite');
      document.body.appendChild(s);
    }
    const el = document.createElement('div');
    el.className = 'st-toast ' + type;
    el.textContent = message;
    s.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function applyTheme(t) {
    const mode = t === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem('sttw_theme', mode); } catch (_) {}
    const ic = document.getElementById('stThemeIcon');
    if (ic) ic.className = mode === 'light' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
  }

  function toggleLowPerf() {
    const next = !document.body.classList.contains('low-perf');
    document.body.classList.toggle('low-perf', next);
    try { localStorage.setItem('sttw_low_perf', next ? '1' : '0'); } catch (_) {}
    toast(next ? 'Low-RAM / Low-performance mode enabled.' : 'Standard visual mode restored.');
  }

  function getUserInitial(u) {
    const name = (u && (u.displayName || u.email)) || 'U';
    return name.trim().charAt(0).toUpperCase();
  }

  function getShortName(u) {
    if (!u) return 'Account';
    if (u.displayName && u.displayName.trim()) {
      const first = u.displayName.trim().split(/\s+/)[0];
      return first.length > 12 ? first.slice(0, 11) + '…' : first;
    }
    if (u.email) {
      const part = u.email.split('@')[0];
      return part.length > 12 ? part.slice(0, 11) + '…' : part;
    }
    return 'Account';
  }

  function renderAvatarHTML(u, sizeClass = '') {
    const esc = window.STStore ? window.STStore.esc : (s) => String(s || '');
    const isGoogle = window.STCloud && window.STCloud.isGoogleUser ? window.STCloud.isGoogleUser(u) : false;
    const badge = isGoogle
      ? `<span class="st-google-mini-badge" title="Signed in with Google">${GOOGLE_G_SVG}</span>`
      : '<span class="st-online-dot" title="Signed in"></span>';
    if (u && u.photoURL) {
      return `<span class="st-avatar-wrap ${sizeClass}"><img class="st-avatar-img" src="${esc(u.photoURL)}" alt="${esc(u.displayName || 'Account')}" referrerpolicy="no-referrer">${badge}</span>`;
    }
    return `<span class="st-avatar-wrap ${sizeClass}"><span class="st-avatar-fallback">${esc(getUserInitial(u))}</span>${badge}</span>`;
  }

  function updateAuthUI(u) {
    const esc = window.STStore ? window.STStore.esc : (s) => String(s || '');
    const isGoogle = window.STCloud && window.STCloud.isGoogleUser ? window.STCloud.isGoogleUser(u) : false;

    // 1. Desktop Login / Register buttons & Header User Pill (hidden on small mobile to prevent overlap; mobile uses bottom nav)
    const authBtn = document.getElementById('stAuthNavBtn');
    const ctaBtn = document.getElementById('stCtaNavBtn');
    const userPill = document.getElementById('stHeaderUserPill');
    if (u) {
      if (authBtn) authBtn.style.display = 'none';
      if (ctaBtn) ctaBtn.style.display = 'none';
      if (userPill) {
        userPill.href = 'dashboard.html';
        userPill.className = 'st-user-pill is-logged-in hide-sm';
        userPill.title = isGoogle ? `Signed in with Google as ${u.displayName || u.email}` : `Signed in as ${u.displayName || u.email}`;
        userPill.innerHTML = `${renderAvatarHTML(u, 'st-avatar-sm')}<span class="st-user-pill-name">${esc(getShortName(u))}</span>`;
      }
    } else {
      if (authBtn) { authBtn.style.display = ''; authBtn.href = 'login.html'; authBtn.textContent = 'Login'; }
      if (ctaBtn) { ctaBtn.style.display = ''; ctaBtn.href = 'register.html'; ctaBtn.textContent = 'Get Started'; }
      if (userPill) {
        userPill.className = 'st-user-pill is-guest hide-sm';
        userPill.innerHTML = '';
      }
    }

    // 2. Mobile Bottom Navigation Account Button (always shows Google account logo when logged in)
    const bottomAcc = document.getElementById('stBottomAccountBtn');
    if (bottomAcc) {
      if (u) {
        bottomAcc.href = 'dashboard.html';
        bottomAcc.classList.add('is-logged-in');
        bottomAcc.innerHTML = `${renderAvatarHTML(u, 'st-avatar-bottom')}<span>${esc(getShortName(u))}</span>`;
        if (page === 'dashboard.html' || page === 'profile.html') bottomAcc.setAttribute('aria-current', 'page');
        else bottomAcc.removeAttribute('aria-current');
      } else {
        bottomAcc.href = 'login.html';
        bottomAcc.classList.remove('is-logged-in');
        bottomAcc.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Login</span>';
        if (page === 'login.html' || page === 'register.html') bottomAcc.setAttribute('aria-current', 'page');
        else bottomAcc.removeAttribute('aria-current');
      }
    }

    // 3. Mobile Slide-Out Drawer Account Section
    const drawerAuth = document.getElementById('stDrawerAuthBox');
    if (drawerAuth) {
      if (u) {
        drawerAuth.innerHTML = `
          <div class="st-drawer-user">
            ${renderAvatarHTML(u, 'st-avatar-md')}
            <div class="st-drawer-user-info">
              <strong>${esc(u.displayName || 'ST Member')}</strong>
              <small>${esc(u.email || '')}</small>
              <span class="st-auth-status-chip">${isGoogle ? GOOGLE_G_SVG + ' Signed in with Google' : '<i class="fa-solid fa-circle-check"></i> Signed in'}</span>
            </div>
          </div>
          <a href="dashboard.html"><i class="fa-solid fa-gauge-high" style="width:18px"></i> Dashboard</a>
          <a href="profile.html"><i class="fa-solid fa-user-pen" style="width:18px"></i> Edit Profile</a>
          <button type="button" class="btn btn-sm btn-danger" id="stDrawerSignOutBtn" style="margin-top:4px;width:100%"><i class="fa-solid fa-right-from-bracket"></i> Sign Out</button>
        `;
        const so = document.getElementById('stDrawerSignOutBtn');
        if (so) so.onclick = () => window.STCloud.signOut().then(() => { toast('Signed out successfully.', 'info'); location.href = 'login.html'; });
      } else {
        drawerAuth.innerHTML = `
          <a href="login.html"><i class="fa-solid fa-right-to-bracket" style="width:18px"></i> Login</a>
          <a href="register.html"><i class="fa-solid fa-user-plus" style="width:18px"></i> Create Account</a>
        `;
      }
    }
  }

  async function renderShell() {
    const savedTheme = localStorage.getItem('sttw_theme') || 'dark';
    applyTheme(savedTheme);
    if (localStorage.getItem('sttw_low_perf') === '1') document.body.classList.add('low-perf');

    try {
      const welcome = sessionStorage.getItem('sttw_welcome_toast');
      if (welcome) {
        sessionStorage.removeItem('sttw_welcome_toast');
        setTimeout(() => toast(welcome, 'success'), 220);
      }
    } catch (_) {}

    const settings = await window.STStore.fetchJSON('data/site-settings.json', {});
    const navData = await window.STStore.fetchJSON('data/navigation.json', { header: [], footer: {} });
    const hh = document.querySelector('[data-st-header]');
    if (hh) {
      const notice = settings.noticeBanner && settings.noticeBanner.enabled ? `<div class="st-notice-bar"><span>${window.STStore.esc(settings.noticeBanner.text)}</span>${settings.noticeBanner.linkUrl ? `<a href="${window.STStore.esc(settings.noticeBanner.linkUrl)}">${window.STStore.esc(settings.noticeBanner.linkText || 'Learn more')}</a>` : ''}</div>` : '';
      const navLinks = (navData.header || []).map(i => `<a href="${i.url}" ${page === i.url ? 'aria-current="page"' : ''}>${window.STStore.esc(i.label)}</a>`).join('');
      hh.innerHTML = `<a class="skip-link" href="#mainContent">Skip to main content</a>${notice}<header class="st-header"><div class="container st-header-inner"><a class="st-brand" href="index.html"><img class="st-brand-logo" src="images/logo-emblem.png" alt="ST Template World Logo" width="40" height="40"><span class="st-brand-text"><strong>ST TEMPLATE WORLD</strong><small>BY ST GAMES</small></span></a><nav class="st-nav" aria-label="Primary navigation">${navLinks}</nav><div class="st-header-actions"><button type="button" class="st-icon-btn" id="stSearchOpen" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button><button type="button" class="st-icon-btn hide-sm" id="stSoundToggle" aria-label="Toggle sound"><i class="fa-solid fa-volume-xmark" id="stSoundIcon"></i></button><button type="button" class="st-icon-btn" id="stThemeToggle" aria-label="Toggle theme"><i class="fa-solid fa-sun" id="stThemeIcon"></i></button><a class="btn btn-sm hide-sm" href="login.html" id="stAuthNavBtn">Login</a><a class="btn btn-sm btn-primary hide-sm" href="register.html" id="stCtaNavBtn">Get Started</a><a class="st-user-pill is-guest hide-sm" href="login.html" id="stHeaderUserPill" aria-label="Account"></a><button type="button" class="st-icon-btn st-hamburger" id="stMenuOpen" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button></div></div></header><div class="st-drawer-backdrop" id="stDrawerBackdrop"><aside class="st-drawer" aria-label="Mobile menu"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><a class="st-brand" href="index.html"><img class="st-brand-logo" src="images/logo-emblem.png" alt="ST Logo" width="34" height="34" style="width:34px;height:34px"><span class="st-brand-text"><strong>ST TEMPLATE WORLD</strong><small>BY ST GAMES</small></span></a><button type="button" class="st-icon-btn" id="stMenuClose" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>${navLinks}<hr style="border:0;border-top:1px solid var(--border-subtle);width:100%"><div id="stDrawerAuthBox" style="display:flex;flex-direction:column;gap:6px"><a href="login.html">Login</a><a href="register.html">Create Account</a></div><hr style="border:0;border-top:1px solid var(--border-subtle);width:100%"><a href="saved.html">Saved Templates</a><a href="notifications.html">Notifications</a><a href="trust.html">Trust & Safety</a><a href="privacy.html">Privacy Policy</a><button type="button" class="btn btn-sm" id="stDrawerSoundBtn" style="margin-top:6px"><i class="fa-solid fa-volume-high"></i> Toggle Sound Effects</button><button type="button" class="btn btn-sm" id="stLowPerfBtn" style="margin-top:4px"><i class="fa-solid fa-gauge-high"></i> Toggle Low-RAM Mode</button></aside></div><div class="st-modal-backdrop" id="stSearchModal"><div class="st-modal" role="dialog" aria-modal="true"><div class="st-modal-head"><h3 style="margin:0">Quick Search</h3><button type="button" class="st-icon-btn" id="stSearchClose" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><input type="search" class="input" id="stQuickSearchInput" placeholder="Search templates, categories, or pages…"><div id="stQuickSearchResults" style="margin-top:14px;display:flex;flex-direction:column;gap:8px"></div></div></div>`;
      applyTheme(savedTheme);
      const toggleSound = () => {
        if (!window.STSFX) return;
        const on = window.STSFX.toggle();
        const ic = document.getElementById('stSoundIcon');
        if (ic) ic.className = on ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
        toast(on ? 'Sound effects enabled.' : 'Sound effects muted.');
      };
      document.getElementById('stThemeToggle').onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
      const stSnd = document.getElementById('stSoundToggle'); if (stSnd) stSnd.onclick = toggleSound;
      const drSnd = document.getElementById('stDrawerSoundBtn'); if (drSnd) drSnd.onclick = toggleSound;
      const dr = document.getElementById('stDrawerBackdrop');
      document.getElementById('stMenuOpen').onclick = () => dr.classList.add('open');
      document.getElementById('stMenuClose').onclick = () => dr.classList.remove('open');
      dr.onclick = (e) => { if (e.target === dr) dr.classList.remove('open'); };
      document.getElementById('stLowPerfBtn').onclick = toggleLowPerf;
      const sm = document.getElementById('stSearchModal'), si = document.getElementById('stQuickSearchInput'), sr = document.getElementById('stQuickSearchResults');
      const qp = [
        {t:'Templates Marketplace',u:'templates.html'},
        {t:'Business Templates',u:'templates.html?category=Business'},
        {t:'Portfolio Templates',u:'templates.html?category=Portfolio'},
        {t:'Gaming Templates',u:'templates.html?category=Gaming'},
        {t:'Education Templates',u:'templates.html?category=Education'},
        {t:'ST Creator Studio',u:'creator.html'},
        {t:'Saved Templates',u:'saved.html'},
        {t:'Pricing & Access',u:'pricing.html'},
        {t:'About ST Template World',u:'about.html'},
        {t:'FAQ',u:'faq.html'},
        {t:'Trust & Safety Center',u:'trust.html'},
        {t:'Privacy Policy',u:'privacy.html'},
        {t:'Terms of Service',u:'terms.html'},
        {t:'Contact & Support',u:'contact.html'}
      ];
      const rq = (q='') => { sr.innerHTML = qp.filter(x => x.t.toLowerCase().includes(q.toLowerCase())).map(x => `<a class="card" style="padding:10px 14px" href="${x.u}">${x.t}</a>`).join('') || '<p class="muted">No matches.</p>'; };
      document.getElementById('stSearchOpen').onclick = () => { sm.classList.add('open'); rq(); setTimeout(() => si.focus(), 50); };
      document.getElementById('stSearchClose').onclick = () => sm.classList.remove('open');
      sm.onclick = (e) => { if (e.target === sm) sm.classList.remove('open'); };
      si.oninput = () => rq(si.value);
    }
    const fh = document.querySelector('[data-st-footer]');
    if (fh) {
      const f = navData.footer || {}, rl = (a=[]) => a.map(i => `<li><a href="${i.url}" ${i.external?'target="_blank" rel="noopener noreferrer"':''}>${window.STStore.esc(i.label)}</a></li>`).join('');
      fh.innerHTML = `<footer class="st-footer"><div class="container"><div class="st-footer-grid"><div><a class="st-brand" href="index.html"><img class="st-brand-logo" src="images/logo-emblem.png" alt="ST Template World Logo" width="38" height="38"><span class="st-brand-text"><strong>ST TEMPLATE WORLD</strong><small>SKILL | STRATEGY | VICTORY</small></span></a><p style="font-size:0.86rem;margin-top:10px">Built under <strong>ST GAMES</strong> by <strong>Satish Kommana</strong> in Atchampeta, near Kakinada, Andhra Pradesh, India.</p><p style="font-size:0.82rem"><a href="mailto:satishkommana630@gmail.com">satishkommana630@gmail.com</a> • <a href="https://instagram.com/_satish_official_16" target="_blank" rel="noopener noreferrer">@_satish_official_16</a></p></div><div><h4>Platform</h4><ul>${rl(f.platform)}</ul></div><div><h4>ST Ecosystem</h4><ul>${rl(f.company)}</ul></div><div><h4>Policies & Legal</h4><ul>${rl(f.legal)}<li><a href="#" id="stFooterConsentBtn">Cookie Preferences</a></li></ul></div></div><div class="st-footer-bottom"><span>© ${new Date().getFullYear()} ST Template World • <a href="https://stgames.online/" target="_blank" rel="noopener noreferrer" style="color:var(--st-cyan)">ST GAMES</a></span><span><a href="admin-login.html">Admin</a></span></div></div></footer><nav class="st-bottom-nav" aria-label="Mobile quick navigation"><a href="index.html" ${page==='index.html'?'aria-current="page"':''}><i class="fa-solid fa-house"></i><span>Home</span></a><a href="templates.html" ${page==='templates.html'||page==='template-details.html'?'aria-current="page"':''}><i class="fa-solid fa-layer-group"></i><span>Templates</span></a><a href="creator.html" ${page.startsWith('creator')?'aria-current="page"':''}><i class="fa-solid fa-pen-nib"></i><span>Create</span></a><a href="saved.html" ${page==='saved.html'?'aria-current="page"':''}><i class="fa-solid fa-bookmark"></i><span>Saved</span></a><a href="login.html" id="stBottomAccountBtn" ${(page==='dashboard.html'||page==='profile.html'||page==='login.html')?'aria-current="page"':''}><i class="fa-solid fa-right-to-bracket"></i><span>Login</span></a></nav>`;
      const cb = document.getElementById('stFooterConsentBtn');
      if (cb) cb.onclick = (e) => { e.preventDefault(); if (window.STConsent) window.STConsent.openModal(); };
    }

    // Instantly hydrate cached Google user before Firebase resolves (prevents "Login" flash when switching categories!)
    if (window.STCloud && window.STCloud.getCachedAuthUser) {
      const cached = window.STCloud.getCachedAuthUser();
      if (cached) updateAuthUI(cached);
    }
    if (window.STCloud && window.STCloud.onAuthChange) {
      window.STCloud.onAuthChange((u) => updateAuthUI(u));
    }
  }
  document.addEventListener('DOMContentLoaded', renderShell);
  return { toast, applyTheme, toggleLowPerf, renderAvatarHTML, GOOGLE_G_SVG };
})();
