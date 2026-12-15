import type { Fetcher } from '@/lib/api/fetcher';
import type { AuditLogDto, CursorMeta } from '@/shared';

export interface AuditListParams {
  entityType?: 'USER' | 'DOCTOR' | 'PATIENT' | 'ASSIGNMENT' | 'TAXONOMY' | 'SESSION' | undefined;
  entityId?: string | undefined;
  actorId?: string | undefined;
  cursor?: string | undefined;
  limit?: number | undefined;
}

export const createAuditApi = (f: Fetcher) => ({
  list: (p: AuditListParams, signal?: AbortSignal) =>
    f<AuditLogDto[], { cursor: CursorMeta }>('/audit-logs', { query: { ...p }, signal }),
});

export type AuditApi = ReturnType<typeof createAuditApi>;
