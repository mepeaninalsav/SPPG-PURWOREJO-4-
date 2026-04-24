importScripts('https://www.gstatic.com/firebasejs/10.11.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.11.0/firebase-messaging-compat.js');

// These config values will be injected at runtime or you can hardcode them if they are public
// For AI Studio, we'll try to use the ones from public config
// BUT service worker can't import local files easily without a builder
// So we'll fetch the config from an endpoint or just hardcode some placeholders that the user will update
// Actually, I'll provide a way for the app to send the config to the SW or just use the manifest.

// For now, I'll use a generic setup. 
// NOTE: firebase-applet-config.json is public in this repo.

fetch('/firebase-applet-config.json')
  .then(response => response.json())
  .then(firebaseConfig => {
    firebase.initializeApp(firebaseConfig);
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      console.log('[firebase-messaging-sw.js] Received background message ', payload);
      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/icons/icon-192x192.png', // Fallback icon
      };

      self.registration.showNotification(notificationTitle, notificationOptions);
    });
  });
