document.addEventListener('DOMContentLoaded', () => {
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  setText('dashSavedCount', JSON.parse(localStorage.getItem('sttw_saved_templates') || '[]').length);
  setText('dashSubCount', JSON.parse(localStorage.getItem('sttw_creator_submissions') || '[]').length);

  const avatarSlot = document.getElementById('dashAvatarSlot');
  const metaEl = document.getElementById('dashUserMeta');
  const badgeEl = document.getElementById('dashProviderBadge');
  const actionsEl = document.getElementById('dashAuthActions');
  const outBtn = document.getElementById('dashSignOutBtn');

  window.STCloud.onAuthChange(async (u) => {
    if (!u) {
      setText('dashUserEmail', 'Guest (Not signed in)');
      setText('dashUserRole', 'Guest');
      if (metaEl) metaEl.textContent = 'Sign in with Google or email to sync your templates and profile.';
      if (avatarSlot) avatarSlot.innerHTML = '<span class="st-avatar-wrap st-avatar-md"><span class="st-avatar-fallback"><i class="fa-solid fa-user"></i></span></span>';
      if (badgeEl) badgeEl.innerHTML = '';
      if (actionsEl) actionsEl.innerHTML = '<a class="btn btn-sm btn-primary" href="login.html">Sign In</a><a class="btn btn-sm" href="register.html">Create Account</a>';
      if (outBtn) outBtn.style.display = 'none';
      return;
    }

    const prof = (await window.STCloud.getUserProfile(u.uid)) || {};
    const isGoogle = window.STCloud.isGoogleUser ? window.STCloud.isGoogleUser(u) : false;
    const googleSvg = (window.STShell && window.STShell.GOOGLE_G_SVG) || '';

    setText('dashUserEmail', prof.displayName || u.displayName || u.email || 'ST Member');
    setText('dashUserRole', prof.role || 'Member');
    const parts = [];
    if (prof.username) parts.push('@' + prof.username);
    if (u.email) parts.push(u.email);
    if (prof.phone) parts.push(prof.phone);
    if (metaEl) metaEl.textContent = parts.join(' • ');

    if (avatarSlot && window.STShell && window.STShell.renderAvatarHTML) {
      avatarSlot.innerHTML = window.STShell.renderAvatarHTML(u, 'st-avatar-lg');
    }
    if (badgeEl) {
      badgeEl.innerHTML = isGoogle
        ? `<span class="st-auth-status-chip">${googleSvg} Signed in with Google</span>`
        : '<span class="st-auth-status-chip"><i class="fa-solid fa-circle-check"></i> Signed in</span>';
    }
    if (actionsEl) {
      actionsEl.innerHTML = '<a class="btn btn-sm" href="profile.html"><i class="fa-solid fa-user-pen"></i> Edit Profile</a>';
    }
    if (outBtn) outBtn.style.display = '';
  });

  if (outBtn) {
    outBtn.onclick = () => window.STCloud.signOut().then(() => {
      if (window.STShell) window.STShell.toast('Signed out successfully.', 'info');
      location.href = 'login.html';
    });
  }
});
