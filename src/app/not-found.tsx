import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <Logo variant="mark" height={44} />
        <h1 className="mt-6 text-title-2">That page doesn&apos;t exist</h1>
        <p className="mt-2 text-body-lg text-ink-muted">
          The link may be old, or the address may have a typo. Head back to the dashboard.
        </p>
        <Button asChild className="mt-6">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
