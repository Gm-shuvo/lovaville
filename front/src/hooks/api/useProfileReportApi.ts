import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpGet, httpPost } from '@/lib/api';

interface CreateProfileReportDto {
  reportedUserId: string;
  reason: string;
}

interface ProcessProfileReportDto {
  action: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  adminNotes?: string;
}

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
  };
  admin?: {
    id: string;
    fullName: string;
    nickname: string;
  };
}

interface ProfileReportListDto {
  data: ProfileReportResponseDto[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const PROFILE_REPORT_ROUTES = {
  createReport: '/profile-reports',
  getAllReports: '/profile-reports',
  getPendingCount: '/profile-reports/pending/count',
  getReportById: (id: string) => `/profile-reports/${id}`,
  processReport: (id: string) => `/profile-reports/${id}/process`,
  hasReported: (reportedUserId: string) => `/profile-reports/has-reported/${reportedUserId}`,
};

export const useCreateProfileReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProfileReportDto) =>
      httpPost<ProfileReportResponseDto>(PROFILE_REPORT_ROUTES.createReport, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['profile-reports'] });
      queryClient.invalidateQueries({
        queryKey: ['profile-reports', 'has-reported', variables.reportedUserId]
      });
    },
  });
};

export const useProfileReports = (status?: string, page = 1, limit = 10) => {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.append('status', status);
  params.append('page', page.toString());
  params.append('limit', limit.toString());

  const url = `${PROFILE_REPORT_ROUTES.getAllReports}?${params.toString()}`;

  return useQuery({
    queryKey: ['profile-reports', status, page, limit],
    queryFn: () => httpGet<ProfileReportListDto>(url),
    staleTime: 30 * 1000,
  });
};

export const usePendingReportsCount = (enabled = true) => {
  return useQuery({
    queryKey: ['profile-reports', 'pending-count'],
    queryFn: () => httpGet<number>(PROFILE_REPORT_ROUTES.getPendingCount),
    enabled,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  });
};

export const useProfileReportById = (reportId?: string) => {
  return useQuery({
    queryKey: ['profile-reports', reportId],
    queryFn: () =>
      httpGet<ProfileReportResponseDto>(PROFILE_REPORT_ROUTES.getReportById(reportId!)),
    enabled: !!reportId,
  });
};

export const useProcessProfileReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, data }: { reportId: string; data: ProcessProfileReportDto }) =>
      httpPost<ProfileReportResponseDto>(
        PROFILE_REPORT_ROUTES.processReport(reportId),
        data
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-reports'] });
    },
  });
};

export const useHasReportedUser = (reportedUserId?: string) => {
  return useQuery({
    queryKey: ['profile-reports', 'has-reported', reportedUserId],
    queryFn: () => httpGet<boolean>(PROFILE_REPORT_ROUTES.hasReported(reportedUserId!)),
    enabled: !!reportedUserId,
    staleTime: 60 * 1000,
  });
};
