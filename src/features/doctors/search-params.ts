import { createLoader, parseAsArrayOf, parseAsString, parseAsStringLiteral } from 'nuqs/server';
import { endOfDayIso, startOfDayIso } from '@/lib/format/date';
import { parseAsCount, parseAsLocalDate, parseAsPageSize, parseAsPositiveInt } from '@/lib/url-state/parsers';
import { DOCTOR_SORTS, DOCTOR_STATUSES, type DoctorStatus } from '@/shared';
import type { DoctorListParams } from './api';

/** Every filter, the sort, the page and the open sheet live in the URL, so any view is a link. */
export const doctorSearchParams = {
  q: parseAsString.withDefault(''),
  specialization: parseAsArrayOf(parseAsString, ',').withDefault([]),
  hospital: parseAsArrayOf(parseAsString, ',').withDefault([]),
  status: parseAsArrayOf(parseAsStringLiteral(DOCTOR_STATUSES), ',').withDefault([]),
  from: parseAsLocalDate,
  to: parseAsLocalDate,
  minPatients: parseAsCount,
  maxPatients: parseAsCount,
  sort: parseAsStringLiteral(DOCTOR_SORTS).withDefault('-createdAt'),
  page: parseAsPositiveInt.withDefault(1),
  perPage: parseAsPageSize.withDefault(20),
  sheet: parseAsStringLiteral(['new', 'edit'] as const),
  edit: parseAsString,
};

export const loadDoctorSearchParams = createLoader(doctorSearchParams);

export interface DoctorUrlState {
  q: string;
  specialization: string[];
  hospital: string[];
  status: DoctorStatus[];
  from: string | null;
  to: string | null;
  minPatients: number | null;
  maxPatients: number | null;
  sort: (typeof DOCTOR_SORTS)[number];
  page: number;
  perPage: number;
}

/** URL state to API params. Dates become the start and end of the day in 	z, as ISO strings. */
export function toDoctorListParams(url: DoctorUrlState, tz?: string): DoctorListParams {
  return {
    q: url.q || undefined,
    specialization: url.specialization.length ? url.specialization : undefined,
    hospital: url.hospital.length ? url.hospital : undefined,
    status: url.status.length ? url.status : undefined,
    createdFrom: url.from ? startOfDayIso(url.from, tz) : undefined,
    createdTo: url.to ? endOfDayIso(url.to, tz) : undefined,
    minPatients: url.minPatients ?? undefined,
    maxPatients: url.maxPatients ?? undefined,
    sort: url.sort,
    page: url.page,
    perPage: url.perPage,
  };
}
