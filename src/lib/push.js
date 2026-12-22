import { getVapidPublicKey, subscribePush, unsubscribePush } from '../api/notifications';

const FALLBACK_VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BGXJMocbw2-MxYDytUmnZ6rErzTsRTJHw5iu6io88-7t1PSJwIglZ722-ipPRaQVR6UZuAzfrhdb_jpKaFVgrvY';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToWebPush(appName = 'HFA App') {
  if (typeof window === 'undefined') return null;
  if (!localStorage.getItem('token')) return null;
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      let publicKey = FALLBACK_VAPID_PUBLIC_KEY;
      try {
        const keyRes = await getVapidPublicKey();
        if (keyRes?.publicKey) publicKey = keyRes.publicKey;
      } catch {
        // use fallback VAPID public key
      }
      if (!publicKey) return null;

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });
    }

    if (subscription) {
      await subscribePush(subscription.toJSON ? subscription.toJSON() : subscription, appName).catch(() => {});
    }
    return subscription;
  } catch (err) {
    console.warn('[WebPush] Subscription skipped:', err?.message || err);
    return null;
  }
}

export async function unsubscribeFromWebPush() {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      if (localStorage.getItem('token')) {
        await unsubscribePush(subscription.endpoint).catch(() => {});
      }
      await subscription.unsubscribe().catch(() => {});
    }
  } catch {
    // ignore
  }
}
