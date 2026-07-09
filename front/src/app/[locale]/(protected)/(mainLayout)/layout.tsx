import { SubscriptionTester } from '@/components/dev/SubscriptionTester';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { Header } from '@/components/layout/Header';
import { MainContent } from '@/components/layout/MainContent';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { ChatManagerProvider } from '@/components/messaging/ChatManager';
import { PaymentModal } from '@/components/payment/PaymentModal';
import { SubscriptionGuard } from '@/components/subscription/SubscriptionGuard';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { isPaywallEnabled } from '@/config/feature-flags';
import ProfileCompletionGuard from '@/guards/ProfileCompletionGuard';
import { RequireActiveStatus } from '@/guards/StatusGuard';
import { SocketProvider } from '@/providers/SocketProvider';
import { SubscriptionProvider } from '@/providers/SubscriptionProvider';

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireActiveStatus>
      <ProfileCompletionGuard>
        <SubscriptionProvider>
          <SocketProvider showNotifications={false}>
            <ChatManagerProvider>
              <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                  <Header />
                  <MainContent>{children}</MainContent>
                </SidebarInset>
                <RightSidebar />
              </SidebarProvider>
              <SubscriptionGuard />
              {isPaywallEnabled() ? <PaymentModal /> : null}
            </ChatManagerProvider>
          </SocketProvider>
        </SubscriptionProvider>
      </ProfileCompletionGuard>
      <SubscriptionTester />
    </RequireActiveStatus>
  );
}
