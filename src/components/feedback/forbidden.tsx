import { LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

/** Shown in place of a page the signed-in role may not use. The page exists; the user just isn't allowed. */
export function ForbiddenPanel({ message }: { message: string }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-16 text-center" role="alert">
      <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-surface-2 text-ink-muted">
        <LockKeyhole className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <h2 className="text-title-3">You don&apos;t have access to this</h2>
      <p className="mt-1 max-w-md text-body text-ink-muted">{message}</p>
      <Link href="/dashboard" className={`${buttonVariants({ variant: 'secondary' })} mt-5`}>
        Back to dashboard
      </Link>
    </div>
  );
}
