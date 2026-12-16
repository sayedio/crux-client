import { createLoader, parseAsArrayOf, parseAsString, parseAsStringLiteral } from 'nuqs/server';
import { endOfDayIso, startOfDayIso } from '@/lib/format/date';
import { parseAsLocalDate, parseAsPageSize, parseAsPositiveInt } from '@/lib/url-state/parsers';
import { CARE_STATUSES, PATIENT_SORTS, SEVERITIES } from '@/shared';
import type { DoctorPatientListParams } from './api';

/** The roster on a doctor page has its own `r`-prefixed URL keys so it never collides with other lists. */
export const rosterSearchParams = {
  rq: parseAsString.withDefault(''),
  rcondition: parseAsArrayOf(parseAsString, ',').withDefault([]),
  rseverity: parseAsArrayOf(parseAsStringLiteral(SEVERITIES), ',').withDefault([]),
  rcare: parseAsArrayOf(parseAsStringLiteral(CARE_STATUSES), ',').withDefault([]),
  rfrom: parseAsLocalDate,
  rto: parseAsLocalDate,
  rsort: parseAsStringLiteral(PATIENT_SORTS).withDefault('-intakeDate'),
  rpage: parseAsPositiveInt.withDefault(1),
  rperPage: parseAsPageSize.withDefault(20),
};

export const loadRosterSearchParams = createLoader(rosterSearchParams);

export interface RosterUrlState {
  rq: string;
  rcondition: string[];
  rseverity: (typeof SEVERITIES)[number][];
  rcare: (typeof CARE_STATUSES)[number][];
  rfrom: string | null;
  rto: string | null;
  rsort: (typeof PATIENT_SORTS)[number];
  rpage: number;
  rperPage: number;
}

export function toRosterParams(url: RosterUrlState, tz?: string): DoctorPatientListParams {
  return {
    q: url.rq || undefined,
    condition: url.rcondition.length ? url.rcondition : undefined,
    severity: url.rseverity.length ? url.rseverity : undefined,
    careStatus: url.rcare.length ? url.rcare : undefined,
    intakeFrom: url.rfrom ? startOfDayIso(url.rfrom, tz) : undefined,
    intakeTo: url.rto ? endOfDayIso(url.rto, tz) : undefined,
    sort: url.rsort,
    page: url.rpage,
    perPage: url.rperPage,
  };
}
