/* Gimnasio al Día — service worker de la versión instalable.
   Guarda la app en el equipo en la primera visita para que después abra aunque no haya conexión.
   Solo sirve archivos de su misma carpeta; los datos del gimnasio no pasan por aquí. */
var VERSION = "67402d921e01";
var CACHE = "gimnasio-al-dia-" + VERSION;
var ARCHIVOS = ["demo-co.html", "demo.html", "icono-192.png", "icono-512.png", "index-co.html", "index.html", "manifest-co.webmanifest", "manifest.webmanifest"];

self.addEventListener("install", function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ARCHIVOS).then(function () {
      return c.add("./").then(function () {}, function () {}); // la carpeta sola, si el servidor la entrega
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (claves) {
    return Promise.all(claves.map(function (k) {
      return k.indexOf("gimnasio-al-dia-") === 0 && k !== CACHE ? caches.delete(k) : null;
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (ev) {
  var pedido = ev.request;
  if (pedido.method !== "GET") return;
  var url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  ev.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(pedido, { ignoreSearch: true }).then(function (guardado) {
      if (guardado) return guardado;
      return fetch(pedido).then(function (r) { return r; }, function () {
        if (pedido.mode === "navigate") return c.match(url.pathname.indexOf("-co") >= 0 ? "index-co.html" : "index.html");
        return new Response("", { status: 504, statusText: "Sin conexión" });
      });
    });
  }));
});
