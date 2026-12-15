import type { Fetcher } from '@/lib/api/fetcher';
import type {
  AssignmentDto,
  CreateDoctorInput,
  CreatePatientUnderDoctorInput,
  DoctorDto,
  DoctorFacetsDto,
  DoctorListItemDto,
  DoctorOptionDto,
  DoctorSort,
  DoctorStatus,
  PaginationMeta,
  PatientDto,
  PatientListItemDto,
  PatientSort,
  UpdateDoctorInput,
  Severity,
  CareStatus,
  Gender,
} from '@/shared';

export interface DoctorListParams {
  q?: string | undefined;
  specialization?: string[] | undefined;
  hospital?: string[] | undefined;
  status?: DoctorStatus[] | undefined;
  createdFrom?: string | undefined;
  createdTo?: string | undefined;
  minPatients?: number | undefined;
  maxPatients?: number | undefined;
  sort?: DoctorSort | undefined;
  page?: number | undefined;
  perPage?: number | undefined;
}

export interface DoctorPatientListParams {
  q?: string | undefined;
  condition?: string[] | undefined;
  severity?: Severity[] | undefined;
  careStatus?: CareStatus[] | undefined;
  gender?: Gender[] | undefined;
  intakeFrom?: string | undefined;
  intakeTo?: string | undefined;
  ageMin?: number | undefined;
  ageMax?: number | undefined;
  sort?: PatientSort | undefined;
  page?: number | undefined;
  perPage?: number | undefined;
}

type Paged = { pagination: PaginationMeta };

export const createDoctorsApi = (f: Fetcher) => ({
  list: (p: DoctorListParams, signal?: AbortSignal) =>
    f<DoctorListItemDto[], Paged>('/doctors', { query: { ...p }, signal }),
  get: (id: string, signal?: AbortSignal) => f<DoctorDto>(`/doctors/${id}`, { signal }),
  create: (body: CreateDoctorInput) => f<DoctorDto>('/doctors', { method: 'POST', body }),
  update: (id: string, body: UpdateDoctorInput) => f<DoctorDto>(`/doctors/${id}`, { method: 'PATCH', body }),
  remove: (id: string, version: number) => f(`/doctors/${id}`, { method: 'DELETE', query: { version } }),
  facets: () => f<DoctorFacetsDto>('/doctors/facets'),
  options: (p: { q?: string | undefined; excludePatientId?: string | undefined }, signal?: AbortSignal) =>
    f<DoctorOptionDto[]>('/doctors/options', { query: { ...p, limit: 20 }, signal }),
  patients: (id: string, p: DoctorPatientListParams, signal?: AbortSignal) =>
    f<PatientListItemDto[], Paged>(`/doctors/${id}/patients`, { query: { ...p }, signal }),
  createPatient: (id: string, body: CreatePatientUnderDoctorInput) =>
    f<PatientDto>(`/doctors/${id}/patients`, { method: 'POST', body }),
  linkPatient: (doctorId: string, patientId: string) =>
    f<AssignmentDto>(`/doctors/${doctorId}/patients/${patientId}`, { method: 'PUT' }),
  unlinkPatient: (doctorId: string, patientId: string) =>
    f(`/doctors/${doctorId}/patients/${patientId}`, { method: 'DELETE' }),
});

export type DoctorsApi = ReturnType<typeof createDoctorsApi>;
