/* Social Manager Service Worker — offline shell + self-refreshing covers */
var OWN = 'social-manager-';
var V = OWN + '20270102sm97r2lift3';
var CORE = [
  'index.html',
  'app.css?v=20270102sm97r2lift3',
  'lift.css?v=20270102sm97r2lift3',
  'app.js?v=20270102sm97r2lift3',
  'fonts/inter-400.woff2',
  'fonts/inter-500.woff2',
  'fonts/inter-600.woff2',
  'fonts/inter-700.woff2',
  'fonts/fraunces.woff2',
  'fonts/archivo.woff2',
  'fonts/sora.woff2',
  'fonts/mono-400.woff2',
  'fonts/mono-500.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V).then(function (c) {
      return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

/* Every app on this host shares one cache store. Only ever remove OUR old versions. */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf(OWN) === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function mine(r, opts) { return caches.open(V).then(function (c) { return c.match(r, opts); }); }
function keep(r, res) {
  if (!res.ok || res.status !== 200) return Promise.resolve(res);
  var cp = res.clone();
  return caches.open(V).then(function (c) { return c.put(r, cp); }).then(function () { return res; }, function () { return res; });
}

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\.mp4$/i.test(u.pathname)) return;

  /* Pages and data: network first. Feed files are not stored here (the app keeps its own saved copy). */
  if (r.mode === 'navigate' || /\.json$/i.test(u.pathname)) {
    e.respondWith(
      fetch(r).then(function (res) {
        return /\.json$/i.test(u.pathname) ? res : keep(r, res);
      }).catch(function () {
        return mine(r, { ignoreSearch: true }).then(function (m) {
          return m || (r.mode === 'navigate' ? mine('index.html') : null) || Response.error();
        }).then(function (m) { return m || Response.error(); });
      })
    );
    return;
  }

  /* Covers: show the saved one at once, re-check it in the background so a replaced cover appears next time. */
  if (/\.(?:jpe?g|png|webp|avif|gif|svg)$/i.test(u.pathname)) {
    var fresh = fetch(r.url, { cache: 'no-cache' }).then(function (res) { return keep(r, res); });
    e.waitUntil(fresh.catch(function () {}));
    e.respondWith(mine(r).then(function (m) { return m || fresh; }));
    return;
  }

  /* Versioned code and fonts: saved copy first. */
  e.respondWith(mine(r).then(function (m) { return m || fetch(r).then(function (res) { return keep(r, res); }); }));
});
