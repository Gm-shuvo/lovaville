import { BioApprovalList } from '@/components/bio-approval/BioApprovalList';

export default function AdminBioApprovalsPage() {
  return (
    <div className='container mx-auto p-6 space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>Bio Approvals</h1>
          <p className='text-muted-foreground mt-2'>Review and manage pending bio changes</p>
        </div>
      </div>

      <BioApprovalList />
    </div>
  );
}
