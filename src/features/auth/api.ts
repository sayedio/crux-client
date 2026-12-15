import type { Fetcher } from '@/lib/api/fetcher';
import type { AuthSessionDto, ChangePasswordInput, LoginInput } from '@/shared';

interface CsrfDto {
  csrfToken: string;
}

export const createAuthApi = (f: Fetcher) => ({
  csrf: () => f<CsrfDto>('/auth/csrf'),
  login: (body: LoginInput) => f<AuthSessionDto>('/auth/login', { method: 'POST', body }),
  logout: () => f('/auth/logout', { method: 'POST' }),
  logoutAll: () => f('/auth/logout-all', { method: 'POST' }),
  me: () => f<AuthSessionDto>('/auth/me'),
  changePassword: (body: ChangePasswordInput) => f('/auth/me/password', { method: 'PATCH', body }),
});

export type AuthApi = ReturnType<typeof createAuthApi>;
