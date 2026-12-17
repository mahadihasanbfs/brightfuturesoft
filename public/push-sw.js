// Shows website push notifications and opens the right dashboard page when one is clicked.
self.addEventListener("push", (event) => {
      let data = {}
      try { data = event.data.json() } catch { /* not JSON */ }
      event.waitUntil(self.registration.showNotification(data.title || "Bright Future Soft", { body: data.body || "", icon: "/logo.png", badge: "/logo.png", data: { url: data.url || "/dashboard/home" } }))
})
self.addEventListener("notificationclick", (event) => {
      event.notification.close()
      const url = new URL(event.notification.data?.url || "/dashboard/home", self.location.origin).href
      event.waitUntil((async () => {
            const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
            const tab = open.find((c) => c.url.startsWith(self.location.origin))
            if (!tab) return self.clients.openWindow(url)
            await tab.focus()
            return tab.navigate(url).catch(() => self.clients.openWindow(url))
      })())
})
