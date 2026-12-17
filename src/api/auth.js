import { apiClient } from './client';
import { getClientContext } from '../lib/socket';

export const login = (username, password, recaptchaToken) => {
  const ctx = getClientContext();
  return apiClient('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({
      username,
      password,
      recaptchaToken,
      ...ctx
    })
  });
};

export const logoutApi = () => {
  const ctx = getClientContext();
  return apiClient('/auth/logout', {
    method: 'POST',
    body: JSON.stringify(ctx)
  }).catch(() => {});
};
