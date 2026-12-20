/* ST Template World — Smooth Admin Studio, JSZip Separate-File GitHub Trees Uploader & ST AI Voice Command Engine */
(function () {
  const LOCAL_TPL_KEY = 'sttw_local_templates';
  const LOCAL_SITE_KEY = 'sttw_local_site_settings';

  const DEFAULT_CS = {
    emptyTitle: 'Coming Soon',
    emptySubtitle: 'New Website Templates Are Launching Soon',
    emptyDescription: 'Our first collection of modern, ready-to-launch website templates is being prepared and will be published here very soon.',
    moreTitle: 'More Templates Coming Soon',
    moreSubtitle: 'More templates will be posted as soon as possible',
    moreDescription: 'We are actively building and publishing fresh website templates across every category. Check back soon!'
  };

  let catalogData = { version: 1, updatedAt: new Date().toISOString(), comingSoon: { ...DEFAULT_CS }, templates: [] };
  let siteSettings = {
    heroBadge: 'ST TEMPLATE WORLD • AI-POWERED PLATFORM',
    heroTitle: 'Build & Launch Stunning Websites Faster',
    heroSubtitle: 'Explore curated website templates across 25 categories, preview live demos instantly, and ask ST AI by voice or text to find your perfect design.',
    accentTheme: 'cyan',
    aiWelcome: "Hi! I'm ST AI. Tell me what kind of website you want to build, or say a category like Gaming, Business, or Portfolio."
  };

  let uploadQueue = []; // [{ id, relPath, size, buffer }]
  let upBrowserCurrentPath = '';
  let upUploadRunning = false;
  let trafficHistory = [];
  let trafficChartInst = null;
  let categoryChartInst = null;
  let confirmResolver = null;
  let adminRecognition = null;
  let adminListening = false;

  const $ = (id) => document.getElementById(id);

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function slugify(str) {
    return String(str || 'template').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'template-' + Date.now();
  }

  function formatBytes(b) {
    if (!b || b < 1024) return (b || 0) + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function showToast(msg, type = 'success') {
    const box = $('toastContainer');
    if (!box) return;
    const colors = {
      success: 'border-emerald-500 text-emerald-300',
      error: 'border-rose-500 text-rose-300',
      warn: 'border-amber-500 text-amber-300',
      info: 'border-cyan-500 text-cyan-300'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-xl bg-slate-900 border ${colors[type] || colors.info} text-xs font-bold shadow-xl`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3400);
  }

  function askConfirm(title, message) {
    return new Promise((resolve) => {
      confirmResolver = resolve;
      $('confirmModalTitle').textContent = title;
      $('confirmModalMessage').textContent = message;
      $('confirmModal').classList.remove('hidden');
    });
  }

  function applyTheme(isDark) {
    document.body.classList.toggle('dark-theme', isDark);
    document.documentElement.classList.toggle('dark', isDark);
    try { localStorage.setItem('sttw_admin_theme', isDark ? 'dark' : 'light'); } catch (_) {}
  }

  function switchTab(tabName) {
    ['studio', 'upload', 'settings', 'analytics'].forEach((t) => {
      $('tabPanel_' + t)?.classList.toggle('hidden', t !== tabName);
      $('navBtn_' + t)?.classList.toggle('active-main-tab', t === tabName);
    });
    if (tabName === 'upload') syncUploaderCreds(false);
    if (tabName === 'analytics') renderAnalyticsCharts();
  }

  /* =========================================================================
     GITHUB API HELPERS (BINARY-SAFE BASE64 + GIT TREES ATOMIC MULTI-FILE PUSH)
  ========================================================================= */
  function getCreds() {
    return {
      owner: ($('ghOwner')?.value || '').trim(),
      repo: ($('ghRepo')?.value || '').trim(),
      branch: ($('ghBranch')?.value || '').trim() || 'main',
      token: ''
    };
  }

  function ghHeaders(token, hasJson = false) {
    const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (token) h.Authorization = `Bearer ${token}`;
    if (hasJson) h['Content-Type'] = 'application/json';
    return h;
  }

  function encodeRepoPath(p) {
    return String(p || '').replace(/^\/+/, '').split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunk = 0x8000;
    let bin = '';
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
    }
    return btoa(bin);
  }

  async function ghApi() {
    throw new Error('Direct browser-to-GitHub access is disabled for security. Configure the authenticated server-side publishing service before using live publishing. Do not paste a GitHub token into this page.');
  }

  async function getFileSha(c, cleanPath) {
    try {
      const d = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${cleanPath}?ref=${encodeURIComponent(c.branch)}`, c.token);
      return d.sha || null;
    } catch (_) {
      return null;
    }
  }

  async function pushTextFile(path, textContent, message) {
    throw new Error('Live publishing is disabled until the secure server-side publishing API is configured. Do not paste a GitHub token into the browser.');
    const c = getCreds();
    if (!c.owner || !c.repo || !c.token) throw new Error('Enter GitHub Username, Repository Name, and Personal Token in Section 1.');
    const cleanPath = encodeRepoPath(path);
    const sha = await getFileSha(c, cleanPath);
    const body = { message, content: utf8ToBase64(textContent), branch: c.branch };
    if (sha) body.sha = sha;
    return ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${cleanPath}`, c.token, 'PUT', body);
  }

  /* Push multiple separate files [{ path, buffer }] in ONE atomic GitHub commit via Git Trees API */
  async function pushBatchFilesAtomic(target, preparedFiles, commitMessage, onProgress) {
    const repoBase = `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`;
    let latestCommitSha = null;
    let baseTreeSha = null;
    let startIdx = 0;

    try {
      const refData = await ghApi(`${repoBase}/git/ref/heads/${encodeURIComponent(target.branch)}`, target.token);
      latestCommitSha = refData.object.sha;
      const commitObj = await ghApi(`${repoBase}/git/commits/${latestCommitSha}`, target.token);
      baseTreeSha = commitObj.tree.sha;
    } catch (refErr) {
      if (refErr.status === 404 || refErr.status === 409) {
        const first = preparedFiles[0];
        await ghApi(`${repoBase}/contents/${encodeRepoPath(first.path)}`, target.token, 'PUT', {
          message: commitMessage,
          content: arrayBufferToBase64(first.buffer),
          branch: target.branch
        });
        if (onProgress) onProgress(1, preparedFiles.length, first.path, first.size);
        startIdx = 1;
        if (preparedFiles.length > 1) {
          const refData = await ghApi(`${repoBase}/git/ref/heads/${encodeURIComponent(target.branch)}`, target.token);
          latestCommitSha = refData.object.sha;
          const commitObj = await ghApi(`${repoBase}/git/commits/${latestCommitSha}`, target.token);
          baseTreeSha = commitObj.tree.sha;
        }
      } else {
        throw refErr;
      }
    }

    if (startIdx < preparedFiles.length) {
      const treeItems = [];
      for (let i = startIdx; i < preparedFiles.length; i++) {
        const item = preparedFiles[i];
        if (onProgress) onProgress(i + 1, preparedFiles.length, item.path, item.size);
        const blob = await ghApi(`${repoBase}/git/blobs`, target.token, 'POST', {
          content: arrayBufferToBase64(item.buffer),
          encoding: 'base64'
        });
        treeItems.push({ path: item.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const newTree = await ghApi(`${repoBase}/git/trees`, target.token, 'POST', { base_tree: baseTreeSha, tree: treeItems });
      const newCommit = await ghApi(`${repoBase}/git/commits`, target.token, 'POST', {
        message: commitMessage,
        tree: newTree.sha,
        parents: [latestCommitSha]
      });
      await ghApi(`${repoBase}/git/refs/heads/${encodeURIComponent(target.branch)}`, target.token, 'PATCH', { sha: newCommit.sha });
      return newCommit.sha;
    }
    return latestCommitSha;
  }

  async function verifyGitHub(notify = false) {
    const c = getCreds();
    const badge = $('ghConnBadge');
    if (!c.owner || !c.repo || !c.token) {
      if (badge) badge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Missing Credentials';
      if ($('dashGhState')) $('dashGhState').textContent = 'Not Set';
      if (notify) showToast('Fill in GitHub Username, Repo Name, and Token first.', 'warn');
      return false;
    }
    try {
      const data = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`, c.token);
      const canPush = Boolean(data.permissions && (data.permissions.push || data.permissions.admin));
      if (badge) {
        badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
        badge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Connected (${esc(c.owner)}/${esc(c.repo)})`;
      }
      if ($('dashGhState')) $('dashGhState').textContent = canPush ? 'Connected' : 'Read-Only';
      if (notify) showToast(canPush ? 'GitHub connected with push access!' : 'Connected (read-only token).', canPush ? 'success' : 'warn');
      return canPush;
    } catch (err) {
      if (badge) badge.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${esc(err.message)}`;
      if ($('dashGhState')) $('dashGhState').textContent = 'Error';
      if (notify) showToast('GitHub error: ' + err.message, 'error');
      return false;
    }
  }

  async function loadCatalogAndSettings() {
    const c = getCreds();
    let loadedFromGh = false;
    if (c.owner && c.repo && c.token) {
      try {
        const res = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/data/templates.json?ref=${encodeURIComponent(c.branch)}`, c.token);
        if (res.content) {
          catalogData = JSON.parse(base64ToUtf8(res.content));
          loadedFromGh = true;
        }
      } catch (_) {}
      try {
        const sRes = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/data/site-settings.json?ref=${encodeURIComponent(c.branch)}`, c.token);
        if (sRes.content) siteSettings = { ...siteSettings, ...JSON.parse(base64ToUtf8(sRes.content)) };
      } catch (_) {}
      try {
        const nRes = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/notice.txt?ref=${encodeURIComponent(c.branch)}`, c.token);
        if (nRes.content && $('noticeInput')) $('noticeInput').value = base64ToUtf8(nRes.content).trim();
      } catch (_) {}
    }

    if (!loadedFromGh) {
      try {
        const r = await fetch('./data/templates.json?t=' + Date.now());
        if (r.ok) catalogData = await r.json();
      } catch (_) {}
      try {
        const sr = await fetch('./data/site-settings.json?t=' + Date.now());
        if (sr.ok) siteSettings = { ...siteSettings, ...(await sr.json()) };
      } catch (_) {}
    }

    if (!Array.isArray(catalogData.templates)) catalogData.templates = [];
    if (!catalogData.comingSoon) catalogData.comingSoon = { ...DEFAULT_CS };

    syncSettingsInputs();
    renderTemplatesList();
  }

  function syncSettingsInputs() {
    if ($('setHeroTitle')) $('setHeroTitle').value = siteSettings.heroTitle || '';
    if ($('setHeroSubtitle')) $('setHeroSubtitle').value = siteSettings.heroSubtitle || '';
    if ($('setAccentTheme')) $('setAccentTheme').value = siteSettings.accentTheme || 'cyan';
    if ($('setAiWelcome')) $('setAiWelcome').value = siteSettings.aiWelcome || '';

    const cs = { ...DEFAULT_CS, ...(catalogData.comingSoon || {}) };
    if ($('csEmptyTitle')) $('csEmptyTitle').value = cs.emptyTitle;
    if ($('csMoreTitle')) $('csMoreTitle').value = cs.moreTitle;
    if ($('csMoreSub')) $('csMoreSub').value = cs.moreSubtitle;
  }

  async function commitCatalog(msg) {
    catalogData.updatedAt = new Date().toISOString();
    await pushTextFile('data/templates.json', JSON.stringify(catalogData, null, 2) + '\n', msg);
    renderTemplatesList();
  }

  function renderTemplatesList() {
    const list = catalogData.templates || [];
    if ($('dashTemplatesCount')) $('dashTemplatesCount').textContent = String(list.length);
    if ($('tplListCount')) $('tplListCount').textContent = String(list.length);
    const wrap = $('templatesAdminList');
    if (!wrap) return;

    const q = ($('tplSearchInput')?.value || '').trim().toLowerCase();
    const filtered = list
      .map((tpl, idx) => ({ tpl, idx }))
      .filter(({ tpl }) => !q || `${tpl.name} ${tpl.category} ${tpl.tagline}`.toLowerCase().includes(q));

    if (!filtered.length) {
      wrap.innerHTML = `<div class="text-xs theme-subtext text-center py-6 sub-panel rounded-xl">${list.length ? 'No matching templates.' : 'No templates posted yet. The glowing Coming Soon card is shown first on your website.'}</div>`;
      return;
    }

    wrap.innerHTML = filtered.map(({ tpl, idx }) => `
      <div class="sub-panel rounded-xl p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <img src="${esc(tpl.image || './images/logo-emblem.png')}" alt="${esc(tpl.name)}" class="w-12 h-12 rounded-xl object-cover bg-slate-900 shrink-0" />
          <div class="min-w-0">
            <div class="font-extrabold text-sm theme-text truncate">#${idx + 1} · ${esc(tpl.name)}</div>
            <div class="text-[11px] theme-label font-bold truncate">${esc(tpl.category || 'General')}${tpl.demoUrl ? ' · ' + esc(tpl.demoUrl) : ''}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" class="chip-btn" data-top="${idx}" ${idx === 0 ? 'disabled' : ''}>★ 1st</button>
          <button type="button" class="chip-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="chip-btn" data-down="${idx}" ${idx === list.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="chip-btn !text-rose-400" data-del="${idx}"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => moveTemplate(Number(b.dataset.top), 'first')));
    wrap.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => moveTemplate(Number(b.dataset.up), 'up')));
    wrap.querySelectorAll('[data-down]').forEach((b) => b.addEventListener('click', () => moveTemplate(Number(b.dataset.down), 'down')));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteTemplateAt(Number(b.dataset.del))));
  }

  async function moveTemplate(idx, dir) {
    const arr = catalogData.templates;
    if (!arr[idx]) return;
    const item = arr[idx];
    if (dir === 'first' && idx > 0) {
      arr.splice(idx, 1);
      arr.unshift(item);
    } else if (dir === 'up' && idx > 0) {
      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
    } else if (dir === 'down' && idx < arr.length - 1) {
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
    }
    renderTemplatesList();
    try {
      await commitCatalog(`Reorder template: ${item.name}`);
      showToast(`Updated order for "${item.name}"!`, 'success');
    } catch (err) {
      showToast('Reordered locally (connect GitHub to commit): ' + err.message, 'warn');
    }
  }

  async function deleteTemplateAt(idx, skipConfirm = false) {
    const tpl = catalogData.templates[idx];
    if (!tpl) return false;
    if (!skipConfirm) {
      const ok = await askConfirm('Delete Template', `Remove "${tpl.name}" from your live website catalog?`);
      if (!ok) return false;
    }
    catalogData.templates.splice(idx, 1);
    renderTemplatesList();
    try {
      await commitCatalog(`Delete template: ${tpl.name}`);
      showToast(`Deleted "${tpl.name}" from GitHub!`, 'success');
      return true;
    } catch (err) {
      showToast('Deleted locally (connect GitHub to commit): ' + err.message, 'warn');
      return true;
    }
  }

  /* =========================================================================
     ADD TEMPLATE FORM (EXTRACTS ZIP INTO SEPARATE FILES AUTOMATICALLY!)
  ========================================================================= */
  async function extractZipToPreparedFiles(zipFile, destPrefix) {
    if (typeof JSZip === 'undefined') throw new Error('JSZip library not loaded.');
    const zip = await JSZip.loadAsync(zipFile);
    const entries = Object.values(zip.files).filter((e) => {
      if (e.dir) return false;
      const n = e.name.replace(/^\/+/, '');
      return n && !n.startsWith('__MACOSX/') && !n.endsWith('.DS_Store');
    });
    const topParts = new Set(entries.map((e) => e.name.replace(/^\/+/, '').split('/')[0]));
    const singleOuter = topParts.size === 1 && entries.every((e) => e.name.replace(/^\/+/, '').includes('/')) ? [...topParts][0] : '';

    const out = [];
    for (const entry of entries) {
      let rel = entry.name.replace(/^\/+/, '');
      if (singleOuter && rel.startsWith(singleOuter + '/')) rel = rel.slice(singleOuter.length + 1);
      const buf = await entry.async('arraybuffer');
      out.push({ path: `${destPrefix}/${rel}`, buffer: buf, size: buf.byteLength });
    }
    return out;
  }

  async function handleAddTemplateSubmit(e) {
    e.preventDefault();
    const c = getCreds();
    if (!c.owner || !c.repo || !c.token) {
      showToast('Enter and save your GitHub credentials in Section 1 first!', 'warn');
      return;
    }
    const imgFile = $('tplImageFile').files[0];
    if (!imgFile) { showToast('Please choose a preview image.', 'warn'); return; }

    const btn = $('btnPublishTpl');
    const st = $('publishTplStatus');
    btn.disabled = true;
    st.textContent = '⏳ Preparing separate files for GitHub...';

    try {
      const name = $('tplName').value.trim();
      const slug = slugify(name);
      const ext = (imgFile.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
      const imgPath = `images/${slug}.${ext}`;
      const batch = [{ path: imgPath, buffer: await imgFile.arrayBuffer(), size: imgFile.size }];

      let demoUrl = $('tplDemoUrl').value.trim();
      const zipOrHtml = $('tplZipFile').files[0];
      if (zipOrHtml) {
        if (zipOrHtml.name.toLowerCase().endsWith('.zip')) {
          st.textContent = '📦 Extracting ZIP into separate files...';
          const extracted = await extractZipToPreparedFiles(zipOrHtml, `templates/${slug}`);
          batch.push(...extracted);
          const idxFile = extracted.find((f) => f.path.toLowerCase().endsWith('/index.html'));
          if (!demoUrl && idxFile) demoUrl = `./${idxFile.path}`;
        } else {
          const safeName = zipOrHtml.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const htmlPath = `templates/${slug}/${safeName}`;
          batch.push({ path: htmlPath, buffer: await zipOrHtml.arrayBuffer(), size: zipOrHtml.size });
          if (!demoUrl) demoUrl = `./${htmlPath}`;
        }
      }

      const newTpl = {
        id: slug,
        name,
        category: $('tplCategory').value,
        tagline: $('tplTagline').value.trim(),
        description: $('tplDesc').value.trim(),
        image: `./${imgPath}`,
        demoUrl,
        featured: true
      };

      if ($('tplPosition').value === 'first') catalogData.templates.unshift(newTpl);
      else catalogData.templates.push(newTpl);
      catalogData.updatedAt = new Date().toISOString();

      // Include updated data/templates.json inside the SAME 1 atomic commit!
      const jsonBytes = new TextEncoder().encode(JSON.stringify(catalogData, null, 2) + '\n');
      batch.push({ path: 'data/templates.json', buffer: jsonBytes.buffer, size: jsonBytes.byteLength });

      await pushBatchFilesAtomic(c, batch, `Publish template "${name}" (${batch.length} separate files)`, (cur, tot, path) => {
        st.textContent = `⬆️ Uploading [${cur}/${tot}] ${path}`;
      });

      $('addTemplateForm').reset();
      renderTemplatesList();
      st.textContent = `✅ Published ${batch.length} separate files in 1 commit!`;
      showToast(`Published "${name}" (${batch.length} separate files)!`, 'success');
    } catch (err) {
      st.textContent = '❌ ' + err.message;
      showToast('Publish failed: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  }

  /* =========================================================================
     TAB 2: UNIVERSAL SEPARATE-FILE & AUTO-EXTRACTING ZIP UPLOADER
  ========================================================================= */
  function upLog(msg, reset = false) {
    const el = $('upConsoleLog');
    if (!el) return;
    el.textContent = reset ? msg : el.textContent + '\n' + msg;
    el.scrollTop = el.scrollHeight;
  }

  function syncUploaderCreds(notify = false) {
    const c = getCreds();
    if ($('upGhOwner') && (notify || !$('upGhOwner').value.trim())) $('upGhOwner').value = c.owner;
    if ($('upGhRepo') && (notify || !$('upGhRepo').value.trim())) $('upGhRepo').value = c.repo;
    if ($('upGhBranch') && (notify || !$('upGhBranch').value.trim())) $('upGhBranch').value = c.branch;
    if (notify) showToast(`Synced target: ${c.owner}/${c.repo} (${c.branch})`, 'info');
  }

  function getUploaderTarget() {
    const c = getCreds();
    return {
      owner: ($('upGhOwner')?.value || '').trim() || c.owner,
      repo: ($('upGhRepo')?.value || '').trim() || c.repo,
      branch: ($('upGhBranch')?.value || '').trim() || c.branch,
      folder: ($('upTargetFolder')?.value || '').trim().replace(/^\/+|\/+$/g, ''),
      token: c.token
    };
  }

  function computeFinalPath(relPath) {
    const folder = ($('upTargetFolder')?.value || '').trim().replace(/^\/+|\/+$/g, '');
    const clean = String(relPath || '').replace(/^\/+/, '');
    if (!folder) return clean;
    if ($('upStripOuterFolder')?.checked) {
      const prefix = folder.split('/').pop() + '/';
      if (clean.toLowerCase().startsWith(prefix.toLowerCase())) return folder + '/' + clean.slice(prefix.length);
    }
    return folder + '/' + clean;
  }

  function renderUploadQueue() {
    const list = $('upQueueList');
    const totalBytes = uploadQueue.reduce((s, f) => s + (f.size || 0), 0);
    if ($('upQueueCount')) $('upQueueCount').textContent = String(uploadQueue.length);
    if ($('dashQueueCount')) $('dashQueueCount').textContent = String(uploadQueue.length);
    if ($('upQueueSize')) $('upQueueSize').textContent = formatBytes(totalBytes);
    if (!list) return;

    if (!uploadQueue.length) {
      list.innerHTML = '<div class="text-xs theme-subtext text-center py-6 sub-panel rounded-xl">No files queued yet. Pick a ZIP archive (auto-extracts into separate files), multiple files, or a folder above.</div>';
      return;
    }

    list.innerHTML = uploadQueue.map((item) => {
      const finalPath = computeFinalPath(item.relPath);
      return `
        <div class="sub-panel rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <div class="min-w-0 flex-1">
            <div class="code-font font-bold theme-text truncate">${esc(finalPath)}</div>
            <div class="text-[10px] theme-subtext">${formatBytes(item.size)}</div>
          </div>
          <button type="button" class="text-rose-400 font-bold px-2 py-1" data-rm-q="${esc(item.id)}">✕</button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-rm-q]').forEach((b) => {
      b.addEventListener('click', () => {
        uploadQueue = uploadQueue.filter((i) => i.id !== b.dataset.rmQ);
        renderUploadQueue();
      });
    });
  }

  async function handleUploaderFiles(files, mode) {
    if (!files.length) return;
    const extractZip = $('upExtractZip')?.checked !== false;
    const stripOuter = $('upStripOuterFolder')?.checked !== false;
    let added = 0;

    for (const file of files) {
      const isZip = file.name.toLowerCase().endsWith('.zip') || mode === 'zip';
      if (isZip && extractZip) {
        upLog(`📦 Extracting ZIP "${file.name}" (${formatBytes(file.size)}) into separate files...`);
        const zip = await JSZip.loadAsync(file);
        const entries = Object.values(zip.files).filter((e) => {
          if (e.dir) return false;
          const n = e.name.replace(/^\/+/, '');
          return n && !n.startsWith('__MACOSX/') && !n.endsWith('.DS_Store');
        });
        const topParts = new Set(entries.map((e) => e.name.replace(/^\/+/, '').split('/')[0]));
        const allInOne = topParts.size === 1 && entries.every((e) => e.name.replace(/^\/+/, '').includes('/'));
        const singleOuter = allInOne ? [...topParts][0] : '';

        if ($('upTargetFolder') && !$('upTargetFolder').value.trim() && !allInOne) {
          const suggested = 'templates/' + slugify(file.name.replace(/\.zip$/i, ''));
          $('upTargetFolder').value = suggested;
          upLog(`📁 Auto-set target folder to "${suggested}"`);
        }

        for (const entry of entries) {
          let rel = entry.name.replace(/^\/+/, '');
          if (stripOuter && singleOuter && $('upTargetFolder').value.trim() && rel.startsWith(singleOuter + '/')) {
            rel = rel.slice(singleOuter.length + 1);
          }
          const buf = await entry.async('arraybuffer');
          uploadQueue.push({ id: 'uq_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), relPath: rel, size: buf.byteLength, buffer: buf });
          added++;
        }
        upLog(`✅ Extracted ${entries.length} separate file(s) from ${file.name}`);
      } else {
        const rel = mode === 'folder' && file.webkitRelativePath ? file.webkitRelativePath.replace(/^\/+/, '') : file.name;
        const buf = await file.arrayBuffer();
        uploadQueue.push({ id: 'uq_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), relPath: rel, size: buf.byteLength, buffer: buf });
        added++;
      }
    }

    const dedup = new Map();
    uploadQueue.forEach((i) => dedup.set(computeFinalPath(i.relPath), i));
    uploadQueue = Array.from(dedup.values());
    renderUploadQueue();
    if (added) showToast(`Queued ${added} separate file(s) ready for GitHub!`, 'success');
  }

  async function executeBulkUpload() {
    if (upUploadRunning) return;
    const t = getUploaderTarget();
    if (!t.owner || !t.repo || !t.token) { showToast('Enter GitHub Username, Repo, and Token first!', 'warn'); return; }
    if (!uploadQueue.length) { showToast('Select a ZIP, files, or folder first!', 'warn'); return; }

    upUploadRunning = true;
    const btn = $('upStartBtn');
    btn.disabled = true;
    $('upProgressWrap').classList.remove('hidden');
    $('upResultBanner').classList.add('hidden');

    const prepared = uploadQueue.map((i) => ({ path: computeFinalPath(i.relPath), buffer: i.buffer, size: i.size }));
    const msg = ($('upCommitMsg')?.value || '').trim() || `Upload ${prepared.length} separate file(s) to ${t.folder || 'root'} via ST Admin Studio`;
    upLog(`🚀 Target: ${t.owner}/${t.repo} (${t.branch}) -> /${t.folder || 'root'} (${prepared.length} separate files)`, true);

    try {
      const sha = await pushBatchFilesAtomic(t, prepared, msg, (cur, tot, path, size) => {
        const pct = Math.min(95, Math.round((cur / tot) * 90) + 5);
        $('upProgressBar').style.width = pct + '%';
        $('upProgressPct').textContent = pct + '%';
        $('upProgressLabel').textContent = `Uploading [${cur}/${tot}] ${path}`;
        upLog(`⬆️ [${cur}/${tot}] ${path} (${formatBytes(size)})`);
      });

      $('upProgressBar').style.width = '100%';
      $('upProgressPct').textContent = '100%';
      $('upProgressLabel').textContent = `Completed! ${prepared.length} separate file(s) pushed.`;
      upLog(`\n🎉 SUCCESS! Commit SHA: ${String(sha || '').slice(0, 10)}`);

      const treeUrl = `https://github.com/${encodeURIComponent(t.owner)}/${encodeURIComponent(t.repo)}/tree/${encodeURIComponent(t.branch)}${t.folder ? '/' + encodeRepoPath(t.folder) : ''}`;
      const idxEntry = prepared.find((f) => f.path.toLowerCase().endsWith('index.html'));
      $('upResultText').textContent = `✅ Uploaded ${prepared.length} separate file(s) to ${t.owner}/${t.repo}/${t.folder || ''}`;
      $('upResultActions').innerHTML = `
        <a href="${treeUrl}" target="_blank" rel="noopener" class="chip-btn"><i class="fa-brands fa-github"></i> View on GitHub</a>
        ${idxEntry ? `<button type="button" id="btnPrefillFromUp" class="neon-action !py-1.5 !px-3 !text-[11px]"><i class="fa-solid fa-plus"></i> Register in templates.json</button>` : ''}
      `;
      $('upResultBanner').classList.remove('hidden');

      if (idxEntry && $('btnPrefillFromUp')) {
        $('btnPrefillFromUp').addEventListener('click', () => {
          switchTab('studio');
          $('tplDemoUrl').value = `./${idxEntry.path}`;
          $('addTemplateForm').scrollIntoView({ behavior: 'smooth' });
          showToast('Pre-filled Live Demo URL! Add name & preview image and publish.', 'info');
        });
      }

      uploadQueue = [];
      renderUploadQueue();
      showToast(`Pushed ${prepared.length} separate files in 1 commit!`, 'success');
    } catch (err) {
      upLog(`\n❌ UPLOAD FAILED: ${err.message}`);
      showToast('Upload failed: ' + err.message, 'error');
    } finally {
      upUploadRunning = false;
      btn.disabled = false;
    }
  }

  /* =========================================================================
     DIRECT CODE EDITOR & REPO BROWSER
  ========================================================================= */
  async function browseRepo(path, targetMode = 'editor') {
    const t = targetMode === 'upload' ? getUploaderTarget() : getCreds();
    const listEl = targetMode === 'upload' ? $('upBrowserList') : $('repoFilesList');
    const dirEl = targetMode === 'upload' ? $('upBrowserPath') : $('browserCurrentDir');
    const panel = targetMode === 'upload' ? $('upFolderBrowser') : $('repoBrowserPanel');

    panel.classList.remove('hidden');
    if (targetMode === 'upload') upBrowserCurrentPath = String(path || '').replace(/^\/+|\/+$/g, '');
    dirEl.textContent = '/' + (path || 'root');
    listEl.innerHTML = '<div class="text-xs theme-subtext p-2">Loading...</div>';

    try {
      const clean = encodeRepoPath(path);
      const url = clean
        ? `https://api.github.com/repos/${encodeURIComponent(t.owner)}/${encodeURIComponent(t.repo)}/contents/${clean}?ref=${encodeURIComponent(t.branch)}`
        : `https://api.github.com/repos/${encodeURIComponent(t.owner)}/${encodeURIComponent(t.repo)}/contents?ref=${encodeURIComponent(t.branch)}`;
      const items = await ghApi(url, t.token);
      if (!Array.isArray(items)) throw new Error('Not a folder.');
      const filtered = targetMode === 'upload' ? items.filter((i) => i.type === 'dir') : items;
      listEl.innerHTML = filtered.map((i) => `
        <button type="button" class="flex items-center gap-2 p-2 rounded-lg text-xs font-bold theme-text sub-panel hover:border-teal-500 truncate text-left" data-item-type="${i.type}" data-item-path="${esc(i.path)}">
          <i class="${i.type === 'dir' ? 'fa-solid fa-folder text-amber-400' : 'fa-regular fa-file-code text-teal-400'} shrink-0"></i>
          <span class="truncate">${esc(i.name)}</span>
        </button>
      `).join('') || '<div class="text-xs theme-subtext p-2">No subfolders here.</div>';

      listEl.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.itemType === 'dir') browseRepo(btn.dataset.itemPath, targetMode);
          else {
            $('ghFilePath').value = btn.dataset.itemPath;
            loadFileIntoEditor();
            panel.classList.add('hidden');
          }
        });
      });
    } catch (err) {
      listEl.innerHTML = `<div class="text-xs text-rose-400 p-2">${esc(err.message)}</div>`;
    }
  }

  async function loadFileIntoEditor(customPath) {
    if (customPath) $('ghFilePath').value = customPath;
    const c = getCreds();
    const p = $('ghFilePath').value.trim();
    try {
      const d = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${encodeRepoPath(p)}?ref=${encodeURIComponent(c.branch)}`, c.token);
      $('ghCodeEditor').value = base64ToUtf8(d.content || '');
      showToast(`Loaded ${p}!`, 'success');
      return true;
    } catch (err) {
      showToast('Load failed: ' + err.message, 'error');
      return false;
    }
  }

  /* =========================================================================
     ANALYTICS CHARTS (CHART.JS + GITHUB TRAFFIC API)
  ========================================================================= */
  async function refreshAnalytics() {
    const c = getCreds();
    if (c.owner && c.repo && c.token) {
      try {
        const td = await ghApi(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/traffic/views`, c.token);
        if ($('dashViewsCount')) $('dashViewsCount').textContent = String(td.count || 0);
        if (Array.isArray(td.views)) {
          trafficHistory = td.views.map((v) => ({ date: String(v.timestamp || '').slice(5, 10), count: v.count || 0 }));
        }
      } catch (_) {}
    }
    renderAnalyticsCharts();
  }

  function renderAnalyticsCharts() {
    if (typeof Chart === 'undefined') return;
    const isDark = document.body.classList.contains('dark-theme');
    const txt = isDark ? '#cbd5e1' : '#1e293b';

    const tCtx = $('trafficChart');
    if (tCtx) {
      if (trafficChartInst) trafficChartInst.destroy();
      const labels = trafficHistory.length ? trafficHistory.map((x) => x.date) : ['No Traffic Data Yet'];
      const vals = trafficHistory.length ? trafficHistory.map((x) => x.count) : [0];
      trafficChartInst = new Chart(tCtx, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Views', data: vals, borderColor: '#32ffdc', backgroundColor: 'rgba(50,255,220,0.18)', fill: true, tension: 0.3 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: txt } } }, scales: { x: { ticks: { color: txt } }, y: { beginAtZero: true, ticks: { color: txt, precision: 0 } } } }
      });
    }

    const cCtx = $('categoryChart');
    if (cCtx) {
      if (categoryChartInst) categoryChartInst.destroy();
      const counts = {};
      (catalogData.templates || []).forEach((t) => { const cat = t.category || 'General'; counts[cat] = (counts[cat] || 0) + 1; });
      const cats = Object.keys(counts);
      categoryChartInst = new Chart(cCtx, {
        type: 'doughnut',
        data: {
          labels: cats.length ? cats : ['Coming Soon (0)'],
          datasets: [{ data: cats.length ? Object.values(counts) : [1], backgroundColor: ['#32ffdc', '#0d9488', '#f59e0b', '#a855f7', '#38bdf8', '#ef4444'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: txt } } } }
      });
    }
  }

  /* =========================================================================
     ST AI VOICE & ACTION ASSISTANT (ADMIN PAGE)
     Executes real admin commands by voice or text & speaks back!
  ========================================================================= */
  function speakAdmin(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.05;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function appendAdminAiMsg(text, isUser = false) {
    const box = $('adminAiChat');
    if (!box) return;
    const div = document.createElement('div');
    div.className = isUser ? 'ai-msg-user' : 'ai-msg-bot theme-text';
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function executeAdminAiCommand(rawCmd, spoken = false) {
    const cmd = String(rawCmd || '').trim();
    if (!cmd) return;
    appendAdminAiMsg(cmd, true);
    const lower = cmd.toLowerCase();
    let reply = '';

    try {
      // 1. Update Announcement Notice
      const noticeMatch = cmd.match(/(?:update|change|set)\s+(?:the\s+)?(?:notice|announcement)\s+(?:to\s+)?(.+)/i);
      if (noticeMatch) {
        const newNotice = noticeMatch[1].trim();
        $('noticeInput').value = newNotice;
        try {
          await pushTextFile('notice.txt', newNotice + '\n', 'Update notice via ST AI');
          reply = `Done! I updated the website announcement notice to: "${newNotice}".`;
        } catch (_) {
          reply = `I filled in the notice box with "${newNotice}". Save your GitHub token in Section 1 to push it live.`;
        }
      }
      // 2. Delete Template by Name
      else if (/(?:delete|remove)\s+template\s+(.+)/i.test(cmd)) {
        const targetName = cmd.match(/(?:delete|remove)\s+template\s+(.+)/i)[1].trim().toLowerCase();
        const idx = catalogData.templates.findIndex((t) => (t.name || '').toLowerCase().includes(targetName) || (t.id || '').toLowerCase().includes(targetName));
        if (idx >= 0) {
          const foundName = catalogData.templates[idx].name;
          await deleteTemplateAt(idx, true);
          reply = `Deleted template "${foundName}" from your catalog.`;
        } else {
          reply = `I couldn't find a template matching "${targetName}". You currently have ${catalogData.templates.length} template(s).`;
        }
      }
      // 3. Move Template to First
      else if (/(?:move|put)\s+(.+?)\s+(?:to\s+)?(?:first|top)/i.test(cmd)) {
        const targetName = cmd.match(/(?:move|put)\s+(.+?)\s+(?:to\s+)?(?:first|top)/i)[1].replace(/^template\s+/i, '').trim().toLowerCase();
        const idx = catalogData.templates.findIndex((t) => (t.name || '').toLowerCase().includes(targetName));
        if (idx >= 0) {
          const foundName = catalogData.templates[idx].name;
          await moveTemplate(idx, 'first');
          reply = `Moved "${foundName}" to the #1 spot on your website!`;
        } else {
          reply = `No template matched "${targetName}".`;
        }
      }
      // 4. Update Website Hero Title
      else if (/(?:update|change|set)\s+(?:website|hero)\s+title\s+(?:to\s+)?(.+)/i.test(cmd)) {
        const newTitle = cmd.match(/(?:update|change|set)\s+(?:website|hero)\s+title\s+(?:to\s+)?(.+)/i)[1].trim();
        siteSettings.heroTitle = newTitle;
        $('setHeroTitle').value = newTitle;
        try {
          await pushTextFile('data/site-settings.json', JSON.stringify(siteSettings, null, 2) + '\n', 'Update hero title via ST AI');
          reply = `Updated your website hero title to "${newTitle}" on GitHub!`;
        } catch (_) {
          localStorage.setItem(LOCAL_SITE_KEY, JSON.stringify(siteSettings));
          reply = `Updated hero title locally to "${newTitle}". Connect GitHub to push live.`;
        }
      }
      // 5. Switch Accent Theme
      else if (/(?:theme|accent)\s+(?:to\s+)?(cyan|emerald|violet)/i.test(cmd)) {
        const theme = cmd.match(/(cyan|emerald|violet)/i)[1].toLowerCase();
        siteSettings.accentTheme = theme;
        $('setAccentTheme').value = theme;
        try {
          await pushTextFile('data/site-settings.json', JSON.stringify(siteSettings, null, 2) + '\n', `Switch accent theme to ${theme} via ST AI`);
          reply = `Switched website accent theme to ${theme} on GitHub!`;
        } catch (_) {
          localStorage.setItem(LOCAL_SITE_KEY, JSON.stringify(siteSettings));
          reply = `Saved ${theme} accent theme locally.`;
        }
      }
      // 6. Load File in Code Editor
      else if (/(?:load|open)\s+([a-zA-Z0-9._/-]+\.[a-zA-Z0-9]+)/i.test(cmd)) {
        const fp = cmd.match(/(?:load|open)\s+([a-zA-Z0-9._/-]+\.[a-zA-Z0-9]+)/i)[1];
        switchTab('studio');
        const ok = await loadFileIntoEditor(fp);
        reply = ok ? `Loaded ${fp} into the Direct GitHub Code Editor.` : `Could not load ${fp}. Check your GitHub token or file path.`;
      }
      // 7. Navigate Tabs
      else if (lower.includes('upload') || lower.includes('zip')) {
        switchTab('upload');
        reply = 'Opened the Universal Separate-File & ZIP Uploader tab.';
      } else if (lower.includes('setting') || lower.includes('coming soon')) {
        switchTab('settings');
        reply = 'Opened Website & Coming Soon Settings.';
      } else if (lower.includes('analytic') || lower.includes('traffic')) {
        switchTab('analytics');
        await refreshAnalytics();
        reply = 'Opened Analytics & Traffic dashboard.';
      } else if (lower.includes('light mode')) {
        applyTheme(false);
        reply = 'Switched Admin Studio to Light Mode.';
      } else if (lower.includes('dark mode')) {
        applyTheme(true);
        reply = 'Switched Admin Studio to Dark Mode.';
      } else if (lower.includes('how many') || lower.includes('count')) {
        reply = `You currently have ${catalogData.templates.length} template(s) published and ${uploadQueue.length} file(s) queued for upload.`;
      } else if (lower.includes('refresh')) {
        await loadCatalogAndSettings();
        reply = `Refreshed! Loaded ${catalogData.templates.length} template(s).`;
      } else {
        reply = 'Try saying: "Update notice to ...", "Update website title to ...", "Delete template [name]", "Move [name] to first", "Load index.html", or "Open upload tab".';
      }
    } catch (err) {
      reply = 'Command error: ' + err.message;
    }

    appendAdminAiMsg(reply, false);
    if (spoken) speakAdmin(reply);
  }

  function startAdminVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast('Voice recognition is not supported in this browser.', 'warn'); return; }
    if (adminListening && adminRecognition) { adminRecognition.stop(); return; }

    adminRecognition = new SR();
    adminRecognition.lang = 'en-US';
    adminRecognition.interimResults = false;

    adminRecognition.onstart = () => {
      adminListening = true;
      $('adminAiFab')?.classList.add('listening');
      if ($('adminAiStatus')) $('adminAiStatus').textContent = 'Listening for admin command...';
    };
    adminRecognition.onresult = (e) => executeAdminAiCommand(e.results[0][0].transcript, true);
    adminRecognition.onerror = () => { if ($('adminAiStatus')) $('adminAiStatus').textContent = 'Speak or type any admin command'; };
    adminRecognition.onend = () => {
      adminListening = false;
      $('adminAiFab')?.classList.remove('listening');
      if ($('adminAiStatus')) $('adminAiStatus').textContent = 'Speak or type any admin command';
    };
    adminRecognition.start();
  }

  function openAdminAi(autoListen = false) {
    $('adminAiDrawer').classList.remove('hidden');
    if (!$('adminAiChat').children.length) {
      appendAdminAiMsg('Hi! I am ST AI Admin Assistant. Speak or type commands like "Update notice to ...", "Delete template ...", "Update website title to ...", or "Open upload tab".', false);
    }
    if (autoListen) startAdminVoice();
  }

  /* =========================================================================
     BOOT & EVENT WIRING
  ========================================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(localStorage.getItem('sttw_admin_theme') !== 'light');

    // Remove credentials saved by older versions; never retain GitHub tokens in this browser.
    try { localStorage.removeItem('sttw_admin_gh_config'); } catch (_) {}

    // Navigation Tabs
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('themeToggleBtn')?.addEventListener('click', () => applyTheme(!document.body.classList.contains('dark-theme')));
    $('btnQuickOpenUpload')?.addEventListener('click', () => switchTab('upload'));

    // Confirm Modal
    $('btnConfirmCancel')?.addEventListener('click', () => { $('confirmModal').classList.add('hidden'); if (confirmResolver) confirmResolver(false); });
    $('btnConfirmOk')?.addEventListener('click', () => { $('confirmModal').classList.add('hidden'); if (confirmResolver) confirmResolver(true); });

    // Token Show/Hide + Save/Verify
    $('toggleTokenVisBtn')?.addEventListener('click', () => {
      const i = $('ghToken');
      const show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      $('toggleTokenVisBtn').textContent = show ? '👁️' : '🙈';
    });

    $('btnSaveCreds')?.addEventListener('click', () => {
      const tokenField = $('ghToken');
      if (tokenField) tokenField.value = '';
      $('credSaveStatus').textContent = 'Server-side publishing is not configured. Do not enter a token here.';
      showToast('Browser-based GitHub publishing is disabled for security.', 'warn');
    });
    $('btnTestConn')?.addEventListener('click', () => verifyGitHub(true));

    // Notice Publisher
    $('btnPublishNotice')?.addEventListener('click', async () => {
      try {
        await pushTextFile('notice.txt', $('noticeInput').value.trim() + '\n', 'Update website announcement notice');
        showToast('Announcement notice updated on GitHub!', 'success');
      } catch (err) { showToast('Notice update failed: ' + err.message, 'error'); }
    });

    // Add Template Form + Local Preview
    $('addTemplateForm')?.addEventListener('submit', handleAddTemplateSubmit);
    $('btnSaveLocalTpl')?.addEventListener('click', async () => {
      const name = $('tplName').value.trim();
      const imgFile = $('tplImageFile').files[0];
      if (!name || !imgFile) { showToast('Enter a Template Name and choose a Preview Image first.', 'warn'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const arr = JSON.parse(localStorage.getItem(LOCAL_TPL_KEY) || '[]');
        arr.unshift({
          id: slugify(name) + '-local',
          name,
          category: $('tplCategory').value,
          tagline: $('tplTagline').value.trim(),
          description: $('tplDesc').value.trim(),
          image: reader.result,
          demoUrl: $('tplDemoUrl').value.trim()
        });
        localStorage.setItem(LOCAL_TPL_KEY, JSON.stringify(arr));
        showToast(`Saved "${name}" locally! Open index.html to preview.`, 'success');
      };
      reader.readAsDataURL(imgFile);
    });

    $('btnRefreshTemplates')?.addEventListener('click', loadCatalogAndSettings);
    $('tplSearchInput')?.addEventListener('input', renderTemplatesList);
    $('btnClearLocalPreview')?.addEventListener('click', () => {
      localStorage.removeItem(LOCAL_TPL_KEY);
      localStorage.removeItem(LOCAL_SITE_KEY);
      showToast('Cleared local test overrides.', 'info');
    });

    // Code Editor & Repo Browser
    $('btnBrowseRepo')?.addEventListener('click', () => browseRepo('', 'editor'));
    $('btnCloseRepoBrowser')?.addEventListener('click', () => $('repoBrowserPanel').classList.add('hidden'));
    $('btnLoadFile')?.addEventListener('click', () => loadFileIntoEditor());
    $('btnPushFile')?.addEventListener('click', async () => {
      try {
        const p = $('ghFilePath').value.trim();
        await pushTextFile(p, $('ghCodeEditor').value, $('ghCommitMsg').value.trim() || `Update ${p} via Admin Studio`);
        showToast(`Committed & pushed ${p}!`, 'success');
      } catch (err) { showToast('Push failed: ' + err.message, 'error'); }
    });
    $('btnOpenLivePreview')?.addEventListener('click', () => {
      $('previewModal').classList.remove('hidden');
      $('previewFrame').srcdoc = $('ghCodeEditor').value || '<h3 style="font-family:sans-serif;padding:20px;">Editor is empty.</h3>';
    });
    $('btnCloseLivePreview')?.addEventListener('click', () => { $('previewFrame').srcdoc = ''; $('previewModal').classList.add('hidden'); });

    // Universal Uploader
    $('btnSyncCreds')?.addEventListener('click', () => syncUploaderCreds(true));
    $('btnLoadMyRepos')?.addEventListener('click', async () => {
      const t = getUploaderTarget();
      if (!t.token) { showToast('Paste your GitHub token in Section 1 first!', 'warn'); return; }
      try {
        const repos = await ghApi('https://api.github.com/user/repos?per_page=100&sort=updated', t.token);
        $('upRepoPicker').innerHTML = repos.map((r) => `<option value="${esc(r.owner?.login)}|${esc(r.name)}|${esc(r.default_branch || 'main')}">${esc(r.full_name)} (${esc(r.default_branch || 'main')})</option>`).join('');
        $('upRepoPickerWrap').classList.remove('hidden');
        showToast(`Loaded ${repos.length} repositories!`, 'success');
      } catch (err) { showToast('Failed to load repos: ' + err.message, 'error'); }
    });
    $('upRepoPicker')?.addEventListener('change', () => {
      const [o, r, b] = $('upRepoPicker').value.split('|');
      if (o) $('upGhOwner').value = o;
      if (r) $('upGhRepo').value = r;
      if (b) $('upGhBranch').value = b;
      renderUploadQueue();
    });
    document.querySelectorAll('[data-quick-folder]').forEach((btn) => {
      btn.addEventListener('click', () => { $('upTargetFolder').value = btn.dataset.quickFolder; renderUploadQueue(); });
    });
    $('upTargetFolder')?.addEventListener('input', renderUploadQueue);
    $('btnBrowseUpFolders')?.addEventListener('click', () => browseRepo('', 'upload'));
    $('btnUseBrowsedFolder')?.addEventListener('click', () => { $('upTargetFolder').value = upBrowserCurrentPath; $('upFolderBrowser').classList.add('hidden'); renderUploadQueue(); });
    $('btnCloseUpBrowser')?.addEventListener('click', () => $('upFolderBrowser').classList.add('hidden'));

    $('upZipInput')?.addEventListener('change', (e) => { handleUploaderFiles(Array.from(e.target.files || []), 'zip'); e.target.value = ''; });
    $('upFilesInput')?.addEventListener('change', (e) => { handleUploaderFiles(Array.from(e.target.files || []), 'files'); e.target.value = ''; });
    $('upFolderInput')?.addEventListener('change', (e) => { handleUploaderFiles(Array.from(e.target.files || []), 'folder'); e.target.value = ''; });
    $('btnClearQueue')?.addEventListener('click', () => { uploadQueue = []; renderUploadQueue(); });
    $('upStartBtn')?.addEventListener('click', executeBulkUpload);

    // Website & Coming Soon Settings
    $('btnSaveSiteSettingsGh')?.addEventListener('click', async () => {
      siteSettings.heroTitle = $('setHeroTitle').value.trim();
      siteSettings.heroSubtitle = $('setHeroSubtitle').value.trim();
      siteSettings.accentTheme = $('setAccentTheme').value;
      siteSettings.aiWelcome = $('setAiWelcome').value.trim();
      siteSettings.updatedAt = new Date().toISOString();
      try {
        await pushTextFile('data/site-settings.json', JSON.stringify(siteSettings, null, 2) + '\n', 'Update website & ST AI settings');
        showToast('Website settings pushed to GitHub!', 'success');
      } catch (err) { showToast('Save failed: ' + err.message, 'error'); }
    });
    $('btnSaveSiteSettingsLocal')?.addEventListener('click', () => {
      siteSettings.heroTitle = $('setHeroTitle').value.trim();
      siteSettings.heroSubtitle = $('setHeroSubtitle').value.trim();
      siteSettings.accentTheme = $('setAccentTheme').value;
      siteSettings.aiWelcome = $('setAiWelcome').value.trim();
      localStorage.setItem(LOCAL_SITE_KEY, JSON.stringify(siteSettings));
      showToast('Saved locally! Open index.html to preview.', 'success');
    });
    $('btnSaveCsGh')?.addEventListener('click', async () => {
      catalogData.comingSoon = {
        ...DEFAULT_CS,
        ...(catalogData.comingSoon || {}),
        emptyTitle: $('csEmptyTitle').value.trim() || DEFAULT_CS.emptyTitle,
        moreTitle: $('csMoreTitle').value.trim() || DEFAULT_CS.moreTitle,
        moreSubtitle: $('csMoreSub').value.trim() || DEFAULT_CS.moreSubtitle
      };
      try {
        await commitCatalog('Update Coming Soon settings');
        showToast('Coming Soon settings updated on GitHub!', 'success');
      } catch (err) { showToast('Save failed: ' + err.message, 'error'); }
    });

    // Analytics
    $('btnRefreshAnalytics')?.addEventListener('click', refreshAnalytics);

    // ST AI Admin Assistant
    $('adminAiFab')?.addEventListener('click', () => {
      const d = $('adminAiDrawer');
      if (d.classList.contains('hidden')) openAdminAi(false);
      else d.classList.add('hidden');
    });
    $('btnOpenAdminAiTop')?.addEventListener('click', () => openAdminAi(true));
    $('btnCloseAdminAi')?.addEventListener('click', () => $('adminAiDrawer').classList.add('hidden'));
    $('btnAdminAiMic')?.addEventListener('click', startAdminVoice);
    $('adminAiForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('adminAiInput').value;
      $('adminAiInput').value = '';
      executeAdminAiCommand(v, false);
    });
    document.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => executeAdminAiCommand(b.dataset.cmd, false)));

    renderUploadQueue();
    verifyGitHub(false);
    loadCatalogAndSettings();
  });
})();
