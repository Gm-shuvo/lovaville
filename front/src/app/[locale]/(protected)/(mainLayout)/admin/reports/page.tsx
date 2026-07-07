import { ProfileReportsList } from '@/components/reports/ProfileReportsList';
import { Shield } from 'lucide-react';

export default function AdminReportsPage() {
  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold flex items-center gap-2'>
            <Shield className='h-8 w-8' />
            Profile Reports
          </h1>
          <p className='text-muted-foreground mt-2'>
            Review and manage reported user profiles
          </p>
        </div>
      </div>

      <ProfileReportsList />
    </div>
  );
}
