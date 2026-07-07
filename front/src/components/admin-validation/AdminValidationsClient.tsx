'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useValidationApi } from '@/hooks/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CheckCircle,
  XCircle,
  Video,
  Clock,
  Users,
  ToggleLeft,
  ToggleRight,
  Loader2,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { WherebyEmbed } from '../validation/WherebyEmbed';

export function AdminValidationsClient() {
  const {
    useWaitingQueue,
    useQueueStats,
    startValidation,
    completeValidation,
    setAdminAvailability,
    useAdminAvailability,
  } = useValidationApi();

  const { data: queue, isLoading: queueLoading } = useWaitingQueue();
  const { data: stats } = useQueueStats();
  const { data: adminAvailability } = useAdminAvailability();

  const [selectedEntry, setSelectedEntry] = useState<string | null>(null);
  const [showWherebyEmbed, setShowWherebyEmbed] = useState(false);
  const [wherebyUrl, setWherebyUrl] = useState<string | null>(null);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [validationResult, setValidationResult] = useState<
    'approved' | 'rejected' | null
  >(null);

  // Toggle admin availability
  const handleToggleAvailability = () => {
    setAdminAvailability.mutate(!adminAvailability?.isAvailable);
  };

  // Start validation
  const handleStartValidation = (queueId: string, hostUrl: string) => {
    startValidation.mutate(queueId, {
      onSuccess: () => {
        setSelectedEntry(queueId);
        setWherebyUrl(hostUrl);
        setShowWherebyEmbed(true);
      },
    });
  };

  // Open complete dialog
  const handleOpenCompleteDialog = (approved: boolean) => {
    setValidationResult(approved ? 'approved' : 'rejected');
    setShowCompleteDialog(true);
  };

  // Complete validation
  const handleCompleteValidation = () => {
    if (!selectedEntry || !validationResult) return;

    completeValidation.mutate(
      {
        queueId: selectedEntry,
        approved: validationResult === 'approved',
        adminNotes: adminNotes || undefined,
      },
      {
        onSuccess: () => {
          setShowWherebyEmbed(false);
          setShowCompleteDialog(false);
          setSelectedEntry(null);
          setWherebyUrl(null);
          setAdminNotes('');
          setValidationResult(null);
        },
      },
    );
  };

  if (queueLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (showWherebyEmbed && wherebyUrl) {
    return (
      <>
        <WherebyEmbed
          roomUrl={wherebyUrl}
          onClose={() => setShowWherebyEmbed(false)}
          headerContent={
            <>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => handleOpenCompleteDialog(true)}
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleOpenCompleteDialog(false)}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Reject
              </Button>
            </>
          }
        />

        <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {validationResult === 'approved'
                  ? 'Approve Profile'
                  : 'Reject Profile'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {validationResult === 'approved'
                  ? "Are you sure you want to approve this profile? The user will have full access to the platform."
                  : "Are you sure you want to reject this profile? The user's account will be blocked."}
              </p>

              <div>
                <label className="text-sm font-medium">
                  Admin Notes (optional)
                </label>
                <Textarea
                  placeholder="Add notes about this validation..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={4}
                  className="mt-2"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowCompleteDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCompleteValidation}
                  disabled={completeValidation.isPending}
                  className={
                    validationResult === 'approved'
                      ? 'bg-green-600 hover:bg-green-700'
                      : ''
                  }
                  variant={
                    validationResult === 'approved' ? 'default' : 'destructive'
                  }
                >
                  {completeValidation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : validationResult === 'approved' ? (
                    "Confirm Approval"
                  ) : (
                    'Confirm Rejection'
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Main dashboard view
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Validation Management</h1>
          <p className="text-muted-foreground">
            Validate user profiles via video
          </p>
        </div>

        <Button
          onClick={handleToggleAvailability}
          variant={adminAvailability?.isAvailable ? 'default' : 'outline'}
          size="lg"
          disabled={setAdminAvailability.isPending}
        >
          {adminAvailability?.isAvailable ? (
            <>
              <ToggleRight className="mr-2 h-5 w-5" />
              Available
            </>
          ) : (
            <>
              <ToggleLeft className="mr-2 h-5 w-5" />
              Unavailable
            </>
          )}
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Waiting
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.waiting}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Video className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inProgress}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Today
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedToday}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Wait Time
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.estimatedWaitTime} min
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Availability Alert */}
      {!adminAvailability?.isAvailable && (
        <Alert>
          <AlertDescription>
            You are currently <strong>unavailable</strong>. Enable
            your availability to start validating profiles.
          </AlertDescription>
        </Alert>
      )}

      {/* Queue List */}
      <Card>
        <CardHeader>
          <CardTitle>Queue ({queue?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!queue || queue.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-lg font-medium">No pending validations</p>
              <p className="text-sm text-muted-foreground">
                New requests will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {queue.map((entry, index) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                      {index + 1}
                    </div>
                    <Link
                      href={`/fr/admin/users/profile/${entry.userId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-3 transition-opacity hover:opacity-70"
                    >
                      {entry.user?.profilePictureUrl && (
                        <img
                          src={entry.user.profilePictureUrl}
                          alt={entry.user.fullName}
                          className="h-12 w-12 rounded-full object-cover"
                        />
                      )}
                      <div>
                        <p className="font-medium hover:underline">
                          {entry.user?.fullName || 'Unknown user'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          @{entry.user?.nickname || entry.userId.slice(0, 8)} •{' '}
                          {formatDistanceToNow(new Date(entry.requestedAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                    </Link>
                    <Badge
                      variant={
                        entry.status === 'WAITING'
                          ? 'secondary'
                          : entry.status === 'IN_PROGRESS'
                          ? 'default'
                          : 'outline'
                      }
                      className={entry.status === 'IN_PROGRESS' ? 'bg-green-500 text-white' : ''}
                    >
                      {entry.status === 'WAITING'
                        ? 'Waiting'
                        : entry.status === 'IN_PROGRESS'
                        ? 'In Progress'
                        : entry.status}
                    </Badge>
                  </div>
                  {entry.status === 'IN_PROGRESS' ? (
                    <Button
                      onClick={() => {
                        setSelectedEntry(entry.id);
                        setWherebyUrl(entry.wherebyHostUrl || '');
                        setShowWherebyEmbed(true);
                      }}
                      disabled={!entry.wherebyHostUrl}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Video className="mr-2 h-4 w-4" />
                      Join
                    </Button>
                  ) : (
                    <Button
                      onClick={() =>
                        handleStartValidation(
                          entry.id,
                          entry.wherebyHostUrl || '',
                        )
                      }
                      disabled={
                        !adminAvailability?.isAvailable ||
                        startValidation.isPending ||
                        !entry.wherebyHostUrl
                      }
                    >
                      {startValidation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Video className="mr-2 h-4 w-4" />
                          Start
                        </>
                      )}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
