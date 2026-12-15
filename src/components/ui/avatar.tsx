import { cn } from '@/lib/cn';
import { initials } from '@/lib/format/person';

type AvatarZone = 'ceil' | 'scrub' | 'ink';

const tone: Record<AvatarZone, string> = {
  ceil: 'bg-ceil-tint text-ceil',
  scrub: 'bg-scrub-tint text-scrub',
  ink: 'bg-ink text-canvas',
};

const dims = {
  xs: 'size-6 text-[10px]',
  sm: 'size-7 text-[11px]',
  md: 'size-8 text-[12px]',
  lg: 'size-12 text-[15px]',
} as const;

interface AvatarProps {
  name: string;
  zone?: AvatarZone;
  size?: keyof typeof dims;
  className?: string;
}

/** Initials in a circle. The name is exposed to assistive tech; the letters are decoration. */
export function Avatar({ name, zone = 'ceil', size = 'md', className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.02em]',
        tone[zone],
        dims[size],
        className,
      )}
    >
      <span aria-hidden>{initials(name)}</span>
    </span>
  );
}

interface AvatarStackProps {
  names: string[];
  zone?: AvatarZone;
  max?: number;
  /** The real total when `names` is only a preview of it. */
  total?: number;
  className?: string;
}

export function AvatarStack({ names, zone = 'ceil', max = 3, total, className }: AvatarStackProps) {
  const shown = names.slice(0, max);
  const extra = (total ?? names.length) - shown.length;
  return (
    <span className={cn('inline-flex items-center', className)}>
      {shown.map((n, i) => (
        <Avatar
          key={`${n}-${i}`}
          name={n}
          zone={zone}
          size="sm"
          className={cn('ring-2 ring-surface', i > 0 && '-ms-1.5')}
        />
      ))}
      {extra > 0 && (
        <span className="-ms-1.5 inline-grid size-7 place-items-center rounded-full bg-surface-2 text-caption font-bold text-ink-muted ring-2 ring-surface">
          +{extra}
        </span>
      )}
    </span>
  );
}
