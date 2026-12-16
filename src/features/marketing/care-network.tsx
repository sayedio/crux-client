import {
  FEATURED_DOCTOR,
  FEATURED_PATIENTS,
  SHARED_PATIENT,
  WAITING_PATIENT,
  isFeaturedEdge,
  isSharedEdge,
  networkDoctors,
  networkEdges,
  networkPatients,
  type NetworkEdge,
} from './care-network.data';
import { cn } from '@/lib/cn';

/** Everything that changes between the wide and the compact drawing. All values are CSS pixels. */
interface Metrics {
  /** Horizontal distance between neighbouring patients. */
  patientStep: number;
  /** Horizontal distance between neighbouring doctors. */
  doctorStep: number;
  doctorSize: number;
  patientSize: number;
  /** Distance from the doctor row to the patient row. */
  rowGap: number;
  /** Room above the doctor row for the pill's halo and shadow. */
  top: number;
  pillWidth: number;
  pillHeight: number;
  /** How many slots exist either side of the middle. */
  reach: { doctors: number; patients: number };
  /** Slot of the patient who is still waiting for a doctor. */
  waitingSlot: number;
  /** Where the labels under the patient row start, measured from the patient row's centre. */
  labelOffset: number;
  /** Total height below the doctor row's centre. */
  below: number;
  fonts: { doctor: number; patient: number };
  /** Name above caseload instead of side by side, for pills that cannot be wide. */
  stacked: boolean;
}

const WIDE: Metrics = {
  patientStep: 1400 / 26,
  doctorStep: 1360 / 14,
  doctorSize: 32,
  patientSize: 26,
  rowGap: 282,
  top: 40,
  pillWidth: 250,
  pillHeight: 48,
  reach: { doctors: 14, patients: 24 },
  waitingSlot: WAITING_PATIENT.slot,
  labelOffset: 27,
  below: 346,
  fonts: { doctor: 12, patient: 11 },
  stacked: false,
};

const COMPACT: Metrics = {
  patientStep: 30,
  doctorStep: 54,
  doctorSize: 26,
  patientSize: 22,
  rowGap: 196,
  top: 38,
  pillWidth: 176,
  pillHeight: 52,
  reach: { doctors: 9, patients: 18 },
  waitingSlot: 3,
  labelOffset: 25,
  below: 262,
  fonts: { doctor: 10, patient: 9 },
  stacked: true,
};

const HALO = 4;
const RING = 2;

/** Nodes sit on whole pixels so circles and lines stay crisp. */
const doctorX = (m: Metrics, slot: number) => Math.round(slot * m.doctorStep);
const patientX = (m: Metrics, slot: number) => Math.round(slot * m.patientStep);

