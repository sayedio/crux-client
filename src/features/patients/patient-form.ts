import type { Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { friendlyMessages } from '@/lib/forms/friendly-resolver';
import type { z } from 'zod';
import { toLocalDateString } from '@/lib/format/date';
import {
  createPatientSchema,
  createPatientUnderDoctorSchema,
  type BloodGroup,
  type CareStatus,
  type Gender,
  type PatientDto,
  type Severity,
} from '@/shared';

/** What the inputs hold: strings everywhere, empty string meaning "not set". */
export interface PatientFormValues {
  name: string;
  dateOfBirth: string;
  gender: Gender | '';
  phone: string;
  email: string;
  bloodGroup: BloodGroup | '';
  address: { line1: string; city: string; state: string; postalCode: string; country: string };
  condition: string;
  severity: Severity;
  careStatus: CareStatus;
  intakeDate: string;
  dischargedAt: string;
  notes: string;
  doctorIds: string[];
}

export const emptyPatientValues = (): PatientFormValues => ({
  name: '',
  dateOfBirth: '',
  gender: '',
  phone: '',
  email: '',
  bloodGroup: '',
  address: { line1: '', city: '', state: '', postalCode: '', country: '' },
  condition: '',
  severity: 'LOW',
  careStatus: 'OUTPATIENT',
  intakeDate: toLocalDateString(new Date()),
  dischargedAt: '',
  notes: '',
  doctorIds: [],
});

export const patientToFormValues = (p: PatientDto): PatientFormValues => ({
  name: p.name,
  dateOfBirth: p.dateOfBirth.slice(0, 10),
  gender: p.gender,
  phone: p.phone,
  email: p.email ?? '',
  bloodGroup: p.bloodGroup ?? '',
  address: {
    line1: p.address?.line1 ?? '',
    city: p.address?.city ?? '',
    state: p.address?.state ?? '',
    postalCode: p.address?.postalCode ?? '',
    country: p.address?.country ?? '',
  },
  condition: p.condition.key,
  severity: p.severity,
  careStatus: p.careStatus,
  intakeDate: p.intakeDate.slice(0, 10),
  dischargedAt: p.dischargedAt ? p.dischargedAt.slice(0, 10) : '',
  notes: p.notes ?? '',
  doctorIds: [],
});

/** Turns empty strings into the nulls and omissions the API contract expects. */
export function normalizePatientValues(v: PatientFormValues, withDoctors: boolean): Record<string, unknown> {
  const address = Object.fromEntries(
    Object.entries(v.address)
      .map(([k, val]) => [k, val.trim()] as const)
      .filter(([, val]) => val !== ''),
  );
  return {
    name: v.name,
    dateOfBirth: v.dateOfBirth,
    gender: v.gender || undefined,
    phone: v.phone,
    email: v.email.trim() === '' ? null : v.email,
    bloodGroup: v.bloodGroup === '' ? null : v.bloodGroup,
    address: Object.keys(address).length === 0 ? null : address,
    condition: v.condition,
    severity: v.severity,
    careStatus: v.careStatus,
    intakeDate: v.intakeDate || undefined,
    dischargedAt: v.careStatus === 'DISCHARGED' && v.dischargedAt ? v.dischargedAt : null,
    notes: v.notes.trim() === '' ? null : v.notes,
    // Only the Patients page can pick doctors. The other schemas are strict and reject the key.
    ...(withDoctors ? { doctorIds: v.doctorIds } : {}),
  };
}

type Output = z.output<typeof createPatientSchema>;

/**
 * The form holds strings while the shared schema wants nulls for empty optionals, so the values are
 * normalized on the way in. Everything else is the same schema the API validates with.
 */
export function patientResolver(withDoctors: boolean): Resolver<PatientFormValues, unknown, Output> {
  const schema = withDoctors ? createPatientSchema : createPatientUnderDoctorSchema;
  const inner = zodResolver(schema as typeof createPatientSchema);
  return async (values, context, options) => {
    const result = await inner(
      normalizePatientValues(values, withDoctors) as never,
      context,
      options as never,
    );
    if (result.errors) friendlyMessages(result.errors as Record<string, unknown>);
    return result as never;
  };
}
