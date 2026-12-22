import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AuthContext } from './AuthContext';
import { getNotifications, markNotificationRead } from '../api/notifications';
import { getLogsheets, isExtensionLogsheet } from '../api/logsheets';
import { subscribeToWebPush } from '../lib/push';

export const NotificationContext = createContext(null);

const LOGSHEET_NOTIFICATION_RE = /\b(logsheet|logsheets|extension logsheet|signatory|signatories|committee signature|awaiting signature)\b/i;

export const NOTIFICATION_CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'signature', label: 'Awaiting Signature' },
  { key: 'extension', label: 'Extension Logsheets' },
  { key: 'updates', label: 'Updates' }
];

function classifyLogsheetNotification(n) {
  const text = `${n?.title || ''} ${n?.message || ''}`.toLowerCase();
  if (/\bextension\b/.test(text)) {
    return { category: 'extension', categoryLabel: 'Extension Logsheets' };
  }
  if (/\b(awaiting signature|signatory|committee signature|logsheet)\b/.test(text)) {
    return { category: 'signature', categoryLabel: 'Awaiting Signature' };
  }
  return { category: 'updates', categoryLabel: 'Updates' };
}

function isLogsheetNotification(n) {
  if (!n) return false;
  const link = String(n.link || '').toLowerCase();
  if (link.startsWith('/tickets') || link.startsWith('/ticket')) return false;
  const text = `${n.title || ''} ${n.message || ''} ${n.link || ''}`;
  return LOGSHEET_NOTIFICATION_RE.test(text);
}

function showDeviceNotification(title, body, url = '/') {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    if (navigator.serviceWorker?.ready) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          data: { url },
          tag: `hfa-${title}-${body}`.slice(0, 60)
        });
      }).catch(() => {});
    } else {
      new Notification(title, { body, icon: '/pwa-192x192.png' });
    }
  } catch {
    // ignore
  }
}