function edgePath(m: Metrics, [doctor, patient]: NetworkEdge): string {
  const x1 = doctorX(m, doctor);
  const x2 = patientX(m, patient);
  const y1 = m.top + m.doctorSize / 2 + 2;
  const y2 = m.top + m.rowGap + m.patientSize / 2 + 5;
  const mid = (y1 + y2) / 2;
  return `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
}

const round = (n: number) => Math.round(n * 100) / 100;

function Stage({ metrics: m, className }: { metrics: Metrics; className?: string }) {
  const doctors = networkDoctors(m.reach.doctors);
  const patients = networkPatients(m.reach.patients);
  const edges = networkEdges(m.reach.doctors, m.reach.patients).filter(([, p]) => p !== m.waitingSlot);
  const gray = edges.filter((e) => !isFeaturedEdge(e) && !isSharedEdge(e));
  const shared = edges.filter(isSharedEdge);
  const featured = edges.filter(isFeaturedEdge);

  const half = Math.ceil(Math.max(m.reach.doctors * m.doctorStep, m.reach.patients * m.patientStep) + 24);
  const height = m.top + m.below;
  const patientY = m.top + m.rowGap;
  const featuredSlots = new Set(FEATURED_PATIENTS);
  const labelTop = patientY + m.labelOffset;

  const shareX = patientX(m, SHARED_PATIENT.slot);
  const waitX = patientX(m, m.waitingSlot);

  return (
    <div className={cn('net-fade relative w-full overflow-hidden', className)} style={{ height }}>
      <div className="absolute inset-y-0 start-1/2" style={{ width: half * 2, marginInlineStart: -half }}>
        <svg
          width={half * 2}
          height={height}
          viewBox={`${-half} 0 ${half * 2} ${height}`}
          className="absolute inset-0 overflow-visible"
          fill="none"
          aria-hidden
          focusable="false"
        >
          <g className="stroke-net-edge" strokeWidth={1.5}>
            {gray.map((e) => (
              <path key={`${e[0]}:${e[1]}`} d={edgePath(m, e)} />
            ))}
          </g>
          <g className="stroke-scrub" strokeWidth={2.2}>
            {shared.map((e) => (
              <path key={`${e[0]}:${e[1]}`} d={edgePath(m, e)} />
            ))}
          </g>
          <g className="stroke-ceil" strokeWidth={2.2}>
            {featured.map((e) => (
              <path key={`${e[0]}:${e[1]}`} d={edgePath(m, e)} />
            ))}
          </g>

          {doctors.map((d) => (
            <g key={d.slot}>
              <circle
                cx={doctorX(m, d.slot)}
                cy={m.top}
                r={m.doctorSize / 2}
                className="fill-ceil-tint stroke-canvas"
                strokeWidth={HALO * 2}
                paintOrder="stroke"
              />
              <text
                x={doctorX(m, d.slot) + m.fonts.doctor * 0.01}
                y={m.top + m.fonts.doctor * 0.32}
                textAnchor="middle"
                letterSpacing={m.fonts.doctor * 0.02}
                className="fill-ceil font-bold"
                fontSize={m.fonts.doctor}
              >
                {d.initials}
              </text>
            </g>
          ))}

          {patients.map((p) => {
            const x = patientX(m, p.slot);
            const featuredNode = featuredSlots.has(p.slot) || p.slot === SHARED_PATIENT.slot;
            const waiting = p.slot === m.waitingSlot;
            const r = m.patientSize / 2;
            return (
              <g key={p.slot}>
                {waiting ? (
                  <circle
                    cx={x}
                    cy={patientY}
                    r={r + RING}
                    className="fill-warn-tint stroke-canvas"
                    strokeWidth={HALO * 2}
                    paintOrder="stroke"
                  />
                ) : (
                  <circle
                    cx={x}
                    cy={patientY}
                    r={featuredNode ? r + RING : r}
                    className={cn('stroke-canvas', featuredNode ? 'fill-ceil' : 'fill-scrub-tint')}
                    strokeWidth={HALO * 2}
                    paintOrder="stroke"
                  />
                )}
                {featuredNode && <circle cx={x} cy={patientY} r={r} className="fill-scrub-tint" />}
                {waiting && (
                  <circle
                    cx={x}
                    cy={patientY}
                    r={r + RING - 0.5}
                    className="stroke-warn"
                    strokeWidth={1}
                    strokeDasharray="3.3 1.76"
                    strokeDashoffset={-0.89}
                  />
                )}
                <text
                  x={x}
                  y={patientY + m.fonts.patient * 0.35}
                  textAnchor="middle"
                  className={cn('font-bold', waiting ? 'fill-warn' : 'fill-scrub')}
                  fontSize={m.fonts.patient}
                >
                  {p.letter}
                </text>
              </g>
            );
          })}
        </svg>

        <div
          className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center rounded-full bg-ceil text-on-zone"
          style={{
            left: half,
            top: m.top,
            width: m.pillWidth,
            height: m.pillHeight,
            paddingInlineStart: 8,
            paddingInlineEnd: 16,
            boxShadow: `0 0 0 ${HALO}px var(--canvas), 0 18px 32px -14px color-mix(in srgb, var(--ceil) 50%, transparent)`,
          }}
        >
          <span
            className="grid shrink-0 place-items-center rounded-full bg-on-zone/16 font-bold"
            style={{ width: m.pillHeight - 16, height: m.pillHeight - 16, fontSize: m.fonts.doctor }}
          >
            {FEATURED_DOCTOR.initials}
          </span>
          {m.stacked ? (
            <span className="ms-2.5 flex flex-col gap-[5px] whitespace-nowrap">
              <span className="text-[13px] leading-none font-bold">{FEATURED_DOCTOR.name}</span>
              <span className="text-[12px] leading-none font-medium text-on-zone/75">
                {FEATURED_DOCTOR.caseload} patients
              </span>
            </span>
          ) : (
            <>
              <span className="ms-[10.1px] whitespace-nowrap text-[14px] leading-none font-bold">
                {FEATURED_DOCTOR.name}
              </span>
              <span className="ms-[9.75px] whitespace-nowrap text-[13px] leading-none font-medium text-on-zone/75">
                {FEATURED_DOCTOR.caseload} patients
              </span>
            </>
          )}
        </div>

        <Caption x={half + shareX} top={labelTop} name={SHARED_PATIENT.name} note={SHARED_PATIENT.note} />
        <Caption
          x={half + waitX}
          top={labelTop}
          name={WAITING_PATIENT.name}
          note={WAITING_PATIENT.note}
          tone="warn"
        />
      </div>
    </div>
  );
}

function Caption({
  x,
  top,
  name,
  note,
  tone,
}: {
  x: number;
  top: number;
  name: string;
  note: string;
  tone?: 'warn';
}) {
  return (
    <div className="absolute -translate-x-1/2 text-center whitespace-nowrap" style={{ left: round(x), top }}>
      <p className={cn('text-[13px] leading-[16.5px] font-bold', tone === 'warn' ? 'text-warn' : 'text-ink')}>
        {name}
      </p>
      <p className="text-[12.3px] leading-4 tracking-[0.005em] text-ink-muted">{note}</p>
    </div>
  );
}

/**
 * The landing page's one picture: every doctor on top, every patient below, and a line for each
 * assignment. The featured doctor's caseload is drawn in blue, a patient shared with a second
 * doctor gets a green line, and one patient has no line at all. That is the gap Crux exists to show.
 * It is decoration, so assistive tech gets a single sentence instead of 100 circles.
 */
export function CareNetwork({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Doctors along the top and patients along the bottom, joined by a line for each assignment. One patient has no line: they are still waiting for a doctor."
      className={className}
    >
      <Stage metrics={WIDE} className="hidden lg:block" />
      <Stage metrics={COMPACT} className="[--fade:min(9%,32px)] lg:hidden" />
    </div>
  );
}
