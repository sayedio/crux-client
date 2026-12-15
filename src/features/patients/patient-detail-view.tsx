'use client';

import { useQuery } from '@tanstack/react-query';
import { History, Mail, MapPin, Pencil, Phone, Trash2, UserMinus } from 'lucide-react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { ErrorState } from '@/components/feedback/error-state';
import { SignBand } from '@/components/layout/sign-band';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { SeverityMeter } from '@/components/ui/severity-meter';
import { Tag } from '@/components/ui/tag';
import { auditApi } from '@/features/audit/client';
import { auditFeedQuery } from '@/features/audit/queries';
import { useCan } from '@/features/auth/session-provider';
import { doctorsApi } from '@/features/doctors/client';
import { doctorOptionsQuery } from '@/features/doctors/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/cn';
import { CARE_STATUS_LABELS, GENDER_LABELS } from '@/lib/format/labels';
import { formatAge, withDoctorPrefix } from '@/lib/format/person';
import { formatPhone, telHref } from '@/lib/format/phone';
import { DateText } from '@/lib/format/time';
import { asRoute } from '@/lib/routes';
import type { AssignmentDto, AuditLogDto } from '@/shared';
import { patientsApi } from './client';
import { useAddDoctorToPatient, useDeletePatient, useRemoveDoctorFromPatient } from './mutations';
import { PatientSheet } from './patient-sheet';
import { patientAssignmentsQuery, patientDetailQuery } from './queries';

const MAX_DOCTORS = 10;
const sheetParser = parseAsStringLiteral(['edit'] as const);

function Card({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="panel p-5 sm:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-title-3">
          {title}
        </h2>
        {aside && <span className="tnum text-body text-ink-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Fact({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-body">{children}</dd>
    </div>
  );
}

interface HistoryEvent {
  id: string;
  at: string;
  text: React.ReactNode;
  by?: string | undefined;
}

function buildHistory(assignments: AssignmentDto[], audit: AuditLogDto[]): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  for (const a of assignments) {
    const name = withDoctorPrefix(a.doctor.name);
    events.push({
      id: `${a.id}-start`,
      at: a.assignedAt,
      text: `Added to ${name}'s list`,
      by: a.assignedBy?.name,
    });
    if (a.status === 'ENDED' && a.endedAt) {
      events.push({
        id: `${a.id}-end`,
        at: a.endedAt,
        text:
          a.endReason === 'PATIENT_DELETED' ? `Removed from ${name}'s list` : `Removed from ${name}'s list`,
        by: a.endedBy?.name,
      });
    }
  }
  for (const log of audit) {
    events.push({ id: log.id, at: log.createdAt, text: log.summary, by: log.actor?.name });
  }
  return events.sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());
}

