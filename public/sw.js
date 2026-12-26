// Shows the pet's reminders. It does nothing else: no caching, so the app is always the latest version.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let n = {};
  try {
    n = e.data.json().notification || {};
  } catch {
    /* fall through to the default text */
  }
  e.waitUntil(
    self.registration.showNotification(n.title || "Your pet says hi", {
      body: n.body || "",
      icon: "icons/icon-192.png",
      tag: "pet", // a new reminder replaces the last one
      data: { url: n.navigate },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const page = String(e.notification.data?.url).endsWith("#feed") ? "#feed" : "#pet";
  const url = new URL("./" + page, self.registration.scope).href;
  e.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const app = open.find((c) => c.url.startsWith(self.registration.scope) && !c.url.includes("/demo/"));
      if (!app) return self.clients.openWindow(url);
      await app.focus();
      return app.navigate(url).catch(() => {});
    })(),
  );
});
