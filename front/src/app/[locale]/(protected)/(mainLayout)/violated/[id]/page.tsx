'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useModerationDetails } from '@/hooks/api/useSocialApi';
import { ModerationDecisionDto, ModerationReasonDto } from '@app/common/dto/social/moderation-frontend.dto';
import { AlertTriangle, ArrowLeft, Brain, Clock, FileText, Shield, User } from 'lucide-react';
import { notFound, useParams, useRouter } from 'next/navigation';

export default function ViolatedContentPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { data: moderation, isLoading, error } = useModerationDetails(id);

  const handleBack = () => {
    router.back();
  };

  const handleContactSupport = () => {
    // TODO: Implement contact support functionality
    console.log('Contact support for content:', id);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/30">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card className="bg-card/60 backdrop-blur-sm animate-pulse">
            <CardHeader className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="h-6 w-6 bg-muted rounded"></div>
                <div className="h-6 w-32 bg-muted rounded"></div>
              </div>
              <div className="space-y-2">
                <div className="h-8 w-48 bg-muted rounded"></div>
                <div className="h-4 w-72 bg-muted rounded"></div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="h-4 w-full bg-muted rounded"></div>
                <div className="h-4 w-3/4 bg-muted rounded"></div>
              </div>
              <div className="h-32 bg-muted rounded-lg"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !moderation) {
    notFound();
  }

  const getDecisionBadge = (decision: ModerationDecisionDto) => {
    switch (decision) {
      case ModerationDecisionDto.REJECTED:
        return <Badge variant="destructive" className="flex items-center space-x-1">
          <AlertTriangle className="h-3 w-3" />
          <span>Rejected</span>
        </Badge>;
      case ModerationDecisionDto.FLAGGED:
        return <Badge variant="secondary" className="flex items-center space-x-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
          <AlertTriangle className="h-3 w-3" />
          <span>Flagged</span>
        </Badge>;
      case ModerationDecisionDto.APPROVED:
        return <Badge variant="default" className="flex items-center space-x-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
          <Shield className="h-3 w-3" />
          <span>Approved</span>
        </Badge>;
      default:
        return <Badge variant="outline">
          <span>{decision}</span>
        </Badge>;
    }
  };

  const getReasonLabels = (reasons: ModerationReasonDto[]) => {
    const reasonMap: Record<ModerationReasonDto, string> = {
      [ModerationReasonDto.HATE_SPEECH]: 'Hate Speech',
      [ModerationReasonDto.HARASSMENT]: 'Harassment',
      [ModerationReasonDto.VIOLENCE]: 'Violence',
      [ModerationReasonDto.SELF_HARM]: 'Self Harm',
      [ModerationReasonDto.SEXUAL_CONTENT]: 'Sexual Content',
      [ModerationReasonDto.SPAM]: 'Spam',
      [ModerationReasonDto.MISINFORMATION]: 'Misinformation',
      [ModerationReasonDto.IMPERSONATION]: 'Impersonation',
      [ModerationReasonDto.PRIVACY_VIOLATION]: 'Privacy Violation',
      [ModerationReasonDto.COPYRIGHT]: 'Copyright',
      [ModerationReasonDto.INAPPROPRIATE_LANGUAGE]: 'Inappropriate Language',
      [ModerationReasonDto.OFF_TOPIC]: 'Off Topic',
      [ModerationReasonDto.OTHER]: 'Other',
    };

    return reasons.map(reason => reasonMap[reason] || reason);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border/20">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="h-9 w-9 p-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Content Moderation</h1>
                <p className="text-sm text-muted-foreground">
                  {moderation.contentType === 'post' ? 'Post' : 'Comment'} moderation details
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Main Moderation Card */}
        <Card className="bg-card/60 backdrop-blur-sm border-border/40">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <CardTitle className="flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  <span>Content Violation Details</span>
                </CardTitle>
                <CardDescription>
                  This {moderation.contentType} was reviewed by our moderation system
                </CardDescription>
              </div>
              {getDecisionBadge(moderation.decision)}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Decision & Explanation */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground">Moderation Decision</h3>
              <div className="p-4 bg-muted/50 rounded-lg border border-border/30">
                <p className="text-foreground leading-relaxed">
                  {moderation.explanation}
                </p>
              </div>
            </div>

            {/* Violation Reasons */}
            {moderation.reasons && moderation.reasons.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">Violation Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {getReasonLabels(moderation.reasons).map((reason, index) => (
                    <Badge key={index} variant="outline" className="border-destructive/20 text-destructive">
                      {reason}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Content Preview */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground">Content</h3>
              <div className="p-4 bg-muted/30 rounded-lg border border-border/30 max-h-32 overflow-y-auto">
                <p className="text-muted-foreground text-sm font-mono break-words">
                  {moderation.content}
                </p>
              </div>
            </div>

            {/* Suggested Action */}
            {moderation.suggestedAction && (
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">Recommended Action</h3>
                <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800/30">
                  <p className="text-blue-800 dark:text-blue-200 text-sm">
                    {moderation.suggestedAction}
                  </p>
                </div>
              </div>
            )}

            <Separator />

            {/* Technical Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-3">
                <h4 className="font-medium text-foreground flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>Timeline</span>
                </h4>
                <div className="space-y-2 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Created:</span>
                    <span>{formatDate(moderation.createdAt)}</span>
                  </div>
                  {moderation.moderatedAt && (
                    <div className="flex justify-between">
                      <span>Reviewed:</span>
                      <span>{formatDate(moderation.moderatedAt)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Processing Time:</span>
                    <span>{moderation.processingTime}ms</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-foreground flex items-center space-x-2">
                  <Brain className="h-4 w-4" />
                  <span>AI Analysis</span>
                </h4>
                <div className="space-y-2 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Confidence:</span>
                    <span>{Math.round((moderation.confidence || 0) * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Provider:</span>
                    <span className="capitalize">{moderation.aiProvider}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Model:</span>
                    <span>{moderation.aiModel}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Community Guidelines Card */}
        <Card className="bg-card/60 backdrop-blur-sm border-border/40">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Understanding Our Community Guidelines</span>
            </CardTitle>
            <CardDescription>
              Learn more about what content is allowed on our platform
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground leading-relaxed">
              We strive to maintain a safe and respectful community for all users. Our content moderation system
              uses advanced AI to help identify potentially harmful content while human moderators provide oversight
              for complex cases.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                onClick={() => router.push('/community-guidelines')}
                className="flex items-center space-x-2"
              >
                <FileText className="h-4 w-4" />
                <span>Read Community Guidelines</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleContactSupport}
                className="flex items-center space-x-2"
              >
                <User className="h-4 w-4" />
                <span>Contact Support</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
