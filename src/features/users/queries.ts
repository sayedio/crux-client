import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { qk } from '@/lib/query/query-keys';
import type { UserListParams, UsersApi } from './api';

export const userListQuery = (api: UsersApi, params: UserListParams) =>
  queryOptions({
    queryKey: qk.users.list({ ...params }),
    queryFn: ({ signal }) => api.list(params, signal),
    placeholderData: keepPreviousData,
  });
