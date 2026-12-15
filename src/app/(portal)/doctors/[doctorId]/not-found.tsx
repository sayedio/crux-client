import { Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { buttonVariants } from '@/components/ui/button';

export default function DoctorNotFound() {
  return (
    <div className="panel">
      <EmptyState
        zone="ceil"
        icon={Stethoscope}
        title="Doctor not found"
        description="This doctor doesn't exist or was deleted."
        action={
          <Link href="/doctors" className={buttonVariants({ variant: 'ceil' })}>
            Back to doctors
          </Link>
        }
      />
    </div>
  );
}
