import { UsersRound } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { buttonVariants } from '@/components/ui/button';

export default function PatientNotFound() {
  return (
    <div className="panel">
      <EmptyState
        zone="scrub"
        icon={UsersRound}
        title="Patient not found"
        description="This patient doesn't exist or was deleted."
        action={
          <Link href="/patients" className={buttonVariants({ variant: 'scrub' })}>
            Back to patients
          </Link>
        }
      />
    </div>
  );
}
