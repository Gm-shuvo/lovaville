import { ModerationDecision, ModerationReason } from '../generated/prisma';

export interface ModerationResult {
  decision: ModerationDecision;
  confidence: number; // 0-1 scale
  reasons: ModerationReason[];
  explanation: string;
  flaggedCategories?: string[];
  suggestedAction?: string;
  reviewRequired: boolean;
}

export interface ModerationContext {
  contentType: 'post' | 'comment';
  authorId: string;
  parentContent?: string; // For comments, the parent post content
  userHistory?: {
    previousViolations: number;
    accountAge: number; // in days
    isVerified: boolean;
  };
}

export interface ModerationRequestData {
  contentId: string;
  content: string;
  context: ModerationContext;
}

export interface OpenAIModerationResult {
  flagged: boolean;
  categories: {
    hate: boolean;
    harassment: boolean;
    violence: boolean;
    'self-harm': boolean;
    sexual: boolean;
    [key: string]: boolean;
  };
  category_scores: {
    hate: number;
    harassment: number;
    violence: number;
    'self-harm': number;
    sexual: number;
    [key: string]: number;
  };
}

export interface OpenAIModerationResponse {
  results: OpenAIModerationResult[];
}

export interface GPTModerationResult {
  decision: string;
  confidence: number;
  reasons: string[];
  explanation: string;
  suggestedAction?: string;
  reviewRequired: boolean;
}
