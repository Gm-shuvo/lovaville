'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogCategory, logger } from '@/lib/logger';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

interface AuthContainerProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function AuthContainer({ activeTab, onTabChange }: AuthContainerProps) {
  return (
    <div className="mx-auto w-full max-w-sm sm:max-w-md">
      {/* Mobile: Full-screen form without card */}
      <div className="block sm:hidden">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-foreground">
              {activeTab === 'login' ? 'Welcome back' : 'Get started'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {activeTab === 'login'
                ? 'Enter your credentials to access your account'
                : 'Create your account to start exploring'
              }
            </p>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login" className="text-sm font-medium">
                Sign In
              </TabsTrigger>
              <TabsTrigger value="register" className="text-sm font-medium">
                Sign Up
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4">
              <LoginForm
                onSuccess={() => {
                  logger.info(LogCategory.AUTH, 'AuthContainer - Login form reported success');
                }}
              />
            </TabsContent>

            <TabsContent value="register" className="space-y-4">
              <RegisterForm
                onSuccess={() => {
                  logger.info(LogCategory.AUTH, 'AuthContainer - Registration successful');
                }}
              />
            </TabsContent>
          </Tabs>

          {/* Terms notice */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>

      {/* Desktop: Card-based layout */}
      <div className="hidden sm:block">
        <Card className="border-border/50 shadow-lg">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-semibold text-center">
              {activeTab === 'login' ? 'Welcome back' : 'Get started'}
            </CardTitle>
            <CardDescription className="text-center">
              {activeTab === 'login'
                ? 'Enter your credentials to access your account'
                : 'Create your account to start exploring'
              }
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-0">
            <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" className="text-sm font-medium">
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="register" className="text-sm font-medium">
                  Sign Up
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4">
                <LoginForm
                  onSuccess={() => {
                    logger.info(LogCategory.AUTH, 'AuthContainer - Login form reported success');
                  }}
                />
              </TabsContent>

              <TabsContent value="register" className="space-y-4">
                <RegisterForm
                  onSuccess={() => {
                    logger.info(LogCategory.AUTH, 'AuthContainer - Registration successful');
                  }}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Terms notice for desktop */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}
