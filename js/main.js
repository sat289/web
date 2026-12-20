/* ST Template World — Public Website Controller & ST AI Voice/Chat Assistant */
(function () {
  const LOCAL_TPL_KEY = 'sttw_local_templates';
  const LOCAL_CS_KEY = 'sttw_local_coming_soon';
  const LOCAL_SITE_KEY = 'sttw_local_site_settings';

  const DEFAULT_CS = {
    emptyTitle: 'Coming Soon',
    emptySubtitle: 'New Website Templates Are Launching Soon',
    emptyDescription: 'Our first collection of modern, ready-to-launch website templates is being prepared and will be published here very soon.',
    moreTitle: 'More Templates Coming Soon',
    moreSubtitle: 'More templates will be posted as soon as possible',
    moreDescription: 'We are actively building and publishing fresh website templates across every category. Check back soon!'
  };

  let templates = [];
  let comingSoon = { ...DEFAULT_CS };
  let siteSettings = {
    heroBadge: 'ST TEMPLATE WORLD • AI-POWERED PLATFORM',
    heroTitle: 'Build & Launch Stunning Websites Faster',
    heroSubtitle: 'Explore curated website templates across 25 categories, preview live demos instantly, and ask ST AI by voice or text to find your perfect design.',
    accentTheme: 'cyan',
    aiWelcome: "Hi! I'm ST AI. Tell me what kind of website you want to build, or say a category like Gaming, Business, or Portfolio."
  };

  let activeCategory = 'All';
  let searchQuery = '';
  let authMode = 'login';
  let recognition = null;
  let isListening = false;

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function showToast(msg, type = 'info') {
    const box = $('toastContainer');
    if (!box) return;
    const el = document.createElement('div');
    const border = type === 'error' ? 'border-rose-500 text-rose-300' : 'border-emerald-500 text-emerald-300';
    el.className = `pointer-events-auto px-4 py-3 rounded-xl bg-slate-900 border ${border} text-xs font-bold shadow-xl`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3000);
  }

  function applyTheme(isDark) {
    document.body.classList.toggle('dark-theme', isDark);
    document.documentElement.classList.toggle('dark', isDark);
    try { localStorage.setItem('sttw_theme', isDark ? 'dark' : 'light'); } catch (_) {}
  }

  async function loadAllData() {
    // 1. Notice banner
    try {
      const nRes = await fetch('./notice.txt?t=' + Date.now(), { cache: 'no-store' });
      if (nRes.ok) {
        const txt = (await nRes.text()).trim();
        if (txt && $('noticeText')) $('noticeText').textContent = txt;
      }
    } catch (_) {}

    // 2. Site settings
    try {
      const sRes = await fetch('./data/site-settings.json?t=' + Date.now(), { cache: 'no-store' });
      if (sRes.ok) siteSettings = { ...siteSettings, ...(await sRes.json()) };
    } catch (_) {}
    try {
      const locS = localStorage.getItem(LOCAL_SITE_KEY);
      if (locS) siteSettings = { ...siteSettings, ...JSON.parse(locS) };
    } catch (_) {}

    document.body.setAttribute('data-accent', siteSettings.accentTheme || 'cyan');
    if ($('heroBadge')) $('heroBadge').innerHTML = `<i class="fa-solid fa-sparkles"></i> ${esc(siteSettings.heroBadge)}`;
    if ($('heroTitle')) $('heroTitle').textContent = siteSettings.heroTitle;
    if ($('heroSubtitle')) $('heroSubtitle').textContent = siteSettings.heroSubtitle;

    // 3. Templates + Coming Soon
    let remote = [];
    try {
      const tRes = await fetch('./data/templates.json?t=' + Date.now(), { cache: 'no-store' });
      if (tRes.ok) {
        const json = await tRes.json();
        if (Array.isArray(json.templates)) remote = json.templates;
        if (json.comingSoon) comingSoon = { ...DEFAULT_CS, ...json.comingSoon };
      }
    } catch (_) {}

    try {
      const locCs = localStorage.getItem(LOCAL_CS_KEY);
      if (locCs) comingSoon = { ...comingSoon, ...JSON.parse(locCs) };
    } catch (_) {}

    try {
      const locT = localStorage.getItem(LOCAL_TPL_KEY);
      if (locT) {
        const parsed = JSON.parse(locT);
        if (Array.isArray(parsed)) {
          const seen = new Set(remote.map((t) => t.id));
          parsed.forEach((p) => { if (p && p.id && !seen.has(p.id)) remote.unshift(p); });
        }
      }
    } catch (_) {}

    templates = remote;
    renderCatalog();
  }

  function renderCategories() {
    const wrap = $('categoryPills');
    if (!wrap) return;
    if (!templates.length) { wrap.innerHTML = ''; return; }
    const cats = ['All', ...Array.from(new Set(templates.map((t) => t.category || 'General')))];
    wrap.innerHTML = cats.map((cat) => `
      <button type="button" class="chip-btn ${cat === activeCategory ? 'active-tab' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>
    `).join('');
    wrap.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderCatalog();
      });
    });
  }

  function renderCatalog() {
    renderCategories();
    const grid = $('templatesGrid');
    const hasTpls = templates.length > 0;

    if ($('heroTplCount')) $('heroTplCount').textContent = String(templates.length);
    if ($('catalogCountPill')) $('catalogCountPill').textContent = `${templates.length} Template${templates.length === 1 ? '' : 's'}`;

    // Coming Soon card: shows FIRST when 0 templates, auto-shifts to BACK as "More Templates Coming Soon" once templates are posted
    if ($('csBadge')) $('csBadge').innerHTML = hasTpls ? '<i class="fa-solid fa-sparkles"></i> NEXT DROPS' : '<i class="fa-solid fa-sparkles"></i> LAUNCHING SOON';
    if ($('csTitle')) $('csTitle').textContent = hasTpls ? comingSoon.moreTitle : comingSoon.emptyTitle;
    if ($('csSubtitle')) $('csSubtitle').textContent = hasTpls ? comingSoon.moreSubtitle : comingSoon.emptySubtitle;
    if ($('csDescription')) $('csDescription').textContent = hasTpls ? comingSoon.moreDescription : comingSoon.emptyDescription;

    if (!grid) return;
    if (!hasTpls) {
      grid.innerHTML = '';
      return;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = templates.filter((t) => {
      const catOk = activeCategory === 'All' || (t.category || 'General') === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return `${t.name} ${t.category} ${t.tagline} ${t.description}`.toLowerCase().includes(q);
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="col-span-full feature-hub rounded-2xl p-6 text-center text-xs theme-subtext">No templates match "${esc(searchQuery)}". Try clearing your search.</div>`;
      return;
    }

    grid.innerHTML = filtered.map((tpl) => `
      <article class="feature-hub tpl-card rounded-2xl overflow-hidden flex flex-col">
        <div class="h-44 bg-[#04121a] overflow-hidden relative">
          <img src="${esc(tpl.image || './images/logo-emblem.png')}" alt="${esc(tpl.name)}" class="w-full h-full object-cover" loading="lazy" />
          <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-950/80 text-[#32ffdc] border border-[#32ffdc]/40">${esc(tpl.category || 'Template')}</span>
        </div>
        <div class="p-4 flex flex-col flex-1">
          <h3 class="brand-font text-base font-bold theme-heading mb-1">${esc(tpl.name)}</h3>
          <p class="text-xs theme-subtext mb-3 flex-1">${esc(tpl.tagline || tpl.description || '')}</p>
          <div class="flex items-center gap-2">
            <button type="button" class="neon-action !py-2 !px-3.5 flex-1" data-preview="${esc(tpl.id)}"><i class="fa-solid fa-eye"></i> Preview</button>
            ${tpl.demoUrl ? `<a href="${esc(tpl.demoUrl)}" target="_blank" rel="noopener" class="chip-btn !py-2"><i class="fa-solid fa-arrow-up-right-from-square"></i> Live</a>` : ''}
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = templates.find((t) => t.id === btn.dataset.preview);
        if (tpl) openPreviewModal(tpl);
      });
    });
  }

  function openPreviewModal(tpl) {
    $('previewTitle').textContent = tpl.name;
    $('previewBody').innerHTML = `
      <img src="${esc(tpl.image || './images/logo-emblem.png')}" alt="${esc(tpl.name)}" class="w-full max-h-80 object-cover rounded-2xl border border-teal-500/30 mb-3" />
      <div class="text-xs font-extrabold uppercase theme-label mb-1">${esc(tpl.category || 'Template')}</div>
      <p class="text-sm theme-subtext leading-relaxed mb-4">${esc(tpl.description || tpl.tagline || '')}</p>
      <div class="flex flex-wrap gap-2">
        ${tpl.demoUrl ? `<a href="${esc(tpl.demoUrl)}" target="_blank" rel="noopener" class="neon-action"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open Live Website</a>` : ''}
      </div>
    `;
    $('previewModal').classList.remove('hidden');
  }

  /* =========================================================================
     ST AI VOICE & CHAT ASSISTANT (PUBLIC WEBSITE)
  ========================================================================= */
  function speakText(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function addAiMessage(text, isUser = false) {
    const box = $('aiChatMessages');
    if (!box) return;
    const div = document.createElement('div');
    div.className = isUser ? 'ai-msg-user' : 'ai-msg-bot theme-text';
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function handleUserAiPrompt(rawText, fromVoice = false) {
    const text = String(rawText || '').trim();
    if (!text) return;
    addAiMessage(text, true);
    const lower = text.toLowerCase();
    let reply = '';

    if (lower.includes('light mode') || lower.includes('light theme')) {
      applyTheme(false);
      reply = 'Switched ST Template World to Light Mode!';
    } else if (lower.includes('dark mode') || lower.includes('dark theme')) {
      applyTheme(true);
      reply = 'Switched ST Template World to Dark Studio Mode!';
    } else if (lower.includes('all template') || lower.includes('show template')) {
      activeCategory = 'All';
      searchQuery = '';
      if ($('topSearchInput')) $('topSearchInput').value = '';
      renderCatalog();
      $('templatesSection')?.scrollIntoView({ behavior: 'smooth' });
      reply = templates.length
        ? `Showing all ${templates.length} live website templates right now.`
        : 'New website templates are launching soon! Check back shortly for our first drops.';
    } else if (lower.includes('search ') || lower.includes('find ')) {
      const term = text.replace(/^(search|find)\s+(for\s+)?/i, '').trim();
      searchQuery = term;
      if ($('topSearchInput')) $('topSearchInput').value = term;
      renderCatalog();
      $('templatesSection')?.scrollIntoView({ behavior: 'smooth' });
      reply = `Filtered templates for "${term}".`;
    } else {
      const match = templates.find((t) => lower.includes((t.name || '').toLowerCase()) || lower.includes((t.category || '').toLowerCase()));
      if (match) {
        openPreviewModal(match);
        reply = `I found "${match.name}" in ${match.category} and opened its preview for you!`;
      } else {
        reply = templates.length
          ? `We have ${templates.length} template(s) live. Try asking me to "search gaming", "show all templates", or "switch to light mode".`
          : `Our first templates are launching soon! Tell me what category you want (like Business, Gaming, Shopping, or Portfolio) and I'll help you plan the structure.`;
      }
    }

    addAiMessage(reply, false);
    if (fromVoice) speakText(reply);
  }

  function startPublicVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('Voice recognition is not supported in this browser. Type your message instead!', 'error');
      return;
    }
    if (isListening && recognition) {
      recognition.stop();
      return;
    }
    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
      isListening = true;
      $('stAiFab')?.classList.add('listening');
      if ($('aiVoiceStatus')) $('aiVoiceStatus').textContent = 'Listening... speak now';
    };
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      handleUserAiPrompt(transcript, true);
    };
    recognition.onerror = () => {
      if ($('aiVoiceStatus')) $('aiVoiceStatus').textContent = 'Voice & Chat Ready';
    };
    recognition.onend = () => {
      isListening = false;
      $('stAiFab')?.classList.remove('listening');
      if ($('aiVoiceStatus')) $('aiVoiceStatus').textContent = 'Voice & Chat Ready';
    };
    recognition.start();
  }

  function openAiDrawer(autoListen = false) {
    const d = $('stAiDrawer');
    if (!d) return;
    d.classList.remove('hidden');
    if (!$('aiChatMessages').children.length) {
      addAiMessage(siteSettings.aiWelcome, false);
    }
    if (autoListen) startPublicVoice();
  }

  /* =========================================================================
     ST ACCOUNT MODAL (SILENT CLOUD AUTH)
  ========================================================================= */
  function bindAuth() {
    const modal = $('authModal');
    const setMode = (m) => {
      authMode = m;
      $('tabLogin').classList.toggle('active-tab', m === 'login');
      $('tabSignup').classList.toggle('active-tab', m === 'signup');
      $('btnAuthSubmit').textContent = m === 'login' ? 'Sign In' : 'Create Account';
      $('authMsg').textContent = '';
    };

    $('btnOpenAuth')?.addEventListener('click', () => modal.classList.remove('hidden'));
    $('btnCloseAuth')?.addEventListener('click', () => modal.classList.add('hidden'));
    $('tabLogin')?.addEventListener('click', () => setMode('login'));
    $('tabSignup')?.addEventListener('click', () => setMode('signup'));

    $('authForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      $('authMsg').textContent = 'Please wait...';
      try {
        if (authMode === 'login') await window.STCloud.signIn($('authEmail').value.trim(), $('authPass').value);
        else await window.STCloud.signUp($('authEmail').value.trim(), $('authPass').value);
        modal.classList.add('hidden');
        showToast('Signed in to ST Template World!');
      } catch (err) {
        $('authMsg').textContent = err.message || 'Sign-in failed.';
      }
    });

    $('btnGoogleAuth')?.addEventListener('click', async () => {
      try {
        await window.STCloud.signInGoogle();
        modal.classList.add('hidden');
        showToast('Signed in successfully!');
      } catch (err) {
        $('authMsg').textContent = err.message || 'Sign-in failed.';
      }
    });

    $('btnLogout')?.addEventListener('click', async () => {
      await window.STCloud.signOut();
      modal.classList.add('hidden');
      showToast('Signed out.');
    });

    if (window.STCloud) {
      window.STCloud.onAuthChange((user) => {
        if (user) {
          if ($('authBtnLabel')) $('authBtnLabel').textContent = 'Account';
          $('authSignedInBox')?.classList.remove('hidden');
          $('authForm')?.classList.add('hidden');
          if ($('authEmailDisplay')) $('authEmailDisplay').textContent = user.email || 'Member';
        } else {
          if ($('authBtnLabel')) $('authBtnLabel').textContent = 'Sign In';
          $('authSignedInBox')?.classList.add('hidden');
          $('authForm')?.classList.remove('hidden');
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('sttw_theme');
    applyTheme(savedTheme !== 'light');

    $('btnThemeToggle')?.addEventListener('click', () => applyTheme(!document.body.classList.contains('dark-theme')));
    $('topSearchInput')?.addEventListener('input', (e) => { searchQuery = e.target.value; renderCatalog(); });
    $('btnClosePreview')?.addEventListener('click', () => $('previewModal').classList.add('hidden'));

    // ST AI Triggers
    $('stAiFab')?.addEventListener('click', () => {
      const d = $('stAiDrawer');
      if (d.classList.contains('hidden')) openAiDrawer(false);
      else d.classList.add('hidden');
    });
    $('btnOpenAiHeader')?.addEventListener('click', () => openAiDrawer(false));
    $('btnHeroAskAi')?.addEventListener('click', () => openAiDrawer(true));
    $('btnCsAskAi')?.addEventListener('click', () => openAiDrawer(false));
    $('btnCloseAiDrawer')?.addEventListener('click', () => $('stAiDrawer').classList.add('hidden'));
    $('btnAiMic')?.addEventListener('click', startPublicVoice);

    $('aiChatForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('aiChatInput').value;
      $('aiChatInput').value = '';
      handleUserAiPrompt(v, false);
    });

    document.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => handleUserAiPrompt(btn.dataset.aiPrompt, false));
    });

    bindAuth();
    loadAllData();
  });
})();
