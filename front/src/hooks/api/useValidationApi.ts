import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { VALIDATION_POLLING } from './validation.constants';

export interface ValidationQueueStatus {
  id: string;
  userId: string;
  status: 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  position?: number;
  estimatedWaitTime?: number;
  wherebyRoomUrl?: string;
  wherebyHostUrl?: string;
  requestedAt: string;
  startedAt?: string;
  completedAt?: string;
  user?: {
    fullName: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

export interface ValidationStats {
  waiting: number;
  inProgress: number;
  completedToday: number;
  estimatedWaitTime: number;
}

export interface AdminAvailability {
  id: string;
  adminId: string;
  isAvailable: boolean;
  updatedAt: string;
}

export const useValidationApi = () => {
  const queryClient = useQueryClient();

  // User: Request validation
  const requestValidation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/validation/request');
      return response.data.data as ValidationQueueStatus;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['validationStatus'] });
    },
  });

  const useQueueStatus = () => {
    return useQuery<ValidationQueueStatus>({
      queryKey: ['validationStatus'],
      queryFn: async () => {
        const response = await apiClient.get('/validation/status');
        return response.data.data;
      },
      retry: false,
      refetchInterval: (query) => {
        const data = query.state.data;
        if (data?.status === 'WAITING' || data?.status === 'IN_PROGRESS') {
          return VALIDATION_POLLING.QUEUE_STATUS_INTERVAL;
        }
        return false;
      },
    });
  };

  const cancelValidation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/validation/cancel');
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['validationStatus'] });
    },
  });

  const useAdminAvailable = () => {
    return useQuery<{ isAvailable: boolean }>({
      queryKey: ['adminAvailable'],
      queryFn: async () => {
        const response = await apiClient.get('/validation/admin/available');
        return response.data.data;
      },
      refetchInterval: VALIDATION_POLLING.ADMIN_AVAILABLE_INTERVAL,
    });
  };

  const useWaitingQueue = () => {
    return useQuery<ValidationQueueStatus[]>({
      queryKey: ['validationQueue'],
      queryFn: async () => {
        const response = await apiClient.get('/validation/admin/queue');
        return response.data.data;
      },
      refetchInterval: VALIDATION_POLLING.WAITING_QUEUE_INTERVAL,
    });
  };

  // Admin: Start validation
  const startValidation = useMutation({
    mutationFn: async (queueId: string) => {
      const response = await apiClient.post(
        `/validation/admin/start/${queueId}`,
      );
      return response.data.data as ValidationQueueStatus;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['validationQueue'] });
    },
  });

  // Admin: Complete validation
  const completeValidation = useMutation({
    mutationFn: async ({
      queueId,
      approved,
      adminNotes,
    }: {
      queueId: string;
      approved: boolean;
      adminNotes?: string;
    }) => {
      const response = await apiClient.post(
        `/validation/admin/complete/${queueId}`,
        { approved, adminNotes },
      );
      return response.data.data as ValidationQueueStatus;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['validationQueue'] });
    },
  });

  // Admin: Set availability
  const setAdminAvailability = useMutation({
    mutationFn: async (isAvailable: boolean) => {
      const response = await apiClient.patch('/validation/admin/availability', {
        isAvailable,
      });
      return response.data.data as AdminAvailability;
    },
    onSuccess: () => {
      // Invalidate both admin and user availability queries
      queryClient.invalidateQueries({ queryKey: ['adminAvailability'] });
      queryClient.invalidateQueries({ queryKey: ['adminAvailable'] });
    },
  });

  const useAdminAvailability = () => {
    return useQuery<AdminAvailability>({
      queryKey: ['adminAvailability'],
      queryFn: async () => {
        const response = await apiClient.get('/validation/admin/availability');
        return response.data.data;
      },
      refetchInterval: VALIDATION_POLLING.ADMIN_AVAILABILITY_INTERVAL,
    });
  };

  const useQueueStats = () => {
    return useQuery<ValidationStats>({
      queryKey: ['validationStats'],
      queryFn: async () => {
        const response = await apiClient.get('/validation/admin/stats');
        return response.data.data;
      },
      refetchInterval: VALIDATION_POLLING.QUEUE_STATS_INTERVAL,
    });
  };

  return {
    // User hooks
    requestValidation,
    useQueueStatus,
    cancelValidation,
    useAdminAvailable,

    // Admin hooks
    useWaitingQueue,
    startValidation,
    completeValidation,
    setAdminAvailability,
    useAdminAvailability,
    useQueueStats,
  };
};
