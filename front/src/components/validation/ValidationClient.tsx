'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useValidationApi } from '@/hooks/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Video, Clock, Users, CheckCircle } from 'lucide-react';
import { WherebyEmbed } from './WherebyEmbed';

export function ValidationClient() {
  const t = useTranslations('validation');
  const router = useRouter();
  const {
    requestValidation,
    useQueueStatus,
    cancelValidation,
    useAdminAvailable,
  } = useValidationApi();

  const { data: queueStatus, isLoading: statusLoading } = useQueueStatus();
  const { data: adminAvailable } = useAdminAvailable();
  const [showWherebyEmbed, setShowWherebyEmbed] = useState(false);

  const handleRequestValidation = () => {
    requestValidation.mutate();
  };

  const handleJoinValidation = () => {
    setShowWherebyEmbed(true);
  };

  const handleCancel = () => {
    cancelValidation.mutate(undefined, {
      onSuccess: () => {
        router.push('/pending-approval');
      },
    });
  };

  // If loading
  if (statusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      </div>
    );
  }

  // If validation completed
  if (queueStatus?.status === 'COMPLETED') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
        {/* Decorative blur circles */}
        <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <Card className="w-full max-w-md relative z-10 border-green-200/50 dark:border-green-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-green-500/10 rounded-2xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="p-4 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full shadow-lg shadow-green-500/30">
                <CheckCircle className="h-12 w-12 sm:h-16 sm:w-16 text-white" />
              </div>
            </div>
            <CardTitle className="text-center text-xl sm:text-2xl bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent font-bold">
              {t('completed.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-gray-600 dark:text-gray-300">
              {t('completed.description')}
            </p>
            <Button
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105 transition-all"
              onClick={() => router.push('/')}
            >
              {t('completed.accessPlatform')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showWherebyEmbed && queueStatus?.wherebyRoomUrl) {
    return (
      <WherebyEmbed
        roomUrl={queueStatus.wherebyRoomUrl}
        onClose={() => setShowWherebyEmbed(false)}
      />
    );
  }

  if (queueStatus?.status === 'IN_PROGRESS' && queueStatus?.wherebyRoomUrl) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
        {/* Decorative blur circles */}
        <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <Card className="w-full max-w-md relative z-10 border-green-200/50 dark:border-green-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-green-500/10 rounded-2xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="p-4 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full shadow-lg shadow-green-500/30">
                <Video className="h-12 w-12 sm:h-16 sm:w-16 animate-pulse text-white" />
              </div>
            </div>
            <CardTitle className="text-center text-xl sm:text-2xl bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent font-bold">
              {t('inProgress.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert className="border-green-200/50 dark:border-green-800/50 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-200 font-medium">
                {t('inProgress.alertDescription')}
              </AlertDescription>
            </Alert>

            <div className="space-y-2 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200/50 dark:border-purple-800/50 p-4">
              <h3 className="font-semibold text-purple-900 dark:text-purple-100">{t('inProgress.reminders.title')}</h3>
              <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-300">
                <li>✓ {t('inProgress.reminders.goodConnection')}</li>
                <li>✓ {t('inProgress.reminders.allowAccess')}</li>
                <li>✓ {t('inProgress.reminders.haveId')}</li>
              </ul>
            </div>

            <Button
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105 transition-all"
              size="lg"
              onClick={handleJoinValidation}
            >
              <Video className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
              {t('inProgress.joinButton')}
            </Button>

            <Button
              variant="outline"
              className="w-full h-10 sm:h-12 text-sm sm:text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all"
              onClick={handleCancel}
              disabled={cancelValidation.isPending}
            >
              {cancelValidation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('inProgress.cancelling')}
                </>
              ) : (
                t('inProgress.cancelButton')
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (queueStatus?.status === 'WAITING') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
        {/* Decorative blur circles */}
        <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <Card className="w-full max-w-md relative z-10 border-amber-200/50 dark:border-amber-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-amber-500/10 rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-center text-xl sm:text-2xl bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent font-bold">
              {t('waiting.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full shadow-lg shadow-purple-500/30">
                  <Users className="h-12 w-12 sm:h-16 sm:w-16 text-white" />
                </div>
                <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-sm font-bold text-white shadow-lg shadow-amber-500/30">
                  {queueStatus.position || 0}
                </div>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  {t('waiting.position', { position: queueStatus.position || 0 })}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {t('waiting.inQueue')}
                </p>
              </div>
            </div>

            {queueStatus.estimatedWaitTime && (
              <Alert className="border-amber-200/50 dark:border-amber-800/50 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <AlertDescription className="text-amber-800 dark:text-amber-200 font-medium">
                  {t('waiting.estimatedWait')}{' '}
                  <span className="font-semibold">
                    {t('waiting.minutes', { time: queueStatus.estimatedWaitTime })}
                  </span>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200/50 dark:border-purple-800/50 p-4">
              <h3 className="font-semibold text-purple-900 dark:text-purple-100">{t('waiting.whileWaiting.title')}</h3>
              <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-300">
                <li>• {t('waiting.whileWaiting.checkCamera')}</li>
                <li>• {t('waiting.whileWaiting.findQuietPlace')}</li>
                <li>• {t('waiting.whileWaiting.prepareId')}</li>
                <li>• {t('waiting.whileWaiting.duration')}</li>
              </ul>
            </div>

            <Button
              variant="outline"
              className="w-full h-10 sm:h-12 text-sm sm:text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all"
              onClick={handleCancel}
              disabled={cancelValidation.isPending}
            >
              {cancelValidation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('inProgress.cancelling')}
                </>
              ) : (
                t('waiting.cancelAndReturn')
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Initial state - request validation
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <Card className="w-full max-w-md relative z-10 border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
        <CardHeader>
          <CardTitle className="text-center text-xl sm:text-2xl bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent font-bold">{t('initial.title')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-center">
            <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full shadow-lg shadow-purple-500/30">
              <Video className="h-16 w-16 sm:h-20 sm:w-20 text-white" />
            </div>
          </div>

          <div className="space-y-2 text-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {t('initial.header')}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {t('initial.description')}
            </p>
          </div>

          {adminAvailable?.isAvailable ? (
            <Alert className="border-green-200/50 dark:border-green-800/50 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-200 font-medium">
                {t('initial.adminAvailableAlert')}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-amber-200/50 dark:border-amber-800/50 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200 font-medium">
                {t('initial.adminUnavailableAlert')}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200/50 dark:border-purple-800/50 p-4">
            <h3 className="font-semibold text-purple-900 dark:text-purple-100">{t('initial.beforeStarting.title')}</h3>
            <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-300">
              <li>✓ {t('initial.beforeStarting.goodConnection')}</li>
              <li>✓ {t('initial.beforeStarting.allowAccess')}</li>
              <li>✓ {t('initial.beforeStarting.prepareId')}</li>
              <li>✓ {t('initial.beforeStarting.findQuietPlace')}</li>
            </ul>
          </div>

          <Button
            className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            size="lg"
            onClick={handleRequestValidation}
            disabled={requestValidation.isPending || !adminAvailable?.isAvailable}
          >
            {requestValidation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                {t('initial.connecting')}
              </>
            ) : adminAvailable?.isAvailable ? (
              <>
                <Video className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                {t('initial.startButton')}
              </>
            ) : (
              <>
                <Users className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                {t('initial.noAdminButton')}
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            className="w-full h-10 sm:h-12 text-sm sm:text-base text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30"
            onClick={() => router.push('/pending-approval')}
          >
            {t('initial.returnLater')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
