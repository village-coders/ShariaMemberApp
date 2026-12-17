import { io } from 'socket.io-client';

let socket = null;

export function getClientContext() {
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator.standalone === true);

  let client_timezone = '';
  try {
    client_timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    // ignore
  }

  return {
    client_platform: 'app',
    client_mode: isStandalone ? 'pwa' : 'app_web',
    client_app_name: 'Committee App',
    client_timezone
  };
}

export function getSocket(token) {
  if (!token) return null;
  if (!socket) {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'https://backend.hfaportal.company/api';
    const backendUrl = apiBase.replace(/\/api\/?$/, '');
    const ctx = getClientContext();

    socket = io(backendUrl, {
      auth: {
        token,
        client_platform: ctx.client_platform,
        client_mode: ctx.client_mode,
        client_app_name: ctx.client_app_name
      },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500
    });

    socket.on('notification', (data) => {
      window.dispatchEvent(new CustomEvent('hfa-socket-notification', { detail: data }));
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
