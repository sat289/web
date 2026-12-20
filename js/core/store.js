window.STStore = (function () {
  const cache = new Map();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  function safeUrl(url) { try { const u = new URL(url, location.origin); if (u.protocol === 'http:' || u.protocol === 'https:') return u.href; } catch (_) {} return ''; }
  async function fetchJSON(path, fallback = null) {
    try { const d = localStorage.getItem('sttw_admin_draft_' + path); if (d) return JSON.parse(d); } catch (_) {}
    if (cache.has(path)) return cache.get(path);
    try { const r = await fetch(path, { cache: 'no-store' }); if (!r.ok) throw Error(r.status); const j = await r.json(); cache.set(path, j); return j; } catch (_) { return fallback; }
  }
  function saveDraft(path, data) {
    const k = 'sttw_admin_draft_' + path, prev = localStorage.getItem(k);
    if (prev) localStorage.setItem('sttw_admin_rollback_' + path, prev);
    localStorage.setItem(k, JSON.stringify(data)); cache.set(path, data);
  }
  function rollbackDraft(path) {
    const prev = localStorage.getItem('sttw_admin_rollback_' + path);
    if (!prev) return false;
    localStorage.setItem('sttw_admin_draft_' + path, prev); cache.delete(path); return true;
  }
  function validateUploadFile(file, allowed = ['.png','.jpg','.jpeg','.webp','.zip','.html','.css','.js','.json'], maxBytes = 10485760) {
    if (!file) return { ok: false, error: 'No file selected.' };
    if (file.size > maxBytes) return { ok: false, error: 'File exceeds 10 MB limit.' };
    const n = String(file.name || '').toLowerCase();
    if (n.includes('..') || n.includes('/') || n.includes('\\')) return { ok: false, error: 'Invalid file name.' };
    if (!allowed.some(ext => n.endsWith(ext))) return { ok: false, error: 'Unsupported file type.' };
    return { ok: true };
  }
  return { esc, safeUrl, fetchJSON, saveDraft, rollbackDraft, validateUploadFile };
})();
