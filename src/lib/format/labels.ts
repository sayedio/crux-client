import type { CareStatus, DoctorStatus, EndReason, Gender, Role, Severity, UserStatus } from '@/shared';

/** One map per enum. The UI never shows a raw enum value. */

export const DOCTOR_STATUS_LABELS: Record<DoctorStatus, string> = {
  ACTIVE: 'Active',
  ON_LEAVE: 'On leave',
  INACTIVE: 'Inactive',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const SEVERITY_RANK: Record<Severity, 1 | 2 | 3 | 4> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

export const CARE_STATUS_LABELS: Record<CareStatus, string> = {
  ADMITTED: 'Admitted',
  OUTPATIENT: 'Outpatient',
  DISCHARGED: 'Discharged',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
  UNDISCLOSED: 'Prefer not to say',
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  VIEWER: 'Viewer',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Active',
  DISABLED: 'Disabled',
};

export const END_REASON_LABELS: Record<EndReason, string> = {
  REMOVED_FROM_DOCTOR: 'Removed from the doctor\u2019s list',
  PATIENT_DELETED: 'Patient was deleted',
};

/** Turns an enum map into select/segmented options in the map's declared order. */
export function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

export const BLOOD_GROUP_OPTIONS: { value: string; label: string }[] = [
  ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => ({ value: g, label: g })),
  { value: 'UNKNOWN', label: 'Unknown' },
];
