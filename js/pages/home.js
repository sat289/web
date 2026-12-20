document.addEventListener('DOMContentLoaded', async () => {
  const esc = window.STStore.esc;
  const hp = await window.STStore.fetchJSON('data/homepage.json', null);
  if (hp && hp.hero) {
    const h1 = document.getElementById('heroHeadline');
    const d = document.getElementById('heroDescription');
    if (h1 && hp.hero.headline) h1.textContent = hp.hero.headline;
    if (d && hp.hero.description) d.textContent = hp.hero.description;
  }

  const cd = await window.STStore.fetchJSON('data/categories.json', { categories: [] });
  const cg = document.getElementById('homeCategoriesGrid');
  if (cg) {
    cg.innerHTML = (cd.categories || []).map((c) => `
      <a class="card card-interactive category-card" href="templates.html?category=${encodeURIComponent(c.name)}">
        <div class="category-icon"><i class="fa-solid ${esc(c.icon)}"></i></div>
        <div>
          <h3 style="font-size:1rem;margin-bottom:4px">${esc(c.name)}</h3>
          <p style="font-size:0.84rem;margin:0">${esc(c.description)}</p>
        </div>
      </a>
    `).join('');
  }

  const td = await window.STStore.fetchJSON('data/templates.json', { templates: [] });
  const pub = (td.templates || []).filter((t) => t.published !== false);

  const renderCard = (t) => {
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
          </div>
          <h3 class="tpl-title">${esc(t.title)}</h3>
          <p class="tpl-desc">${esc(t.description || 'Responsive, clean website template ready to customize and launch.')}</p>
          <div class="tpl-actions">
            <a class="btn btn-sm btn-primary" href="template-details.html?id=${encodeURIComponent(t.id)}"><i class="fa-solid fa-eye"></i> View Details</a>
            ${t.previewUrl ? `<a class="btn btn-sm" href="${esc(t.previewUrl)}" target="_blank" rel="noopener noreferrer">Preview</a>` : ''}
          </div>
        </div>
      </article>
    `;
  };

  const emptyCard = `
    <div class="tpl-empty-card">
      <i class="fa-solid fa-layer-group" style="font-size:2.3rem;color:var(--st-cyan)"></i>
      <h3>Verified Website Templates Launching Soon</h3>
      <p>Every template on ST Template World is tested for mobile responsiveness, clean HTML/CSS/JS code, and verified licence accuracy before publishing.</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="templates.html"><i class="fa-solid fa-layer-group"></i> Explore Marketplace</a>
        <a class="btn" href="creator.html"><i class="fa-solid fa-pen-nib"></i> Submit Your Template</a>
      </div>
    </div>
  `;

  const fg = document.getElementById('homeFeaturedGrid');
  const rg = document.getElementById('homeRecentGrid');
  if (fg) fg.innerHTML = pub.filter((t) => t.featured).slice(0, 6).map(renderCard).join('') || (pub.slice(0, 6).map(renderCard).join('') || emptyCard);
  if (rg) rg.innerHTML = pub.slice(0, 6).map(renderCard).join('') || emptyCard;

  const fd = await window.STStore.fetchJSON('data/faq.json', { faqs: [] });
  const fl = document.getElementById('homeFaqList');
  if (fl) {
    fl.innerHTML = (fd.faqs || []).slice(0, 6).map((f) => `
      <details class="card" style="padding:16px 20px">
        <summary style="font-weight:700;cursor:pointer">${esc(f.question)}</summary>
        <p style="margin:12px 0 0;font-size:0.9rem">${esc(f.answer)}</p>
      </details>
    `).join('');
  }
});
