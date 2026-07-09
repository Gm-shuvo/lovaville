import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpGet, httpPost, httpPatch, httpDelete } from '@/lib/api';
import { toast } from 'sonner';

export type RelationshipTagStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export type PartnerUser = {
  id: string;
  nickname: string;
  email: string;
  slug: string;
  profile?: {
    profilePictureUrl?: string;
  };
};

export type RelationshipTag = {
  id: string;
  userId: string;
  partnerUserId: string;
  status: RelationshipTagStatus;
  createdAt: Date;
  respondedAt?: Date | null;
  partner?: PartnerUser;
};

export type RelationshipTagResponse = {
  success: boolean;
  message: string;
  tag?: RelationshipTag;
};

export const useRelationshipTagApi = () => {
  const queryClient = useQueryClient();

  // Create relationship tag
  const createTag = useMutation<RelationshipTagResponse, Error, { partnerUserId: string }>({
    mutationFn: (data) => httpPost<RelationshipTagResponse>('/relationship-tags', data),
    onSuccess: () => {
      toast.success('Relationship tag request sent');
      queryClient.invalidateQueries({ queryKey: ['relationshipTag'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create relationship tag');
    },
  });

  // Approve relationship tag
  const approveTag = useMutation<RelationshipTagResponse, Error, string>({
    mutationFn: (tagId) => httpPatch<RelationshipTagResponse>(`/relationship-tags/${tagId}/approve`),
    onSuccess: () => {
      toast.success('Relationship tag approved');
      queryClient.invalidateQueries({ queryKey: ['relationshipTag'] });
      queryClient.invalidateQueries({ queryKey: ['pendingRelationshipTags'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve relationship tag');
    },
  });

  // Reject relationship tag
  const rejectTag = useMutation<RelationshipTagResponse, Error, string>({
    mutationFn: (tagId) => httpPatch<RelationshipTagResponse>(`/relationship-tags/${tagId}/reject`),
    onSuccess: () => {
      toast.success('Relationship tag rejected');
      queryClient.invalidateQueries({ queryKey: ['pendingRelationshipTags'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject relationship tag');
    },
  });

  // Delete relationship tag
  const deleteTag = useMutation<RelationshipTagResponse, Error, string>({
    mutationFn: (tagId) => httpDelete<RelationshipTagResponse>(`/relationship-tags/${tagId}`),
    onSuccess: () => {
      toast.success('Relationship tag removed');
      queryClient.invalidateQueries({ queryKey: ['relationshipTag'] });
      queryClient.invalidateQueries({ queryKey: ['pendingRelationshipTags'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete relationship tag');
    },
  });

  // Get pending relationship tags
  const usePendingTags = () => {
    return useQuery<RelationshipTag[]>({
      queryKey: ['pendingRelationshipTags'],
      queryFn: () => httpGet<RelationshipTag[]>('/relationship-tags/pending'),
    });
  };

  // Get approved relationship tag
  const useApprovedTag = () => {
    return useQuery<RelationshipTag | null>({
      queryKey: ['relationshipTag', 'approved'],
      queryFn: () => httpGet<RelationshipTag | null>('/relationship-tags/approved'),
    });
  };

  // Get my pending tag (tag I created that is waiting for approval)
  const useMyPendingTag = () => {
    return useQuery<RelationshipTag | null>({
      queryKey: ['relationshipTag', 'myPending'],
      queryFn: () => httpGet<RelationshipTag | null>('/relationship-tags/my-pending'),
    });
  };

  // Get approved relationship tag for a specific user
  const useUserApprovedTag = (userId: string | undefined, enabled: boolean = true) => {
    return useQuery<RelationshipTag | null>({
      queryKey: ['relationshipTag', 'approved', userId],
      queryFn: () => httpGet<RelationshipTag | null>(`/relationship-tags/user/${userId}/approved`),
      enabled: enabled && !!userId,
    });
  };

  return {
    createTag,
    approveTag,
    rejectTag,
    deleteTag,
    usePendingTags,
    useApprovedTag,
    useMyPendingTag,
    useUserApprovedTag,
  };
};
