// Offline support. On install, the service worker caches the site shell and,
// by reading the three index files, every lesson, grammar page and word list.
// Requests go to the network first, so updates show up straight away when
// online; the cached copy is used when offline. Fonts are cached on first use.

// Change this name whenever lessons, grammar pages or lists are added, so that
// installed copies download the new files for offline use.
var CACHE = "polish-v1";
var SHELL = [
  "./", "index.html", "lesson.html", "grammar.html", "lexicon.html",
  "css/style.css", "js/common.js", "js/home.js", "js/reader.js", "js/grammar.js", "js/lexicon.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "lessons/index.json", "grammar/index.json", "lexicon/index.json"
];

function contentFiles() {
  return Promise.all([
    fetch("lessons/index.json").then(function (r) { return r.json(); }),
    fetch("grammar/index.json").then(function (r) { return r.json(); }),
    fetch("lexicon/index.json").then(function (r) { return r.json(); })
  ]).then(function (r) {
    var files = [];
    r[0].units.forEach(function (u) { u.lessons.forEach(function (l) { files.push("lessons/" + l.id + ".json"); }); });
    r[1].topics.forEach(function (t) { if (t.status === "ready") files.push("grammar/" + t.id + ".json"); });
    r[2].lists.forEach(function (l) { files.push("lexicon/" + l.id + ".json"); });
    return files;
  });
}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(SHELL).then(contentFiles).then(function (files) { return cache.addAll(files); });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  // Google Fonts: cache first, since the files never change.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) { cache.put(req, res.clone()); return res; });
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Site files: network first, cache as fallback. Query strings (?id=…) are
  // ignored when looking in the cache, so lesson.html?id=x finds lesson.html.
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(url.origin + url.pathname, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match("index.html");
    });
  }));
});
