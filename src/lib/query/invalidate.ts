import type { QueryClient } from '@tanstack/react-query';
import { qk } from './query-keys';

/** A doctor was created, edited or deleted: lists, facet counts, pickers and the dashboard are stale. */
export function invalidateAfterDoctorWrite(qc: QueryClient): Promise<unknown> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: qk.doctors.lists() }),
    qc.invalidateQueries({ queryKey: qk.doctors.facets() }),
    qc.invalidateQueries({ queryKey: ['doctors', 'options'] }),
    qc.invalidateQueries({ queryKey: qk.analytics.all }),
  ]);
}

/**
 * A patient, or a link between a patient and a doctor, changed. Doctor patient counts, rosters,
 * patient lists, assignment history and analytics all depend on it, so everything related refetches.
 */
export function invalidateAfterPatientWrite(qc: QueryClient): Promise<unknown> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: qk.patients.all }),
    qc.invalidateQueries({ queryKey: qk.doctors.all }),
    qc.invalidateQueries({ queryKey: qk.analytics.all }),
  ]);
}
