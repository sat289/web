document.addEventListener('DOMContentLoaded', () => {
  const f = document.getElementById('profileForm');
  if (!f) return;

  const avatarSlot = document.getElementById('profAvatarSlot');
  const headerName = document.getElementById('profHeaderName');
  const headerEmail = document.getElementById('profHeaderEmail');
  const badgeEl = document.getElementById('profProviderBadge');

  window.STCloud.onAuthChange(async (u) => {
    if (!u) {
      if (headerName) headerName.textContent = 'Not signed in';
      if (headerEmail) headerEmail.innerHTML = '<a href="login.html" style="color:var(--st-cyan)">Sign in</a> to load and save your profile.';
      if (avatarSlot) avatarSlot.innerHTML = '<span class="st-avatar-wrap st-avatar-md"><span class="st-avatar-fallback"><i class="fa-solid fa-user"></i></span></span>';
      if (badgeEl) badgeEl.innerHTML = '';
      return;
    }
    const prof = (await window.STCloud.getUserProfile(u.uid)) || {};
    const isGoogle = window.STCloud.isGoogleUser ? window.STCloud.isGoogleUser(u) : false;
    const googleSvg = (window.STShell && window.STShell.GOOGLE_G_SVG) || '';

    if (avatarSlot && window.STShell && window.STShell.renderAvatarHTML) {
      avatarSlot.innerHTML = window.STShell.renderAvatarHTML(u, 'st-avatar-lg');
    }
    if (headerName) headerName.textContent = prof.displayName || u.displayName || 'ST Member';
    if (headerEmail) headerEmail.textContent = u.email || '';
    if (badgeEl) {
      badgeEl.innerHTML = isGoogle
        ? `<span class="st-auth-status-chip">${googleSvg} Signed in with Google</span>`
        : '<span class="st-auth-status-chip"><i class="fa-solid fa-circle-check"></i> Signed in</span>';
    }

    const setVal = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined) el.value = val; };
    setVal('profName', prof.displayName || u.displayName || '');
    setVal('profUsername', prof.username || '');
    setVal('profPhone', prof.phone || '');
    setVal('profRole', prof.role || 'Creator');
    setVal('profBio', prof.bio || '');
  });

  f.onsubmit = async (e) => {
    e.preventDefault();
    const u = window.STCloud.getCurrentUser();
    if (!u) {
      window.STShell.toast('Sign in first to save your profile.', 'warn');
      return;
    }
    const displayName = document.getElementById('profName').value.trim();
    const username = document.getElementById('profUsername').value.trim().replace(/^@+/, '');
    const phone = document.getElementById('profPhone').value.trim();
    const role = document.getElementById('profRole').value;
    const bio = document.getElementById('profBio').value.trim();

    if (displayName && u.updateProfile) {
      try { await u.updateProfile({ displayName }); } catch (_) {}
    }
    await window.STCloud.saveProfile(u, { displayName, username, phone, role, bio });
    if (headerName && displayName) headerName.textContent = displayName;
    window.STShell.toast('Profile saved successfully.', 'success');
  };
});
