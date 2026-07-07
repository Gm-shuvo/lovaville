'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    BarChart3,
    Bell,
    FlaskConical,
    Loader2,
    Palette,
    Plug,
    Settings,
    TestTube,
    Users
} from 'lucide-react';
import Link from 'next/link';

const TEST_SECTIONS = [
  {
    id: 'notifications',
    title: 'Notification Testing',
    description: 'Test notification system functionality',
    href: '/test/notifications',
    icon: Bell,
    status: 'new',
    color: 'text-info',
    features: ['Send notifications', 'View notification list', 'Test bulk operations', 'Statistics dashboard'],
  },
  {
    id: 'socket',
    title: 'Socket Testing',
    description: 'Test WebSocket connections and real-time features',
    href: '/test/socket',
    icon: Plug,
    status: 'stable',
    color: 'text-success',
    features: ['Connection testing', 'Message broadcasting', 'Presence tracking', 'Real-time events'],
  },
  {
    id: 'socket-demo',
    title: 'Socket Demo',
    description: 'Interactive socket demonstrations',
    href: '/test/socket-demo',
    icon: FlaskConical,
    status: 'beta',
    color: 'text-primary',
    features: ['Live demos', 'Interactive examples', 'Performance testing'],
  },
  {
    id: 'admin',
    title: 'Admin Testing',
    description: 'Admin panel and management features',
    href: '/test/admin',
    icon: Settings,
    status: 'stable' as const,
    color: 'text-error',
    features: ['User management', 'System settings', 'Admin controls'],
  },
  {
    id: 'dashboard',
    title: 'Dashboard Testing',
    description: 'Dashboard components and analytics',
    href: '/test/dashboard',
    icon: BarChart3,
    status: 'stable',
    color: 'text-warning',
    features: ['Charts and graphs', 'Data visualization', 'Performance metrics'],
  },
  {
    id: 'colors',
    title: 'Color System',
    description: 'UI color palette and theme testing',
    href: '/test/colors',
    icon: Palette,
    status: 'stable',
    color: 'text-accent',
    features: ['Color swatches', 'Theme variations', 'Accessibility testing'],
  },
  {
    id: 'loading',
    title: 'Loading Examples',
    description: 'Loading states and skeleton components',
    href: '/test/loading-examples',
    icon: Loader2,
    status: 'stable',
    color: 'text-muted-foreground',
    features: ['Skeleton screens', 'Loading spinners', 'Progress indicators'],
  },
];

const STATUS_CONFIG = {
  new: { variant: 'default' as const, label: 'New' },
  beta: { variant: 'secondary' as const, label: 'Beta' },
  stable: { variant: 'outline' as const, label: 'Stable' },
  deprecated: { variant: 'destructive' as const, label: 'Deprecated' },
};

export default function TestPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <TestTube className="h-10 w-10 text-info" />
          <h1 className="text-4xl font-bold">Testing Center</h1>
        </div>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Comprehensive testing environment for all application features and components
        </p>
        <Separator className="max-w-xs mx-auto" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold">{TEST_SECTIONS.length}</p>
              <p className="text-sm text-muted-foreground">Test Sections</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-success">
                {TEST_SECTIONS.filter(s => s.status === 'stable').length}
              </p>
              <p className="text-sm text-muted-foreground">Stable</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-info">
                {TEST_SECTIONS.filter(s => s.status === 'new').length}
              </p>
              <p className="text-sm text-muted-foreground">New</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Test Sections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TEST_SECTIONS.map((section) => {
          const Icon = section.icon;
          const statusConfig = STATUS_CONFIG[section.status as keyof typeof STATUS_CONFIG];

          return (
            <Card key={section.id} className="group hover:shadow-lg transition-all duration-200">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-muted group-hover:bg-background transition-colors`}>
                      <Icon className={`h-6 w-6 ${section.color}`} />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{section.title}</CardTitle>
                      <Badge
                        variant={statusConfig.variant}
                        className="mt-1 text-xs"
                      >
                        {statusConfig.label}
                      </Badge>
                    </div>
                  </div>
                </div>
                <CardDescription className="text-sm leading-relaxed">
                  {section.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0 space-y-4">
                {/* Features */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground">Features:</h4>
                  <ul className="text-sm space-y-1">
                    {section.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <Button asChild className="w-full group-hover:shadow-sm">
                  <Link href={section.href}>
                    Open {section.title}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Development Note */}
      <div className="max-w-4xl mx-auto">
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <Users className="h-8 w-8 text-muted-foreground mx-auto" />
              <h3 className="font-semibold">Development Testing Environment</h3>
              <p className="text-sm text-muted-foreground">
                These testing pages are designed for development and QA purposes.
                Each section provides comprehensive testing capabilities for different aspects of the application.
              </p>
              <div className="flex justify-center gap-2 mt-4">
                <Badge variant="outline">React Query</Badge>
                <Badge variant="outline">Socket.IO</Badge>
                <Badge variant="outline">NestJS</Badge>
                <Badge variant="outline">Prisma</Badge>
                <Badge variant="outline">TypeScript</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
