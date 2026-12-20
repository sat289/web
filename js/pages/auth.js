document.addEventListener('DOMContentLoaded', () => {
  const lf = document.getElementById('loginForm');
  const rf = document.getElementById('registerForm');
  const af = document.getElementById('adminLoginForm');
  const gb = document.getElementById('googleAuthBtn');
  const msg = document.getElementById('authMsg');
  const loggedInCard = document.getElementById('authLoggedInCard');
  const formWrap = document.getElementById('authFormWrap');

  const esc = (s) => (window.STStore ? window.STStore.esc(s) : String(s || ''));
  const showMsg = (text, isErr) => {
    if (!msg) return;
    msg.textContent = text;
    msg.style.color = isErr ? '#fb7185' : '#34d399';
  };

  // Password visibility toggles
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.onclick = () => {
      const target = document.getElementById(btn.getAttribute('data-toggle-pw'));
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.innerHTML = show ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
    };
  });

  function renderLoggedInState(u) {
    if (!loggedInCard) return;
    if (!u) {
      loggedInCard.classList.remove('visible');
      loggedInCard.innerHTML = '';
      if (formWrap) formWrap.style.display = '';
      return;
    }
    const isGoogle = window.STCloud && window.STCloud.isGoogleUser ? window.STCloud.isGoogleUser(u) : false;
    const avatar = window.STShell && window.STShell.renderAvatarHTML
      ? window.STShell.renderAvatarHTML(u, 'st-avatar-lg')
      : '';
    const googleSvg = (window.STShell && window.STShell.GOOGLE_G_SVG) || '';
    const statusLabel = isGoogle
      ? `${googleSvg} Signed in with Google`
      : '<i class="fa-solid fa-circle-check"></i> Currently signed in';
    const primaryHref = af ? 'admin.html' : 'dashboard.html';
    const primaryLabel = af ? 'Open Admin Studio' : 'Go to Dashboard';

    loggedInCard.innerHTML = `
      <div class="auth-logged-in-top">
        ${avatar}
        <div class="auth-logged-in-meta">
          <strong>${esc(u.displayName || 'ST Member')}</strong>
          <small>${esc(u.email || '')}</small>
          <span class="st-auth-status-chip">${statusLabel}</span>
        </div>
      </div>
      <div class="auth-logged-in-actions">
        <a class="btn btn-sm btn-primary" href="${primaryHref}"><i class="fa-solid fa-arrow-right"></i> ${primaryLabel}</a>
        ${af ? '' : '<a class="btn btn-sm" href="profile.html"><i class="fa-solid fa-user-pen"></i> Profile</a>'}
        <button type="button" class="btn btn-sm btn-danger" id="authPageSignOutBtn"><i class="fa-solid fa-right-from-bracket"></i> Sign Out</button>
      </div>
    `;
    loggedInCard.classList.add('visible');
    if (formWrap) formWrap.style.display = 'none';

    const outBtn = document.getElementById('authPageSignOutBtn');
    if (outBtn) {
      outBtn.onclick = async () => {
        await window.STCloud.signOut();
        if (window.STShell) window.STShell.toast('Signed out. You can sign in with another account.', 'info');
        renderLoggedInState(null);
      };
    }
  }

  if (window.STCloud && window.STCloud.onAuthChange) {
    window.STCloud.onAuthChange((u) => renderLoggedInState(u));
  }

  if (lf) {
    lf.onsubmit = async (e) => {
      e.preventDefault();
      showMsg('Signing in…', false);
      try {
        const u = await window.STCloud.signIn(
          document.getElementById('authEmail').value.trim(),
          document.getElementById('authPassword').value
        );
        try { sessionStorage.setItem('sttw_welcome_toast', `Welcome back, ${u.displayName || u.email}!`); } catch (_) {}
        showMsg('Signed in! Opening your dashboard…', false);
        location.href = 'dashboard.html';
      } catch (er) {
        showMsg(er.message, true);
      }
    };
  }

  if (rf) {
    rf.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('authName').value.trim();
      const username = (document.getElementById('authUsername') ? document.getElementById('authUsername').value.trim() : '');
      const email = document.getElementById('authEmail').value.trim();
      const phone = (document.getElementById('authPhone') ? document.getElementById('authPhone').value.trim() : '');
      const role = (document.getElementById('authRole') ? document.getElementById('authRole').value : 'Creator');
      const pw = document.getElementById('authPassword').value;
      const cpw = document.getElementById('authConfirmPassword') ? document.getElementById('authConfirmPassword').value : pw;

      if (pw !== cpw) {
        showMsg('Passwords do not match. Please re-enter.', true);
        return;
      }
      showMsg('Creating your account…', false);
      try {
        const u = await window.STCloud.signUp(email, pw, {
          displayName: name,
          username: username.replace(/^@+/, ''),
          phone,
          role
        });
        try { sessionStorage.setItem('sttw_welcome_toast', `Account created! Welcome, ${name || u.email}!`); } catch (_) {}
        showMsg('Account created! Opening your dashboard…', false);
        location.href = 'dashboard.html';
      } catch (er) {
        showMsg(er.message, true);
      }
    };
  }

  if (af) {
    af.onsubmit = async (e) => {
      e.preventDefault();
      showMsg('Verifying administrator credentials…', false);
      try {
        const u = await window.STCloud.signIn(
          document.getElementById('authEmail').value.trim(),
          document.getElementById('authPassword').value
        );
        const r = await window.STCloud.checkAdminRole(u);
        if (!r.isAdmin) {
          showMsg(r.reason, true);
          return;
        }
        location.href = 'admin.html';
      } catch (er) {
        showMsg(er.message, true);
      }
    };
  }

  if (gb) {
    gb.onclick = async () => {
      showMsg('Connecting to Google…', false);
      try {
        const u = await window.STCloud.signInGoogle();
        if (af) {
          const r = await window.STCloud.checkAdminRole(u);
          if (!r.isAdmin) {
            showMsg(r.reason, true);
            return;
          }
          location.href = 'admin.html';
          return;
        }
        try { sessionStorage.setItem('sttw_welcome_toast', `Signed in with Google as ${u.displayName || u.email}`); } catch (_) {}
        showMsg('Signed in with Google! Redirecting…', false);
        location.href = 'dashboard.html';
      } catch (er) {
        showMsg(er.message, true);
      }
    };
  }
});
