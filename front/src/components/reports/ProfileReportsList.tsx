'use client';

import { ProcessReportModal } from '@/components/reports/ProcessReportModal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useProfileReports } from '@/hooks/api/useProfileReportApi';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Loader2,
  Shield,
} from 'lucide-react';
import { useState } from 'react';

interface ProfileReportResponseDto {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  status: string;
  adminId?: string;
  adminNotes?: string;
  rejectionReason?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  reporter?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  };
  reportedUser?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
    profilePictureUrl?: string;
  };
  admin?: {
    id: string;
    fullName: string;
    nickname: string;
  };
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'PENDING':
      return (
        <Badge variant='outline' className='bg-yellow-500/10 text-yellow-500 border-yellow-500'>
          Pending
        </Badge>
      );
    case 'APPROVED':
      return (
        <Badge variant='outline' className='bg-error/10 text-error border-error'>
          Approved
        </Badge>
      );
    case 'REJECTED':
      return (
        <Badge variant='outline' className='bg-green-500/10 text-green-500 border-green-500'>
          Rejected
        </Badge>
      );
    default:
      return <Badge variant='outline'>{status}</Badge>;
  }
};

export const ProfileReportsList = () => {
  const [status, setStatus] = useState<string>('PENDING');
  const [page, setPage] = useState(1);
  const [selectedReport, setSelectedReport] = useState<ProfileReportResponseDto | null>(null);
  const [processModalOpen, setProcessModalOpen] = useState(false);

  const limit = 10;
  const { data, isLoading, error } = useProfileReports(status, page, limit);

  const handleViewReport = (report: ProfileReportResponseDto) => {
    setSelectedReport(report);
    setProcessModalOpen(true);
  };

  const reports = data?.data || [];
  const meta = data?.meta;

  return (
    <>
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle>Reports</CardTitle>
            <div className='flex items-center gap-4'>
              <div className='flex items-center gap-2'>
                <span className='text-sm text-muted-foreground'>Status:</span>
                <Select
                  value={status}
                  onValueChange={(value) => {
                    setStatus(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className='w-[150px]'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='ALL'>All Reports</SelectItem>
                    <SelectItem value='PENDING'>Pending</SelectItem>
                    <SelectItem value='APPROVED'>Approved</SelectItem>
                    <SelectItem value='REJECTED'>Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className='flex justify-center items-center py-12'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : error ? (
            <div className='text-center py-12'>
              <AlertTriangle className='h-12 w-12 text-error mx-auto mb-4' />
              <p className='text-sm text-muted-foreground'>Failed to load reports</p>
            </div>
          ) : reports.length === 0 ? (
            <div className='text-center py-12'>
              <Shield className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
              <p className='text-sm text-muted-foreground'>No reports found</p>
            </div>
          ) : (
            <div className='space-y-4'>
              {reports.map((report: ProfileReportResponseDto) => (
                <div
                  key={report.id}
                  className='p-4 border rounded-lg hover:bg-muted/30 transition-colors'
                >
                  <div className='flex items-start justify-between gap-4'>
                    <div className='flex items-start gap-4 flex-1'>
                      <Avatar className='h-12 w-12'>
                        <AvatarImage src={report.reportedUser?.profilePictureUrl} />
                        <AvatarFallback>
                          {report.reportedUser?.nickname?.[0]?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>

                      <div className='flex-1 space-y-2'>
                        <div className='flex items-center gap-2'>
                          <p className='font-semibold'>
                            {report.reportedUser?.fullName} (@{report.reportedUser?.nickname})
                          </p>
                          {getStatusBadge(report.status)}
                        </div>

                        <p className='text-sm text-muted-foreground'>
                          Reported by: {report.reporter?.fullName}
                        </p>

                        <div className='p-3 bg-muted/50 rounded-lg'>
                          <p className='text-sm font-medium mb-1'>Reason:</p>
                          <p className='text-sm text-muted-foreground line-clamp-2'>
                            {report.reason}
                          </p>
                        </div>

                        {report.status !== 'PENDING' && (
                          <div className='flex items-center gap-4 text-xs text-muted-foreground'>
                            {report.admin && <span>Processed by: {report.admin.fullName}</span>}
                            {report.processedAt && (
                              <span className='flex items-center gap-1'>
                                <Clock className='h-3 w-3' />
                                {new Date(report.processedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className='flex flex-col gap-2'>
                      {report.status === 'PENDING' ? (
                        <Button size='sm' onClick={() => handleViewReport(report)}>
                          <Eye className='h-4 w-4 mr-2' />
                          Process
                        </Button>
                      ) : (
                        <Button size='sm' variant='outline' onClick={() => handleViewReport(report)}>
                          <Eye className='h-4 w-4 mr-2' />
                          View Details
                        </Button>
                      )}
                      <span className='text-xs text-muted-foreground text-center'>
                        {new Date(report.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className='flex items-center justify-between mt-6 pt-6 border-t'>
              <div className='text-sm text-muted-foreground'>
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, meta.total)} of{' '}
                {meta.total} reports
              </div>
              <div className='flex items-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  <ChevronLeft className='h-4 w-4' />
                </Button>
                <span className='text-sm'>
                  Page {page} of {meta.totalPages}
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setPage(page + 1)}
                  disabled={page === meta.totalPages}
                >
                  <ChevronRight className='h-4 w-4' />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ProcessReportModal
        open={processModalOpen}
        onOpenChange={setProcessModalOpen}
        report={selectedReport}
      />
    </>
  );
};
