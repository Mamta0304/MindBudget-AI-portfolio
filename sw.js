// Service Worker - MindBudget AI PWA
const CACHE_NAME = 'mindbudget-v1';
const ASSETS = [
  '/', '/index.html', '/login.html', '/dashboard.html', '/expenses.html',
  '/analytics.html', '/budget.html', '/challenges.html', '/reports.html',
  '/profile.html', '/settings.html', '/signup.html',
  '/css/style.css', '/css/auth.css', '/css/dashboard.css',
  '/js/firebase.js', '/js/firestoreService.js', '/js/personality.js',
  '/js/premium.js', '/js/navigation.js', '/js/auth.js', '/js/dashboard.js',
  '/js/expenses.js', '/js/analytics.js', '/js/budget.js',
  '/js/challenges.js', '/js/reports.js', '/js/profile.js', '/js/settings.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
});

self.addEventListener('fetch', e => {
  // Network first, fallback to cache
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});
