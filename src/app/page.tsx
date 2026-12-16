import { Gauge, Stethoscope, UsersRound, type LucideIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-menu';
import { buttonVariants } from '@/components/ui/button';
import { CareNetwork } from '@/features/marketing/care-network';
import { SESSION_MARKER } from '@/lib/auth/session-marker';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: { absolute: 'Crux Doctor Tracker' },
  description:
    'Crux Doctor Tracker keeps doctors, patients and the assignments between them in one secure admin portal.',
};

const HERO_BUTTON = 'h-[46px] rounded-[10px] px-5 text-[15px] font-bold';
const HERO_BUTTON_QUIET = 'border-control-edge px-[19px]';

const ZONES: { icon: LucideIcon; title: string; body: string; tile: string }[] = [
  {
    icon: Gauge,
    title: 'Dashboard',
    body: 'Totals, intake, severity and caseload at a glance. Every number opens the list behind it.',
    tile: 'bg-ink text-canvas',
  },
  {
    icon: Stethoscope,
    title: 'Doctors',
    body: 'Find anyone by name, hospital, phone or code. Open a doctor to add, link or remove patients.',
    tile: 'bg-ceil text-on-zone',
  },
  {
    icon: UsersRound,
    title: 'Patients',
    body: 'Filter by condition, severity, care status, age or intake date, then edit without leaving the list.',
    tile: 'bg-scrub text-on-zone',
  },
];

const DETAILS: { title: string; body: string }[] = [
  {
    title: 'A patient can have more than one doctor',
    body: 'Assignments keep their full history, so you can see who cared for whom, and when.',
  },
  {
    title: 'Search that stays fast',
    body: 'Indexed, prefix-matched search and server-side filters over thousands of records.',
  },
  {
    title: 'Sessions you do not have to think about',
    body: 'Cookie sessions that refresh quietly, CSRF protection, and roles for admins and viewers.',
  },
  {
    title: 'Every view is a link',
    body: 'Filters, sort and page live in the address bar. Bookmark a view or send it to a colleague.',
  },
];

export default async function Home() {
  const signedIn = (await cookies()).get(SESSION_MARKER)?.value === '1';
  const primary = signedIn
    ? { href: '/dashboard' as const, label: 'Open the dashboard' }
    : { href: '/login' as const, label: 'Sign in' };

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex h-19 max-w-[1200px] items-center justify-between px-5 sm:px-6">
        <Link href="/" aria-label="Crux Doctor Tracker, home" className="flex items-center gap-3 text-ink">
          <Logo variant="lockup" height={24} decorative />
          <span aria-hidden className="hidden h-4 w-px bg-line-strong/50 sm:block" />
          <span className="relative top-px hidden text-label text-ink-muted sm:block">Doctor Tracker</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle indicator className="[&_svg]:size-[20px]" />
          <Link
            href={primary.href}
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }), 'text-[14px] font-bold')}
          >
            {primary.label}
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="pt-10 pb-11">
          <div className="mx-auto max-w-[1200px] px-5 text-center sm:px-6">
            <h1 className="mx-auto max-w-[760px] text-[length:clamp(32px,11vw,44px)] leading-[1.06] font-extrabold tracking-[-0.045em] text-ink [text-wrap:balance] sm:text-[64px] sm:leading-[64px] lg:text-[80px] lg:leading-[80px] lg:[text-wrap:wrap]">
              Know who is caring for whom.
            </h1>
            <p className="mx-auto mt-[22px] max-w-[640px] text-[18px] leading-[29px] text-ink-muted">
              Crux links every patient to the doctors responsible for them, so a gap in care shows up on
              screen before it shows up on the ward.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href={primary.href}
                className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), HERO_BUTTON)}
              >
                {primary.label}
              </Link>
              <a
                href="#inside"
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  HERO_BUTTON,
                  HERO_BUTTON_QUIET,
                )}
              >
                See what is inside
              </a>
            </div>
          </div>

          <CareNetwork className="mt-10" />
        </section>

        <section id="inside" aria-labelledby="zones-heading" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-6">
            <div className="max-w-[640px]">
              <h2 id="zones-heading" className="text-title-1 text-ink">
                Three places, each with its own color
              </h2>
              <p className="mt-3 text-body-lg text-ink-muted">
                Like the wings of a hospital, every part of the app keeps its color, so you always know where
                you are. Blue is doctors, green is patients.
              </p>
            </div>
            <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
              {ZONES.map((z) => (
                <li key={z.title} className="md:px-8 md:first:ps-0 md:last:pe-0">
                  <span aria-hidden className={cn('grid size-10 place-items-center rounded-[10px]', z.tile)}>
                    <z.icon className="size-[19px]" strokeWidth={1.8} />
                  </span>
                  <h3 className="mt-5 text-title-2 text-ink">{z.title}</h3>
                  <p className="mt-2 text-body-lg text-ink-muted">{z.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="details-heading" className="mx-auto max-w-[1200px] px-5 py-20 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div>
              <h2 id="details-heading" className="text-title-1 text-ink">
                Built for the details that matter on a ward
              </h2>
              <p className="mt-3 max-w-[44ch] text-body-lg text-ink-muted">
                Set in Atkinson Hyperlegible, a typeface made for low-vision readers, so a 0 never looks like
                an O in a patient code.
              </p>
            </div>
            <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
              {DETAILS.map((d) => (
                <div key={d.title} className="border-t border-line pt-5">
                  <dt className="text-title-3 text-ink">{d.title}</dt>
                  <dd className="mt-1.5 text-body text-ink-muted">{d.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-5 py-8 text-caption text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="flex items-center gap-2.5">
            <Logo variant="mark" height={18} decorative />
            Crux Doctor Tracker, built for the Doctor Tracker full-stack assessment.
          </span>
          <Link
            href={primary.href}
            className="font-semibold text-ink hover:underline hover:underline-offset-4"
          >
            {primary.label}
          </Link>
        </div>
      </footer>
    </div>
  );
}
