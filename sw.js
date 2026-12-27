// Tiene l'app sull'iPad: si apre anche senza rete. Cambiare V a ogni nuova versione, insieme al numero nel menu di index.html.
const V = "ddl-3", FILE = ["./", "index.html", "manifest.webmanifest", "icona-180.png", "icona-512.png", "stile.css", "calcoli.js", "pdf.js", "app.js", "lib/jspdf.umd.min.js", "lib/jspdf.plugin.autotable.min.js", "lib/caratteri.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILE.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.startsWith("ddl-")).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => e.request.method === "GET" && e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
