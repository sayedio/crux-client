import { cn } from '@/lib/cn';

const DOCTOR_HALF =
  'M17 4.6 Q17 2 19.6 2 L28.4 2 Q31 2 31 4.6 L31 13.68 Q31 14.88 30.15 15.73 L15.73 30.15 Q14.88 31 13.68 31 L4.6 31 Q2 31 2 28.4 L2 19.6 Q2 17 4.6 17 L15 17 Q17 17 17 15 Z';
const PATIENT_HALF =
  'M31 43.4 Q31 46 28.4 46 L19.6 46 Q17 46 17 43.4 L17 34.32 Q17 33.12 17.85 32.27 L32.27 17.85 Q33.12 17 34.32 17 L43.4 17 Q46 17 46 19.6 L46 28.4 Q46 31 43.4 31 L33 31 Q31 31 31 33 Z';
const WORDMARK =
  'M21.03 16.2 A10.5 10.5 0 1 0 21.03 31.8 M33.5 10 V38 M33.5 27 C33.5 15.5 38.5 13.5 46.5 13.5 M55 10 V25 A10.5 10.5 0 0 0 76 25 M76 10 V38 M85.5 10 L109.5 38 M109.5 10 L85.5 38';

interface LogoProps {
  /** `mark` is the cross alone; `lockup` adds the wordmark. */
  variant?: 'mark' | 'lockup';
  /** Rendered height in px. Width follows the artwork. */
  height?: number;
  /** `on-dark` pins the dark-theme zone colors (for the always-dark login panel). */
  tone?: 'auto' | 'on-dark';
  className?: string;
  /** Hide from assistive tech when the surrounding link already has a name. */
  decorative?: boolean;
}

/**
 * The Crux mark: a care cross split along its rising diagonal. The upper-left half is the
 * Doctors zone color and the lower-right half is the Patients zone color, so theme switching
 * needs no second asset.
 */
export function Logo({
  variant = 'lockup',
  height = 26,
  tone = 'auto',
  className,
  decorative = false,
}: LogoProps) {
  const doctor = tone === 'on-dark' ? '#9AABF0' : 'var(--ceil)';
  const patient = tone === 'on-dark' ? '#4FC2A8' : 'var(--scrub)';
  const isLockup = variant === 'lockup';
  const width = isLockup ? (height * 178) / 48 : height;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={isLockup ? '0 0 178 48' : '0 0 48 48'}
      width={width}
      height={height}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Crux Doctor Tracker'}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      className={cn('shrink-0', className)}
    >
      <path d={DOCTOR_HALF} fill={doctor} />
      <path d={PATIENT_HALF} fill={patient} />
      {isLockup && (
        <g transform="translate(64 0)">
          <path
            d={WORDMARK}
            fill="none"
            stroke="currentColor"
            strokeWidth={7}
            strokeLinecap="butt"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}