export function NotificationProvider({ children }) {
  const { user, token } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [todoItems, setTodoItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [liveAlert, setLiveAlert] = useState(null);
  const [deviceAlertPermission, setDeviceAlertPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const seenIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

  const fetchAll = useCallback(async () => {
    if (!user || !token) return;
    try {
      const [notifRes, lsRes] = await Promise.all([
        getNotifications().catch(() => ({ data: [], unreadCount: 0 })),
        getLogsheets({ status: 'Waiting for Signature,waiting for signature,Waiting For Signature,waiting_for_signature,Waiting_For_Signature' }).catch(() => ({ data: [] }))
      ]);

      const rawNotifList = Array.isArray(notifRes?.data) ? notifRes.data : [];
      const notifList = rawNotifList
        .filter(isLogsheetNotification)
        .map(n => ({ ...n, ...classifyLogsheetNotification(n) }));
      const serverUnread = notifList.filter(n => !n.is_read).length;

      const allLs = Array.isArray(lsRes?.data) ? lsRes.data : (Array.isArray(lsRes) ? lsRes : []);
      const pendingLs = allLs.filter(l => {
        const statusLower = (l.status || '').toLowerCase().replace(/_/g, ' ').trim();
        if (['bin', 'deleted', 'archived', 'draft'].some(s => statusLower.includes(s))) return false;
        if (isExtensionLogsheet(l)) {
          if (['completed', 'done', 'approved', 'signed'].some(s => statusLower === s || statusLower.includes('completed') || statusLower.includes('done'))) return false;
          const isSingle = l.signatures_required === 1 || l.extension_duration_type === '30_days';
          return isSingle ? !l.single_signature : [l.mufti_signature, l.mufti2_signature, l.manager_signature, l.ceo_signature].filter(Boolean).length < 4;
        }
        return statusLower.includes('waiting for signature');
      });

      const todos = pendingLs.map(l => {
        const isExt = isExtensionLogsheet(l);
        const ref = l.logsheet_number || l.application_number || l.direct_ref || `LOG-${String(l._id).slice(-6).toUpperCase()}`;
        return {
          id: `todo-${l._id || l.id}`,
          title: isExt ? '⏳ Extension Logsheet Awaiting Signature' : '✍️ Logsheet Awaiting Signature',
          message: `${l.company_name || 'Applicant Company'} (${ref}) requires your signature.`,
          route: `/logsheet/${l._id || l.id}`,
          routeState: { logsheet: l },
          created_at: l.created_at || l.createdAt,
          type: isExt ? 'warning' : 'info',
          category: isExt ? 'extension' : 'signature',
          categoryLabel: isExt ? 'Extension Logsheets' : 'Awaiting Signature'
        };
      });

      // Detect newly arrived notifications or tasks after initial load
      const currentUnread = notifList.filter(n => !n.is_read);
      if (initializedRef.current) {
        const newNotif = currentUnread.find(n => !seenIdsRef.current.has(String(n._id)));
        const newTodo = todos.find(t => !seenIdsRef.current.has(t.id));

        if (newNotif) {
          setLiveAlert({
            id: newNotif._id,
            title: newNotif.title,
            message: newNotif.message,
            route: newNotif.link || '/',
            type: newNotif.type || 'info'
          });
          navigator.vibrate?.([80, 40, 80]);
          showDeviceNotification(newNotif.title, newNotif.message, newNotif.link || '/');
        } else if (newTodo) {
          setLiveAlert({
            id: newTodo.id,
            title: newTodo.title,
            message: newTodo.message,
            route: newTodo.route,
            routeState: newTodo.routeState,
            type: newTodo.type
          });
          navigator.vibrate?.([80, 40, 80]);
          showDeviceNotification(newTodo.title, newTodo.message, newTodo.route);
        }
      }

      notifList.forEach(n => seenIdsRef.current.add(String(n._id)));
      todos.forEach(t => seenIdsRef.current.add(t.id));
      initializedRef.current = true;

      setNotifications(notifList);
      setUnreadCount(serverUnread);
      setTodoItems(todos);

      const totalCount = serverUnread + todos.length;
      if (totalCount > 0) {
        navigator.setAppBadge?.(totalCount).catch?.(() => {});
      } else {
        navigator.clearAppBadge?.().catch?.(() => {});
      }
    } catch {
      // ignore polling errors
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (!user || !token) {
      setNotifications([]);
      setUnreadCount(0);
      setTodoItems([]);
      setLiveAlert(null);
      initializedRef.current = false;
      seenIdsRef.current.clear();
      return;
    }

    setLoading(true);
    fetchAll();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      subscribeToWebPush('Committee App');
    }

    const interval = setInterval(fetchAll, 25000);
    const onFocus = () => fetchAll();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchAll();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('hfa-socket-notification', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('hfa-socket-notification', onFocus);
    };
  }, [user, token, fetchAll]);

  const markAsRead = async (id) => {
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, is_read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    try {
      await markNotificationRead(id);
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read && n._id).map(n => n._id);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      if (unreadIds.length > 0) {
        await Promise.allSettled(unreadIds.map(id => markNotificationRead(id)));
      }
    } catch {
      // ignore
    }
  };

  const requestDeviceAlerts = async () => {
    if (!user || !token) return 'denied';
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    const perm = await Notification.requestPermission();
    setDeviceAlertPermission(perm);
    if (perm === 'granted') {
      await subscribeToWebPush('Committee App');
      showDeviceNotification('Push Notifications Enabled', 'You will now receive instant HFA Committee alerts even when the app is closed.', '/');
    }
    return perm;
  };

  const dismissLiveAlert = () => setLiveAlert(null);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        todoItems,
        todoCount: todoItems.length,
        totalBadgeCount: unreadCount + todoItems.length,
        notificationCategories: NOTIFICATION_CATEGORIES,
        loading,
        liveAlert,
        dismissLiveAlert,
        refreshNotifications: fetchAll,
        markAsRead,
        markAllAsRead,
        deviceAlertPermission,
        requestDeviceAlerts
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
