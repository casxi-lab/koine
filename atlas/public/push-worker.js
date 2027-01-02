// Shows what the verifier on the Mac has sent to this browser (atlas/verifier/pushes.ts), and opens the site at it. The message is declarative
// (`web_push`): iOS shows one itself, this is for a browser that does not. Nothing is fetched, kept or intercepted here, so one is shown when the
// login is over as well (koine/0.4/A02/T03, design rows 63 and 64).

self.addEventListener('push', event => {
  const { title, body, navigate, tag } = event.data.json().notification;
  event.waitUntil(self.registration.showNotification(title, { body, tag, data: navigate }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
