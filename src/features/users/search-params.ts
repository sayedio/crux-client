import { createLoader, parseAsArrayOf, parseAsString, parseAsStringLiteral } from 'nuqs/server';
import { parseAsPageSize, parseAsPositiveInt } from '@/lib/url-state/parsers';
import { ROLES, USER_SORTS, USER_STATUSES, type Role, type UserStatus } from '@/shared';
import type { UserListParams } from './api';

export const userSearchParams = {
  q: parseAsString.withDefault(''),
  role: parseAsArrayOf(parseAsStringLiteral(ROLES), ',').withDefault([]),
  status: parseAsArrayOf(parseAsStringLiteral(USER_STATUSES), ',').withDefault([]),
  sort: parseAsStringLiteral(USER_SORTS).withDefault('-createdAt'),
  page: parseAsPositiveInt.withDefault(1),
  perPage: parseAsPageSize.withDefault(20),
  sheet: parseAsStringLiteral(['new'] as const),
};

export const loadUserSearchParams = createLoader(userSearchParams);

export interface UserUrlState {
  q: string;
  role: Role[];
  status: UserStatus[];
  sort: (typeof USER_SORTS)[number];
  page: number;
  perPage: number;
}

export function toUserListParams(url: UserUrlState): UserListParams {
  return {
    q: url.q || undefined,
    role: url.role.length ? url.role : undefined,
    status: url.status.length ? url.status : undefined,
    sort: url.sort,
    page: url.page,
    perPage: url.perPage,
  };
}
