'use client';

import { NotificationList } from '@/components/notifications';
import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function NotificationsPage() {
  const t = useTranslations();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
          <Bell className="h-8 w-8 text-purple-700 dark:text-purple-300" />
          {t('notifications.title')}
        </h1>
      </div>

      <NotificationList maxHeight="calc(100vh - 16rem)" />
    </div>
  );
}
