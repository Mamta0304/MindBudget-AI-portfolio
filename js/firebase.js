// ========================================
// FIREBASE CONFIGURATION & SERVICES
// MindBudget AI - Production Backend
// ========================================

const firebaseConfig = {
  apiKey: "AIzaSyDjuZ6I4sZllLgkXrKFyZQUWKU31uqJ8o4",
  authDomain: "mindbudgetai-93393.firebaseapp.com",
  projectId: "mindbudgetai-93393",
  storageBucket: "mindbudgetai-93393.firebasestorage.app",
  messagingSenderId: "139870531959",
  appId: "1:139870531959:web:91ff71f04e01ca349f7172",
  measurementId: "G-B4V0MD68QB"
};

let db = null;
let auth = null;
let isFirebaseEnabled = false;

function initializeFirebase() {
  try {
    if (typeof firebase === 'undefined') {
      console.warn('Firebase SDK not loaded, using localStorage');
      isFirebaseEnabled = false;
      return;
    }
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    auth = firebase.auth();
    db = firebase.firestore();
    isFirebaseEnabled = true;
  } catch (e) {
    console.error('Firebase init error:', e);
    isFirebaseEnabled = false;
  }
}

function isFirebaseActive() { return isFirebaseEnabled; }
function getAuth() { return auth; }
function getDb() { return db; }

// AUTH FUNCTIONS
async function signUpWithEmail(email, password, displayName) {
  try {
    if (isFirebaseEnabled) {
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      await cred.user.updateProfile({ displayName });
      await db.collection('users').doc(cred.user.uid).set({
        email, displayName, createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        budget: 0, settings: { currency: 'INR', darkMode: true, notifications: true }
      });
      clearUserData();
      const user = { uid: cred.user.uid, email, displayName, createdAt: new Date().toISOString() };
      localStorage.setItem('user', JSON.stringify(user));
      return { success: true, user };
    } else {
      clearUserData();
      const user = { uid: 'local_' + Date.now(), email, displayName, createdAt: new Date().toISOString() };
      localStorage.setItem('user', JSON.stringify(user));
      return { success: true, user };
    }
  } catch (e) {
    const errorMessages = {
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/invalid-email': 'Invalid email address format.',
      'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
      'auth/network-request-failed': 'Network error. Check your internet connection.'
    };
    const friendly = errorMessages[e.code] || e.message;
    return { success: false, error: friendly };
  }
}

async function loginWithEmail(email, password) {
  try {
    if (isFirebaseEnabled) {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      // Clear previous user's data before loading new user
      clearUserData();
      const user = { uid: cred.user.uid, email: cred.user.email, displayName: cred.user.displayName || email.split('@')[0] };
      localStorage.setItem('user', JSON.stringify(user));
      return { success: true, user };
    } else {
      const saved = JSON.parse(localStorage.getItem('user') || '{}');
      if (saved.email === email) return { success: true, user: saved };
      throw new Error('Invalid credentials');
    }
  } catch (e) {
    // Convert Firebase error codes to friendly messages
    const errorMessages = {
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/invalid-email': 'Invalid email address format.',
      'auth/user-disabled': 'This account has been disabled.',
      'auth/too-many-requests': 'Too many failed attempts. Please wait before trying again.',
      'auth/invalid-credential': 'Incorrect email or password. Please try again.',
      'auth/network-request-failed': 'Network error. Check your internet connection.'
    };
    const friendly = errorMessages[e.code] || e.message;
    return { success: false, error: friendly };
  }
}

async function logoutUser() {
  try {
    // Unsubscribe the Firestore listener BEFORE signing out so it doesn't fire
    // a permission-denied error when Firebase revokes the session.
    if (window._firestoreUnsub) {
      try { window._firestoreUnsub(); } catch(e) {}
      window._firestoreUnsub = null;
    }
    if (isFirebaseEnabled && auth) await auth.signOut();
    clearUserData();
    return { success: true };
  } catch (e) { return { success: false, error: e.message }; }
}

// Clear all user-specific data from localStorage (called on login, signup, logout)
function clearUserData() {
  const user = JSON.parse(localStorage.getItem('user'));
  const uid = user ? user.uid : null;

  // ── ALWAYS remove the auth keys first ──────────────────────────────────────
  // These MUST be removed on every logout/login so the next onAuthStateChanged
  // check doesn't see a stale session and the next enforceAuth() redirects
  // immediately without any flash.
  localStorage.removeItem('user');
  localStorage.removeItem('guestMode');
  localStorage.removeItem('rememberMe');

  // ── Remove well-known plain (non-prefixed) keys ──────────────────────────
  const plainKeys = [
    'expenses', 'budget', 'financialPlan', 'xpData', 'financialGoals',
    'monthlyHistory', 'financialDiary', 'reminderHistory', 'lastReminderTime',
    'checkInShownDate', 'lastStreakCelebrated', 'settings'
  ];
  plainKeys.forEach(k => localStorage.removeItem(k));

  // ── Remove uid-prefixed keys for the CURRENT user only ───────────────────
  if (uid) {
    const prefix = uid + '_';
    Object.keys(localStorage)
      .filter(k => k.startsWith(prefix))
      .forEach(k => localStorage.removeItem(k));
  }

  // ── Remove notification throttle keys ────────────────────────────────────
  Object.keys(localStorage)
    .filter(k => k.startsWith('notif_'))
    .forEach(k => localStorage.removeItem(k));
}

async function resetPassword(email) {
  try {
    if (isFirebaseEnabled) { await auth.sendPasswordResetEmail(email); return { success: true }; }
    return { success: false, error: 'Not available offline' };
  } catch (e) { return { success: false, error: e.message }; }
}

async function loadUserDataFromFirestore() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!isFirebaseEnabled || !user) return;
  const uid = user.uid;
  try {
    // Load user doc (budget, settings, financial plan)
    const doc = await db.collection('users').doc(uid).get();
    if (doc.exists) {
      const data = doc.data();
      if (data.financialPlan) localStorage.setItem(uid + '_financialPlan', JSON.stringify(data.financialPlan));
      if (data.settings) localStorage.setItem(uid + '_settings', JSON.stringify(data.settings));
      if (data.budget) localStorage.setItem(uid + '_budget', data.budget.toString());
    }

    // Load expenses into user-prefixed key
    const snap = await db.collection('users').doc(uid).collection('expenses').orderBy('createdAt', 'desc').get();
    const expenses = [];
    snap.forEach(d => expenses.push({ id: d.id, firestoreId: d.id, ...d.data() }));
    localStorage.setItem(uid + '_expenses', JSON.stringify(expenses));

    // Load goals
    const goalsSnap = await db.collection('users').doc(uid).collection('goals').get();
    const goals = [];
    goalsSnap.forEach(d => goals.push({ ...d.data(), firestoreId: d.id }));
    if (goals.length > 0) localStorage.setItem(uid + '_financialGoals', JSON.stringify(goals));

    // Load diary (last 90 days)
    const diarySnap = await db.collection('users').doc(uid).collection('diary').get();
    const diary = [];
    diarySnap.forEach(d => diary.push(d.data()));
    if (diary.length > 0) {
      diary.sort((a, b) => b.date.localeCompare(a.date));
      localStorage.setItem(uid + '_financialDiary', JSON.stringify(diary.slice(0, 90)));
    }
  } catch (e) { console.error('Load error:', e); }
}

initializeFirebase();
