import { apiClient } from './client';

export const getNotifications = () => apiClient('/notifications');

export const markNotificationRead = (id) =>
  apiClient(`/notifications/${id}/read`, { method: 'PUT' });

export const markAllNotificationsRead = () =>
  apiClient('/notifications/read-all', { method: 'PUT' });

export const getVapidPublicKey = () =>
  apiClient('/notifications/vapid-public-key');

export const subscribePush = (subscription, app_name) =>
  apiClient('/notifications/subscribe', {
    method: 'POST',
    body: JSON.stringify({ subscription, app_name })
  });

export const unsubscribePush = (endpoint) =>
  apiClient('/notifications/unsubscribe', {
    method: 'POST',
    body: JSON.stringify({ endpoint })
  });
