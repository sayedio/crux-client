import type { Fetcher } from '@/lib/api/fetcher';
import type {
  CreateUserInput,
  PaginationMeta,
  ResetUserPasswordInput,
  Role,
  UpdateUserInput,
  UserDto,
  UserSort,
  UserStatus,
} from '@/shared';

export interface UserListParams {
  q?: string | undefined;
  role?: Role[] | undefined;
  status?: UserStatus[] | undefined;
  sort?: UserSort | undefined;
  page?: number | undefined;
  perPage?: number | undefined;
}

export const createUsersApi = (f: Fetcher) => ({
  list: (p: UserListParams, signal?: AbortSignal) =>
    f<UserDto[], { pagination: PaginationMeta }>('/users', { query: { ...p }, signal }),
  create: (body: CreateUserInput) => f<UserDto>('/users', { method: 'POST', body }),
  update: (id: string, body: UpdateUserInput) => f<UserDto>(`/users/${id}`, { method: 'PATCH', body }),
  resetPassword: (id: string, body: ResetUserPasswordInput) =>
    f(`/users/${id}/password`, { method: 'POST', body }),
});

export type UsersApi = ReturnType<typeof createUsersApi>;
