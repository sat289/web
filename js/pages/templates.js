document.addEventListener('DOMContentLoaded', async () => {
  const g = document.getElementById('marketplaceGrid');
  const s = document.getElementById('mpSearch');
  const cs = document.getElementById('mpCategory');
  const so = document.getElementById('mpSort');
  const pillsHost = document.getElementById('mpCategoryPills');
  const countEl = document.getElementById('mpResultCount');
  if (!g) return;

  const esc = window.STStore.esc;
  const catsData = await window.STStore.fetchJSON('data/categories.json', { categories: [] });
  const categories = catsData.categories || [];

  categories.forEach((c) => {
    const o = document.createElement('option');
    o.value = c.name;
    o.textContent = c.name;
    cs.appendChild(o);
  });

  const params = new URLSearchParams(location.search);
  if (params.get('category')) {
    const match = categories.find((c) => c.name.toLowerCase() === params.get('category').toLowerCase());
    if (match) cs.value = match.name;
  }

  const tplData = await window.STStore.fetchJSON('data/templates.json', { templates: [] });
  const all = (tplData.templates || []).filter((t) => t.published !== false);

  function renderPills() {
    if (!pillsHost) return;
    const activeCat = cs.value;
    const items = [{ name: 'All', icon: 'fa-border-all' }, ...categories];
    pillsHost.innerHTML = items.map((c) => `
      <button type="button" class="cat-pill ${activeCat === c.name ? 'active' : ''}" data-cat="${esc(c.name)}">
        <i class="fa-solid ${esc(c.icon || 'fa-layer-group')}"></i>
        <span>${esc(c.name)}</span>
      </button>
    `).join('');
    pillsHost.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.onclick = () => {
        cs.value = btn.getAttribute('data-cat');
        const url = cs.value === 'All' ? 'templates.html' : `templates.html?category=${encodeURIComponent(cs.value)}`;
        try { history.replaceState(null, '', url); } catch (_) {}
        renderPills();
        render();
      };
    });
  }

  function renderCard(t) {
    const savedList = JSON.parse(localStorage.getItem('sttw_saved_templates') || '[]');
    const isSaved = savedList.includes(t.id);
    const thumb = t.thumbnail || t.previewImage;
    const thumbHtml = thumb
      ? `<img src="${esc(thumb)}" alt="${esc(t.title)}" loading="lazy">`
      : `<div class="tpl-thumb-bar"><span class="tpl-thumb-dot"></span><span class="tpl-thumb-dot"></span><span class="tpl-thumb-dot"></span></div><i class="fa-solid fa-window-maximize tpl-thumb-icon"></i><span class="tpl-thumb-label">${esc(t.category || 'Website')} Template</span>`;
    return `
      <article class="card card-interactive tpl-card">
        <div class="tpl-thumb">${thumbHtml}</div>
        <div class="tpl-body">
          <div class="tpl-badges">
            <span class="badge">${esc(t.category || 'Website')}</span>
            ${t.licence ? `<span class="badge badge-ok">${esc(t.licence)}</span>` : ''}
            ${t.featured ? '<span class="badge badge-warn">Featured</span>' : ''}
          </div>
          <h3 class="tpl-title">${esc(t.title)}</h3>
          <p class="tpl-desc">${esc(t.description || 'Responsive, clean website template ready to customize and launch.')}</p>
          <div class="tpl-actions">
            <a class="btn btn-sm btn-primary" href="template-details.html?id=${encodeURIComponent(t.id)}"><i class="fa-solid fa-eye"></i> View Details</a>
            ${t.previewUrl ? `<a class="btn btn-sm" href="${esc(t.previewUrl)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i> Preview</a>` : ''}
            <button type="button" class="btn btn-sm" data-sv="${esc(t.id)}"><i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> ${isSaved ? 'Saved' : 'Save'}</button>
          </div>
        </div>
      </article>
    `;
  }

  function render() {
    const q = (s.value || '').toLowerCase().trim();
    const c = cs.value;
    let list = all.filter((t) =>
      (c === 'All' || t.category === c) &&
      [t.title, t.category, t.description, t.licence].join(' ').toLowerCase().includes(q)
    );
    if (so.value === 'featured') list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    if (countEl) {
      countEl.textContent = list.length
        ? `Showing ${list.length} verified template${list.length === 1 ? '' : 's'}${c !== 'All' ? ' in ' + c : ''}`
        : (c !== 'All' ? `0 published templates in ${c} yet` : 'Verified templates launching soon');
    }

    if (list.length) {
      g.innerHTML = list.map(renderCard).join('');
      g.querySelectorAll('[data-sv]').forEach((b) => {
        b.onclick = async () => {
          const u = window.STCloud.getCurrentUser();
          const ok = await window.STCloud.toggleSavedTemplate(u ? u.uid : null, b.dataset.sv);
          b.innerHTML = `<i class="${ok ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> ${ok ? 'Saved' : 'Save'}`;
          window.STShell.toast(ok ? 'Template saved to your favourites.' : 'Removed from saved templates.', 'success');
        };
      });
    } else {
      const activeCatObj = categories.find((x) => x.name === c);
      g.innerHTML = `
        <div class="tpl-empty-card">
          <i class="fa-solid ${activeCatObj ? esc(activeCatObj.icon) : 'fa-layer-group'}" style="font-size:2.4rem;color:var(--st-cyan)"></i>
          <h3>${c !== 'All' ? esc(c) + ' Templates Launching Soon' : 'Verified Templates Launching Soon'}</h3>
          <p>${activeCatObj ? esc(activeCatObj.description) + ' ' : ''}Only reviewed, responsive templates with verified licences are published here. Check back soon or submit your own template through ST Creator Studio.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            ${c !== 'All' ? '<button type="button" class="btn" id="mpResetCatBtn"><i class="fa-solid fa-rotate-left"></i> Show All Categories</button>' : ''}
            <a class="btn btn-primary" href="creator.html"><i class="fa-solid fa-pen-nib"></i> Submit a Template</a>
          </div>
        </div>
      `;
      const resetBtn = document.getElementById('mpResetCatBtn');
      if (resetBtn) {
        resetBtn.onclick = () => {
          cs.value = 'All';
          s.value = '';
          try { history.replaceState(null, '', 'templates.html'); } catch (_) {}
          renderPills();
          render();
        };
      }
    }
  }

  s.oninput = render;
  cs.onchange = () => {
    const url = cs.value === 'All' ? 'templates.html' : `templates.html?category=${encodeURIComponent(cs.value)}`;
    try { history.replaceState(null, '', url); } catch (_) {}
    renderPills();
    render();
  };
  so.onchange = render;

  renderPills();
  render();
});