export function PatientDetailView({ patientId }: { patientId: string }) {
  const can = useCan();
  const router = useRouter();
  const [sheet, setSheet] = useQueryState('sheet', sheetParser);

  const detail = useQuery(patientDetailQuery(patientsApi, patientId));
  const assignments = useQuery(patientAssignmentsQuery(patientsApi, patientId));
  const canAudit = can('audit:read');
  const audit = useQuery({
    ...auditFeedQuery(auditApi, { entityType: 'PATIENT', entityId: patientId, limit: 20 }),
    enabled: canAudit,
  });

  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [showAllHistory, setShowAllHistory] = React.useState(false);
  const [notesOpen, setNotesOpen] = React.useState(false);
  const [doctorQuery, setDoctorQuery] = React.useState('');
  const debouncedDoctorQuery = useDebouncedValue(doctorQuery, 250);

  const deletePatient = useDeletePatient({ onDeleted: () => router.replace('/patients') });
  const addDoctor = useAddDoctorToPatient(patientId);
  const removeDoctor = useRemoveDoctorFromPatient(patientId);
  const doctorResults = useQuery({
    ...doctorOptionsQuery(doctorsApi, debouncedDoctorQuery, patientId),
    enabled: can('assignment:manage'),
  });

  const patient = detail.data;
  if (detail.isError && !patient) {
    return (
      <ErrorState
        title="Couldn't load this patient"
        error={detail.error}
        onRetry={() => void detail.refetch()}
      />
    );
  }
  if (!patient) return null;

  const active = (assignments.data ?? []).filter((a) => a.status === 'ACTIVE');
  const history = buildHistory(assignments.data ?? [], audit.data ?? []);
  const visibleHistory = showAllHistory ? history : history.slice(0, 8);
  const atLimit = active.length >= MAX_DOCTORS;
  const address = patient.address ? Object.values(patient.address).filter(Boolean).join(', ') : '';
  const longNotes = (patient.notes?.split('\n').length ?? 0) > 6 || (patient.notes?.length ?? 0) > 420;

  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="scrub"
        title={patient.name}
        parent={{ href: asRoute('/patients'), label: 'Patients' }}
        leading={<Avatar name={patient.name} zone="scrub" size="lg" />}
        fetching={detail.isFetching && !detail.isLoading}
        actions={
          <>
            {can('patient:update') && (
              <Button variant="secondary" onClick={() => void setSheet('edit')}>
                <Pencil /> Edit
              </Button>
            )}
            {can('patient:delete') && (
              <Button variant="danger-ghost" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-body md:ps-[62px]">
          <span className="tnum text-label font-normal text-ink-muted">{patient.code}</span>
          <span>
            <span className="text-ink-muted">Age </span>
            <span className="tnum">{formatAge(patient.age, patient.dateOfBirth)}</span>
          </span>
          <span>
            <span className="text-ink-muted">Sex </span>
            {GENDER_LABELS[patient.gender]}
          </span>
          <SeverityMeter level={patient.severity} />
          <span>{CARE_STATUS_LABELS[patient.careStatus]}</span>
        </div>
      </SignBand>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card id="care-heading" title="Care">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Fact label="Condition">
              <Tag zone="scrub">{patient.condition.label}</Tag>
            </Fact>
            <Fact label="Severity">
              <SeverityMeter level={patient.severity} />
            </Fact>
            <Fact label="Care status">{CARE_STATUS_LABELS[patient.careStatus]}</Fact>
            <Fact label="Intake date">
              <DateText value={patient.intakeDate} />
            </Fact>
            {patient.dischargedAt && (
              <Fact label="Discharged">
                <DateText value={patient.dischargedAt} />
              </Fact>
            )}
            {patient.bloodGroup && patient.bloodGroup !== 'UNKNOWN' && (
              <Fact label="Blood group">{patient.bloodGroup}</Fact>
            )}
            <Fact label="Notes" className="sm:col-span-2">
              {patient.notes ? (
                <>
                  <p className={cn('whitespace-pre-line', longNotes && !notesOpen && 'line-clamp-6')}>
                    {patient.notes}
                  </p>
                  {longNotes && (
                    <button
                      type="button"
                      onClick={() => setNotesOpen((o) => !o)}
                      className="mt-1 text-label text-ink underline underline-offset-4 hover:text-ink-muted"
                    >
                      {notesOpen ? 'Show less' : 'Show more'}
                    </button>
                  )}
                </>
              ) : (
                <span className="text-ink-muted">No notes</span>
              )}
            </Fact>
          </dl>
        </Card>

        <Card id="doctors-heading" title="Doctors" aside={active.length}>
          {assignments.isLoading ? (
            <p className="text-body text-ink-muted" role="status">
              Loading doctors
            </p>
          ) : active.length === 0 ? (
            <p className="text-body text-ink-muted">No doctor yet. Add one below.</p>
          ) : (
            <ul className="-mt-1 divide-y divide-line">
              {active.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  <Avatar name={a.doctor.name} zone="ceil" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={asRoute(`/doctors/${a.doctor.id}`)}
                      className="block truncate text-body font-semibold hover:underline"
                    >
                      {withDoctorPrefix(a.doctor.name)}
                    </Link>
                    <p className="flex flex-wrap items-center gap-x-2 text-caption text-ink-muted">
                      <Tag zone="ceil">{a.doctor.specialization.label}</Tag>
                      <span>
                        since <DateText value={a.assignedAt} />
                      </span>
                    </p>
                  </div>
                  {can('assignment:manage') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${withDoctorPrefix(a.doctor.name)}`}
                      loading={removeDoctor.isPending && removeDoctor.variables?.doctorId === a.doctor.id}
                      onClick={() =>
                        removeDoctor.mutate({
                          doctorId: a.doctor.id,
                          doctorName: withDoctorPrefix(a.doctor.name),
                        })
                      }
                    >
                      <UserMinus /> Remove
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {can('assignment:manage') && (
            <div className="mt-4 border-t border-line pt-4">
              <label htmlFor="add-doctor" className="mb-1.5 block text-label">
                Add a doctor
              </label>
              <Combobox
                id="add-doctor"
                value={undefined}
                onValueChange={(id) => id && addDoctor.mutate(id)}
                options={(doctorResults.data ?? []).map((d) => ({
                  value: d.id,
                  label: withDoctorPrefix(d.name),
                  description: `${d.specialization.label}, ${d.hospital}`,
                  hint: d.code,
                }))}
                onSearchChange={setDoctorQuery}
                loading={doctorResults.isFetching}
                disabled={atLimit || addDoctor.isPending}
                placeholder={atLimit ? 'Doctor limit reached' : 'Search doctors by name or code'}
                searchPlaceholder="Search doctors"
                emptyText="No doctors found"
              />
              {atLimit && (
                <p className="mt-1.5 text-caption text-ink-muted">
                  A patient can have at most {MAX_DOCTORS} doctors. Remove one to add another.
                </p>
              )}
            </div>
          )}
        </Card>

        <Card id="contact-heading" title="Contact">
          <dl className="flex flex-col gap-4">
            <Fact label="Phone">
              <a href={telHref(patient.phone)} className="inline-flex items-center gap-2 hover:underline">
                <Phone className="size-4 text-ink-muted" aria-hidden />
                <span className="tnum">{formatPhone(patient.phone)}</span>
              </a>
            </Fact>
            <Fact label="Email">
              {patient.email ? (
                <a
                  href={`mailto:${patient.email}`}
                  className="inline-flex min-w-0 items-center gap-2 hover:underline"
                >
                  <Mail className="size-4 shrink-0 text-ink-muted" aria-hidden />
                  <span className="truncate">{patient.email}</span>
                </a>
              ) : (
                <span className="text-ink-muted">Not provided</span>
              )}
            </Fact>
            <Fact label="Address">
              {address ? (
                <span className="inline-flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
                  {address}
                </span>
              ) : (
                <span className="text-ink-muted">Not provided</span>
              )}
            </Fact>
          </dl>
        </Card>

        <Card id="history-heading" title="History">
          {history.length === 0 ? (
            <p className="text-body text-ink-muted">
              {assignments.isLoading ? 'Loading history' : 'Nothing has happened yet.'}
            </p>
          ) : (
            <>
              <ol className="relative flex flex-col gap-4 ps-6 before:absolute before:inset-y-1 before:start-[7px] before:w-px before:bg-line">
                {visibleHistory.map((e) => (
                  <li key={e.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute -start-6 top-1.5 grid size-[15px] place-items-center rounded-full border-2 border-surface bg-scrub"
                    />
                    <p className="text-body">{e.text}</p>
                    <p className="text-caption text-ink-muted">
                      <DateText value={e.at} variant="datetime" />
                      {e.by && <> by {e.by}</>}
                    </p>
                  </li>
                ))}
              </ol>
              {history.length > 8 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => setShowAllHistory((s) => !s)}
                >
                  <History /> {showAllHistory ? 'Show fewer' : `Show all ${history.length}`}
                </Button>
              )}
            </>
          )}
        </Card>
      </div>

      {sheet === 'edit' && (
        <PatientSheet mode="edit" patientId={patient.id} onClose={() => void setSheet(null)} />
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${patient.name} (${patient.code})?`}
        description={`${patient.activeDoctorCount > 0 ? `This patient will be removed from the lists of ${patient.activeDoctorCount} ${patient.activeDoctorCount === 1 ? 'doctor' : 'doctors'}. ` : ''}This can't be undone from the app.`}
        confirmLabel="Delete patient"
        tone="danger"
        loading={deletePatient.isPending}
        onConfirm={() => deletePatient.mutate(patient.id)}
      />
    </div>
  );
}
