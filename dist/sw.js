self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', () => {
  self.registration.unregister().then(() => {
    self.clients.matchAll({ includeUncontrolled: true }).then((clients) => {
      clients.forEach((client) => {
        if (client.url) {
          try {
            client.navigate(client.url);
          } catch (e) {
            console.error('Error navigating client:', e);
          }
        }
      });
    });
  });
});
