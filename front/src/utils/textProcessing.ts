
// Regular expressions for matching hashtags and mentions
export const HASHTAG_REGEX = /#[a-zA-Z0-9_]+/g;
export const MENTION_REGEX = /@[a-zA-Z0-9_-]+/g; // Allow hyphens for slugs

// Extract hashtags from text
export function extractHashtags(text: string): string[] {
  const matches = text.match(HASHTAG_REGEX);
  if (!matches) return [];

  return matches.map(tag => tag.slice(1).toLowerCase()); // Remove # and lowercase
}

// Extract mentions from text (returns slugs without @)
export function extractMentions(text: string): string[] {
  const matches = text.match(MENTION_REGEX);
  if (!matches) return [];

  return matches.map(mention => mention.slice(1)); // Remove @ to get the slug
}

// Create a basic mention map for posts (when we don't have user data)
export function createBasicMentionMap(text: string): Map<string, { id: string; name: string }> {
  const mentions = extractMentions(text);
  const mentionMap = new Map<string, { id: string; name: string }>();

  mentions.forEach(mentionSlug => {
    // For now, we'll use the slug as both the ID and name
    // This creates a clickable link that routes to /profile/[slug]
    const displayName = mentionSlug.replace(/-/g, ' '); // Convert slug to readable name
    mentionMap.set(mentionSlug, {
      id: mentionSlug, // Use slug as ID for routing
      name: displayName
    });
  });

  return mentionMap;
}

// Check if text contains hashtags or mentions
export function hasHashtagsOrMentions(text: string): boolean {
  return HASHTAG_REGEX.test(text) || MENTION_REGEX.test(text);
}

// Get plain text without hashtags and mentions for length calculation
export function getPlainText(text: string): string {
  return text
    .replace(HASHTAG_REGEX, '')
    .replace(MENTION_REGEX, '')
    .trim();
}

// Split text into parts for rendering (text, hashtags, mentions)
export interface TextPart {
  type: 'text' | 'hashtag' | 'mention';
  content: string;
  userId?: string; // For mentions
  username?: string; // Display name for mentions
  slug?: string; // User slug for routing
}

export function parseTextParts(text: string, mentionMap?: Map<string, { id: string; name: string }>): TextPart[] {
  const parts: TextPart[] = [];
  let lastIndex = 0;

      // Find all hashtags and mentions with their positions
    const patterns: Array<{ regex: RegExp; type: 'hashtag' | 'mention' }> = [
      { regex: /#[a-zA-Z0-9_]+/g, type: 'hashtag' },
      { regex: /@[a-zA-Z0-9_-]+/g, type: 'mention' } // Include hyphens for mentions
    ];

  const matches: Array<{
    match: string;
    index: number;
    type: 'hashtag' | 'mention';
    userId?: string;
    username?: string;
    slug?: string;
  }> = [];

  patterns.forEach(({ regex, type }) => {
    let match;
    regex.lastIndex = 0; // Reset regex

    while ((match = regex.exec(text)) !== null) {
      let userId: string | undefined;
      let username: string | undefined;
      let slug: string | undefined;

      if (type === 'mention') {
        const mentionSlug = match[0].slice(1); // Remove @

        if (mentionMap) {
          const mentionData = mentionMap.get(mentionSlug);
          userId = mentionData?.id;
          username = mentionData?.name;
        }

        // If no mapping found, convert slug to display name
        if (!username) {
          username = mentionSlug.replace(/-/g, ' ');
        }

        // Always store the slug for routing
        slug = mentionSlug;
      }

      matches.push({
        match: match[0],
        index: match.index,
        type,
        userId,
        username,
        slug
      });
    }
  });

  // Sort matches by position
  matches.sort((a, b) => a.index - b.index);

  // Build parts array
  matches.forEach(({ match, index, type, userId, username, slug }) => {
    // Add text before this match
    if (index > lastIndex) {
      const textBefore = text.slice(lastIndex, index);
      if (textBefore) {
        parts.push({ type: 'text', content: textBefore });
      }
    }

    // Add the match
    parts.push({
      type,
      content: match,
      userId,
      username,
      slug
    });

    lastIndex = index + match.length;
  });

  // Add remaining text
  if (lastIndex < text.length) {
    const remainingText = text.slice(lastIndex);
    if (remainingText) {
      parts.push({ type: 'text', content: remainingText });
    }
  }

  // If no matches found, return the whole text as one part
  if (parts.length === 0) {
    parts.push({ type: 'text', content: text });
  }

  return parts;
}
