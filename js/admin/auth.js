window.STAdminAuth = {
  verifyAccess() {
    const g = document.getElementById('adminAuthGate');
    const s = document.getElementById('adminAppShell');
    if (!g || !s) return;
    const logoImg = '<img src="images/logo-emblem.png" alt="ST Template World Logo" width="56" height="56" style="width:56px;height:56px;border-radius:14px;background:#050a18;padding:5px;border:1px solid var(--border-strong);margin:0 auto 12px;display:block">';
    g.style.display = 'block';
    g.innerHTML = `<div class="card" style="max-width:520px;margin:70px auto;text-align:center">${logoImg}<h2>Checking secure admin sign-in…</h2><p class="muted">Please wait while Firebase verifies your account.</p></div>`;
    s.style.display = 'none';
    if (!window.STCloud || !window.STCloud.isFirebaseReady()) {
      g.innerHTML = `<div class="card" style="max-width:520px;margin:70px auto;text-align:center">${logoImg}<h2>Admin sign-in unavailable</h2><p>Firebase Auth did not load. Check your connection and reload this page.</p><a class="btn btn-primary" href="admin-login.html">Admin Login</a></div>`;
      return;
    }
    window.STCloud.onAuthChange(async (u) => {
      if (!u) {
        g.style.display = 'block';
        s.style.display = 'none';
        g.innerHTML = `<div class="card" style="max-width:520px;margin:70px auto;text-align:center">${logoImg}<h2>ST Control Center — Restricted</h2><p>Sign in with the Firebase account belonging to the owner UID.</p><a class="btn btn-primary" href="admin-login.html">Admin Login</a></div>`;
        return;
      }
      try {
        const rc = await window.STCloud.checkAdminRole(u);
        if (!rc.isAdmin) {
          g.style.display = 'block';
          s.style.display = 'none';
          g.innerHTML = `<div class="card" style="max-width:580px;margin:70px auto;text-align:center">${logoImg}<span class="badge badge-danger">Access Denied</span><h2 style="margin-top:10px">Admin Role Not Verified</h2><p>Signed in account UID: <code>${window.STStore.esc(u.uid)}</code></p><p class="muted">Use the Firebase account that matches the configured owner UID, or ask the owner to grant an admin role.</p><button class="btn btn-danger" id="adminDenyOut">Sign Out</button></div>`;
          document.getElementById('adminDenyOut').onclick = () => window.STCloud.signOut().then(() => location.href = 'admin-login.html');
          return;
        }
        g.style.display = 'none';
        s.style.display = 'grid';
        const b = document.getElementById('adminUserBadge');
        if (b) b.textContent = (u.email || u.uid) + ' (' + (rc.role || 'admin') + ')';
        window.STAdminCore && window.STAdminCore.bootAll();
        const out = document.getElementById('adminSignOutBtn');
        if (out) out.onclick = () => window.STCloud.signOut().then(() => location.href = 'admin-login.html');
      } catch (err) {
        g.style.display = 'block';
        s.style.display = 'none';
        g.innerHTML = `<div class="card" style="max-width:520px;margin:70px auto;text-align:center">${logoImg}<h2>Could not verify admin access</h2><p>${window.STStore.esc(err.message || 'Unknown authentication error')}</p><a class="btn btn-primary" href="admin-login.html">Back to Login</a></div>`;
      }
    });
  }
};
