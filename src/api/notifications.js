import { apiClient } from './client';

export const getNotifications = () => apiClient('/notifications');

export const markNotificationRead = (id) =>
  apiClient(`/notifications/${id}/read`, { method: 'PUT' });

export const markAllNotificationsRead = () =>
  apiClient('/notifications/read-all', { method: 'PUT' });
