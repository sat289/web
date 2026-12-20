/* ST Template World — Firebase Auth/Firestore & Supabase Storage Client */
(function () {
  const SUPABASE_URL = 'https://oyojzhlywoilxtfulrnf.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_dGAC45bCcLisL0HzFPmeqQ_BOjcB3Pq';
  const AUTH_UI_CACHE_KEY = 'sttw_auth_ui_cache';
  const FIREBASE_CFG = {
    apiKey: 'AIzaSyCxXAss0pGa2sAimeG78kNAtdzuaB08PdM',
    authDomain: 'st-developer-d5f35.firebaseapp.com',
    projectId: 'st-developer-d5f35',
    storageBucket: 'st-developer-d5f35.firebasestorage.app',
    messagingSenderId: '998152629215',
    appId: '1:998152629215:web:21016f681b094da609326a',
    measurementId: 'G-0YW8YHJ692'
  };
  let auth = null, db = null, storageClient = null, initialized = false, currentUser = null;

  function init() {
    if (initialized) return;
    initialized = true;
    try {
      if (window.firebase && !window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CFG);
      if (window.firebase && window.firebase.apps.length) {
        auth = window.firebase.auth();
        db = window.firebase.firestore();
        if (auth && window.firebase.auth.Auth && window.firebase.auth.Auth.Persistence) {
          auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
        }
      }
    } catch (_) { auth = null; db = null; }
    try {
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        storageClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      }
    } catch (_) { storageClient = null; }
  }

  function friendlyError(err) {
    const code = (err && err.code) || '';
    if (code.includes('wrong-password') || code.includes('invalid-credential')) return 'Incorrect email or password.';
    if (code.includes('user-not-found')) return 'No account found with that email.';
    if (code.includes('email-already-in-use')) return 'An account with this email already exists.';
    if (code.includes('weak-password')) return 'Choose a password with at least 6 characters.';
    if (code.includes('popup-closed')) return 'Sign-in window closed before completing.';
    if (code.includes('popup-blocked')) return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
    return (err && err.message) || 'Authentication service is temporarily unavailable.';
  }

  function isGoogleUser(user) {
    if (!user) return false;
    if (user._isGoogleCached === true) return true;
    const providers = Array.isArray(user.providerData) ? user.providerData : [];
    return providers.some((p) => p && p.providerId === 'google.com');
  }

  function cacheAuthUser(user) {
    try {
      if (!user) {
        localStorage.removeItem(AUTH_UI_CACHE_KEY);
        return;
      }
      localStorage.setItem(AUTH_UI_CACHE_KEY, JSON.stringify({
        uid: user.uid,
        displayName: user.displayName || '',
        email: user.email || '',
        photoURL: user.photoURL || '',
        _isGoogleCached: isGoogleUser(user)
      }));
    } catch (_) {}
  }

  function getCachedAuthUser() {
    try {
      const raw = localStorage.getItem(AUTH_UI_CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && obj.uid ? obj : null;
    } catch (_) { return null; }
  }

  function getCachedProfile(uid) {
    if (!uid) return null;
    try { return JSON.parse(localStorage.getItem('sttw_profile_' + uid) || 'null'); } catch (_) { return null; }
  }

  function setCachedProfile(uid, data) {
    if (!uid || !data) return;
    try {
      const prev = getCachedProfile(uid) || {};
      localStorage.setItem('sttw_profile_' + uid, JSON.stringify({ ...prev, ...data }));
    } catch (_) {}
  }

  async function saveProfile(user, extra = {}) {
    if (!user) return;
    const payload = {
      email: user.email || '',
      displayName: extra.displayName || user.displayName || '',
      photoURL: user.photoURL || extra.photoURL || '',
      provider: isGoogleUser(user) ? 'google' : (extra.provider || 'password')
    };
    if (extra.username !== undefined) payload.username = extra.username;
    if (extra.phone !== undefined) payload.phone = extra.phone;
    if (extra.role !== undefined) payload.role = extra.role;
    if (extra.bio !== undefined) payload.bio = extra.bio;
    setCachedProfile(user.uid, payload);
    if (!db) return;
    try {
      await db.collection('sttw_users').doc(user.uid).set({
        ...payload,
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (_) {}
  }

  async function getUserProfile(uid) {
    init();
    const cached = getCachedProfile(uid);
    if (!db || !uid) return cached;
    try {
      const d = await db.collection('sttw_users').doc(uid).get();
      if (d.exists) {
        const data = d.data();
        setCachedProfile(uid, data);
        return data;
      }
    } catch (_) {}
    return cached;
  }

  async function checkAdminRole(user) {
    init();
    if (!user) return { isAdmin: false, reason: 'Sign in with the owner Google/email account first.' };
    const ownerUid = window.STSiteConfig && window.STSiteConfig.ownerUid;
    if (ownerUid && user.uid === ownerUid) return { isAdmin: true, source: 'owner-uid-plus-firebase-auth', role: 'owner' };
    try {
      const tr = await user.getIdTokenResult();
      if (tr && tr.claims && tr.claims.admin === true) return { isAdmin: true, source: 'custom-claim', role: 'owner' };
    } catch (_) {}
    if (db) {
      try {
        const doc = await db.collection('sttw_admins').doc(user.uid).get();
        if (doc.exists && doc.data().active === true && ['owner', 'admin'].includes(doc.data().role)) return { isAdmin: true, source: 'firestore-role', role: doc.data().role };
      } catch (error) {
        console.warn('Admin role document could not be read:', error && error.message);
      }
    }
    return { isAdmin: false, reason: 'This signed-in account is not listed as an active administrator.' };
  }

  async function toggleSavedTemplate(uid, templateId) {
    const key = 'sttw_saved_templates';
    let list = []; try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) {}
    const exists = list.includes(templateId);
    list = exists ? list.filter(x => x !== templateId) : [...list, templateId];
    localStorage.setItem(key, JSON.stringify(list));
    if (db && uid) { try { await db.collection('sttw_users').doc(uid).set({ savedTemplates: list }, { merge: true }); } catch (_) {} }
    return !exists;
  }

  async function submitCreatorTemplate(payload) {
    init();
    const record = { ...payload, status: 'pending_review', createdAt: new Date().toISOString() };
    const key = 'sttw_creator_submissions';
    let local = []; try { local = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) {}
    local.unshift(record); localStorage.setItem(key, JSON.stringify(local));
    if (db && currentUser) {
      try {
        await db.collection('sttw_submissions').add({ ...record, uid: currentUser.uid, serverCreatedAt: window.firebase.firestore.FieldValue.serverTimestamp() });
        return { synced: true, record };
      } catch (_) {}
    }
    return { synced: false, record };
  }

  window.STCloud = {
    init,
    isFirebaseReady: () => { init(); return !!auth; },
    isSupabaseReady: () => { init(); return !!storageClient; },
    getCurrentUser: () => currentUser || getCachedAuthUser(),
    getCachedAuthUser,
    isGoogleUser,
    getCachedProfile,
    getDb: () => { init(); return db; },
    getMediaClient: () => { init(); return storageClient; },
    onAuthChange(cb) {
      init();
      const cached = getCachedAuthUser();
      if (!auth) {
        // Fallback to cached auth UI if Firebase script is temporarily offline
        cb(cached);
        return () => {};
      }
      if (cached) cb(cached);
      return auth.onAuthStateChanged((u) => {
        currentUser = u;
        cacheAuthUser(u);
        if (u) saveProfile(u);
        cb(u);
      });
    },
    async signIn(email, password) {
      init();
      if (!auth) throw new Error('Firebase Auth SDK not loaded.');
      try {
        const r = await auth.signInWithEmailAndPassword(email, password);
        currentUser = r.user;
        cacheAuthUser(r.user);
        await saveProfile(r.user);
        return r.user;
      } catch (e) { throw new Error(friendlyError(e)); }
    },
    async signUp(email, password, profileOrName = '') {
      init();
      if (!auth) throw new Error('Firebase Auth SDK not loaded.');
      const extra = typeof profileOrName === 'string' ? { displayName: profileOrName } : (profileOrName || {});
      try {
        const r = await auth.createUserWithEmailAndPassword(email, password);
        if (extra.displayName && r.user.updateProfile) {
          await r.user.updateProfile({ displayName: extra.displayName });
        }
        currentUser = r.user;
        cacheAuthUser(r.user);
        await saveProfile(r.user, { ...extra, provider: 'password' });
        return r.user;
      } catch (e) { throw new Error(friendlyError(e)); }
    },
    async signInGoogle() {
      init();
      if (!auth || !window.firebase) throw new Error('Firebase Auth SDK not loaded.');
      try {
        const provider = new window.firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const r = await auth.signInWithPopup(provider);
        currentUser = r.user;
        cacheAuthUser(r.user);
        await saveProfile(r.user, { provider: 'google', photoURL: r.user.photoURL || '' });
        return r.user;
      } catch (e) { throw new Error(friendlyError(e)); }
    },
    async signOut() {
      init();
      currentUser = null;
      cacheAuthUser(null);
      if (auth) await auth.signOut();
    },
    saveProfile,
    getUserProfile,
    checkAdminRole,
    toggleSavedTemplate,
    submitCreatorTemplate
  };
})();
