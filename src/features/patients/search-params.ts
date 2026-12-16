import {
  createLoader,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';
import { endOfDayIso, startOfDayIso } from '@/lib/format/date';
import { parseAsCount, parseAsLocalDate, parseAsPageSize, parseAsPositiveInt } from '@/lib/url-state/parsers';
import {
  CARE_STATUSES,
  GENDERS,
  PATIENT_SORTS,
  SEVERITIES,
  type CareStatus,
  type Gender,
  type Severity,
} from '@/shared';
import type { PatientListParams } from './api';

export const patientSearchParams = {
  q: parseAsString.withDefault(''),
  condition: parseAsArrayOf(parseAsString, ',').withDefault([]),
  severity: parseAsArrayOf(parseAsStringLiteral(SEVERITIES), ',').withDefault([]),
  careStatus: parseAsArrayOf(parseAsStringLiteral(CARE_STATUSES), ',').withDefault([]),
  gender: parseAsArrayOf(parseAsStringLiteral(GENDERS), ',').withDefault([]),
  doctorId: parseAsString,
  unassigned: parseAsBoolean.withDefault(false),
  from: parseAsLocalDate,
  to: parseAsLocalDate,
  ageMin: parseAsCount,
  ageMax: parseAsCount,
  sort: parseAsStringLiteral(PATIENT_SORTS).withDefault('-intakeDate'),
  page: parseAsPositiveInt.withDefault(1),
  perPage: parseAsPageSize.withDefault(20),
  sheet: parseAsStringLiteral(['new', 'edit'] as const),
  edit: parseAsString,
};

export const loadPatientSearchParams = createLoader(patientSearchParams);

export interface PatientUrlState {
  q: string;
  condition: string[];
  severity: Severity[];
  careStatus: CareStatus[];
  gender: Gender[];
  doctorId: string | null;
  unassigned: boolean;
  from: string | null;
  to: string | null;
  ageMin: number | null;
  ageMax: number | null;
  sort: (typeof PATIENT_SORTS)[number];
  page: number;
  perPage: number;
}

export function toPatientListParams(url: PatientUrlState, tz?: string): PatientListParams {
  return {
    q: url.q || undefined,
    condition: url.condition.length ? url.condition : undefined,
    severity: url.severity.length ? url.severity : undefined,
    careStatus: url.careStatus.length ? url.careStatus : undefined,
    gender: url.gender.length ? url.gender : undefined,
    doctorId: url.doctorId ?? undefined,
    unassigned: url.unassigned || undefined,
    intakeFrom: url.from ? startOfDayIso(url.from, tz) : undefined,
    intakeTo: url.to ? endOfDayIso(url.to, tz) : undefined,
    ageMin: url.ageMin ?? undefined,
    ageMax: url.ageMax ?? undefined,
    sort: url.sort,
    page: url.page,
    perPage: url.perPage,
  };
}
