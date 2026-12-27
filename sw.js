// Финансы AdsLAB: только уведомления. Страницы и данные этот файл не запоминает и не перехватывает.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { /* пустое уведомление */ }
  e.waitUntil(self.registration.showNotification(d.t || "Финансы AdsLAB", { body: d.b || "Открой напоминания", icon: "fin2-192.png", badge: "fin2-64.png", tag: d.k || "fin", lang: "ru" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) if (c.url.startsWith(self.registration.scope)) { try { await c.focus(); } catch (x) { /* не дал */ } c.postMessage({ go: "rem" }); return; }
    await self.clients.openWindow(self.registration.scope + "#rem");
  })());
});
