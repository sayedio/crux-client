import { createLoader, parseAsString, parseAsStringLiteral } from 'nuqs/server';

export const AUDIT_ENTITIES = ['USER', 'DOCTOR', 'PATIENT', 'ASSIGNMENT', 'TAXONOMY', 'SESSION'] as const;

export const auditSearchParams = {
  entity: parseAsStringLiteral(AUDIT_ENTITIES),
  actor: parseAsString,
};

export const loadAuditSearchParams = createLoader(auditSearchParams);
