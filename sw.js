/* نسخة جديدة من الـservice worker: الصفحة وملف الإصدار من الشبكة الأول، والملفات التقيلة من الكاش */
var CACHE = 'coach-v7';
var NET_FIRST = ['./index.html', './version.json', './manifest.json'];
var SHELL = ['./index.html', './version.json', './manifest.json'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'skipWaiting') { try { self.skipWaiting(); } catch (err) { } }
});
function isDoc(req) {
  if (req.mode === 'navigate') return true;
  var d = req.destination;
  return d === 'document' || d === 'iframe';
}
function netFirst(req) {
  return fetch(new Request(req, { cache: 'no-store' })).then(function (res) {
    if (res && res.status === 200) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
    }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;
  if (isDoc(req) || /\.(json|webmanifest)$/.test(url.pathname)) {
    e.respondWith(netFirst(req));
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
