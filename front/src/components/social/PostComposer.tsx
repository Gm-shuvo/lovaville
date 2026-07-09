'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useCreatePost } from '@/hooks/api/useSocialApi';
import { useMultipleUpload } from '@/hooks/api/useUploadApi';
import { useAuth } from '@/hooks/useAuth';
import { useMentionInput } from '@/hooks/useMentionInput';
import { cn } from '@/lib/utils';
import {
  createPostSchema,
  type CreatePostFormData,
} from '@/lib/validations/social';
import { extractHashtags, hasHashtagsOrMentions } from '@/utils/textProcessing';
import type {
  FileInfoDto,
  MediaTypeDto,
  PostVisibilityDto,
} from '@app/common/client';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  FileImage,
  Globe,
  ImageIcon,
  MapPin,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { MentionAutocomplete } from './MentionAutocomplete';
import { RichText } from './RichText';
import { TaggedUserPicker } from './TaggedUserPicker';

interface PostComposerProps {
  className?: string;
  onPostCreated?: () => void;
  placeholder?: string;
  autoExpand?: boolean;
}

export function PostComposer({
  className = '',
  onPostCreated,
  placeholder,
  autoExpand = false,
}: PostComposerProps) {
  const t = useTranslations('postComposer');
  const { user } = useAuth();

  const VISIBILITY_OPTIONS = [
    {
      value: 'PUBLIC' as PostVisibilityDto,
      label: t('visibility.global.label'),
      description: t('visibility.global.description'),
      icon: Globe,
    },
    {
      value: 'FRIENDS' as PostVisibilityDto,
      label: t('visibility.connections.label'),
      description: t('visibility.connections.description'),
      icon: Users,
    },
  ];
  const [isExpanded, setIsExpanded] = useState(autoExpand);
  const [selectedMedia, setSelectedMedia] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [taggedUsers, setTaggedUsers] = useState<
    Array<{
      id: string;
      nickname?: string;
      email?: string;
      profilePictureUrl?: string;
    }>
  >([]);

  const createPost = useCreatePost();
  const multipleUpload = useMultipleUpload();

  const {
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      visibility: 'PUBLIC' as const,
      allowComments: true,
      content: '',
      hashtags: [],
      taggedUserIds: [],
      mentionedUserIds: [],
    },
  });

  const content = watch('content');
  const visibility = watch('visibility');

  const selectedVisibility = VISIBILITY_OPTIONS.find(
    opt => opt.value === visibility,
  );

  // Mention autocomplete functionality
  const {
    textareaRef,
    mentionAutocompleteRef,
    showMentionDropdown,
    searchResults,
    isSearching,
    selectedMentionIndex,
    dropdownPosition,
    handleInputChange: handleMentionInputChange,
    handleKeyDown: handleMentionKeyDown,
    handleCursorPositionChange,
    handleMentionSelect,
    setSelectedMentionIndex,
    getMentionedUserIds,
    mentionedUsers,
  } = useMentionInput({
    value: content || '',
    onChange: (value: string) => {
      setValue('content', value, { shouldValidate: true });
    },
  });

  const onSubmit = async (data: CreatePostFormData) => {
    try {
      const content = data.content?.trim() || undefined;

      // Auto-extract hashtags from content
      const hashtags = content ? extractHashtags(content) : [];

      // Get mentioned user IDs from the mention tracking
      const mentionedUserIds = getMentionedUserIds();

      // Upload media files if any
      let uploadedMedia: FileInfoDto[] = [];
      if (selectedMedia.length > 0) {
        setIsUploading(true);
        setUploadProgress(0);

        try {
          uploadedMedia = await multipleUpload.mutateAsync({
            files: selectedMedia,
            purpose: 'post_media',
            onProgress: (completed: number, total: number) => {
              setUploadProgress((completed / total) * 100);
            },
          });
        } catch (uploadError) {
          console.error('❌ Media upload failed:', uploadError);
          setIsUploading(false);
          throw uploadError;
        }

        setIsUploading(false);
      }

      // Create post with media
      const postPayload = {
        content,
        visibility: data.visibility,
        allowComments: data.allowComments,
        hashtags: hashtags.length > 0 ? hashtags : undefined,
        mentionedUserIds:
          mentionedUserIds.length > 0 ? mentionedUserIds : undefined,
        taggedUserIds:
          taggedUsers.length > 0 ? taggedUsers.map(u => u.id) : undefined,
        media: uploadedMedia.map((file, index) => ({
          fileKey: file.fileKey,
          url: file.url,
          type: file.fileType.toUpperCase() as MediaTypeDto,
          order: index,
        })),
      };

      await createPost.mutateAsync(postPayload);

      toast.info(t('toast.submitted.title'), {
        description: t('toast.submitted.description'),
        duration: 6000,
      });

      reset();
      setSelectedMedia([]);
      setTaggedUsers([]);
      setIsExpanded(false);
      setUploadProgress(0);
      onPostCreated?.();
    } catch (error: unknown) {
      setIsUploading(false);
      setUploadProgress(0);

      // Show specific error message for different types of failures
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      if (
        errorMessage.includes('Daily posting limit') ||
        errorMessage.includes('limit reached')
      ) {
        toast.error(t('toast.limitReached.title'), {
          description: errorMessage,
          duration: 6000,
        });
      } else if (
        errorMessage.includes('moderation') ||
        errorMessage.includes('content')
      ) {
        toast.error(t('toast.reviewFailed.title'), {
          description: t('toast.reviewFailed.description'),
          duration: 8000,
          action: {
            label: t('toast.reviewFailed.guidelines'),
            onClick: () => {
              // Could open community guidelines
              console.log('Open community guidelines');
            },
          },
        });
      } else {
        toast.error(t('toast.createFailed.title'), {
          description: errorMessage || t('toast.createFailed.description'),
          duration: 5000,
        });
      }
    }
  };

  const handleMediaSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);

    // Validate file types
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'video/webm',
    ];
    const validFiles = files.filter(file => {
      if (!allowedTypes.includes(file.type.toLowerCase())) {
        toast.error(t('media.unsupportedFile', { fileName: file.name }));
        return false;
      }

      // Check file size limits
      const maxImageSize = 10 * 1024 * 1024; // 10MB for images
      const maxVideoSize = 100 * 1024 * 1024; // 100MB for videos
      const isImage = file.type.startsWith('image/');
      const maxSize = isImage ? maxImageSize : maxVideoSize;

      if (file.size > maxSize) {
        const sizeLimit = isImage ? '10MB' : '100MB';
        const fileType = isImage ? t('media.images') : t('media.videos');
        toast.error(
          t('media.fileTooLarge', {
            fileName: file.name,
            type: fileType,
            limit: sizeLimit,
          }),
        );
        return false;
      }

      return true;
    });

    if (validFiles.length > 0) {
      setSelectedMedia(prev => [...prev, ...validFiles].slice(0, 10)); // Max 10 files
      setIsExpanded(true);
    }

    // Clear the input so the same file can be selected again
    event.target.value = '';
  };

  const removeMedia = (index: number) => {
    const newMedia = selectedMedia.filter((_, i) => i !== index);
    setSelectedMedia(newMedia);

    // If no media left and no content, collapse the composer (optional)
    if (newMedia.length === 0 && !content?.trim() && !autoExpand) {
      setIsExpanded(false);
    }
  };

  const handleExpand = () => {
    setIsExpanded(true);
  };

  const handleCancel = () => {
    reset();
    setSelectedMedia([]);
    setTaggedUsers([]);
    setIsExpanded(autoExpand);
  };

  const getAuthorInitials = () => {
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  return (
    <div className={cn('relative group mx-2 sm:mx-0', className)}>
      {/* Subtle glow on focus */}
      <div className='absolute -inset-[1px] bg-gradient-to-r from-purple-500/20 via-violet-500/20 to-indigo-500/20 rounded-3xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity duration-300'></div>

      {/* Main card - Clean Design */}
      <div
        className={cn(
          'relative bg-white dark:bg-gray-900',
          'rounded-3xl border border-purple-200/40 dark:border-gray-700',
          'shadow-lg',
          'transition-all duration-200',
          'hover:shadow-xl hover:border-purple-300/50 dark:hover:border-gray-600',
        )}
      >
        <form onSubmit={handleSubmit(onSubmit)} className='relative z-10'>
          {/* Modern Header */}
          <div className='p-4 sm:p-6 pb-3 sm:pb-4'>
            <div className='flex space-x-3 sm:space-x-4'>
              <div className='relative flex-shrink-0'>
                <Avatar className='h-10 w-10 sm:h-12 sm:w-12 ring-2 ring-purple-200/50 dark:ring-gray-700 shadow-sm transition-all duration-200 hover:ring-purple-300/60 dark:hover:ring-gray-600'>
                  <AvatarImage
                    src={user?.profile?.profilePictureUrl ?? undefined}
                    alt='You'
                  />
                  <AvatarFallback className='text-sm sm:text-base font-semibold bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 text-purple-700 dark:text-purple-400'>
                    {getAuthorInitials()}
                  </AvatarFallback>
                </Avatar>
              </div>

              <div className='flex-1 relative min-w-0'>
                <Textarea
                  ref={textareaRef}
                  placeholder={placeholder || t('placeholder')}
                  value={content || ''}
                  onClick={() => {
                    handleExpand();
                    handleCursorPositionChange();
                  }}
                  onFocus={() => {
                    handleExpand();
                    handleCursorPositionChange();
                  }}
                  onChange={e => {
                    setValue('content', e.target.value, {
                      shouldValidate: true,
                    });
                    handleMentionInputChange(e);
                  }}
                  onKeyDown={handleMentionKeyDown}
                  onSelect={handleCursorPositionChange}
                  rows={isExpanded ? 4 : 3}
                  maxLength={8000}
                  className={cn(
                    'resize-none bg-purple-50/30 dark:bg-gray-800 text-sm sm:text-base leading-relaxed text-gray-900 dark:text-gray-100',
                    'border border-purple-200/50 dark:border-gray-700',
                    'placeholder:text-gray-500 dark:placeholder:text-gray-400',
                    'focus-visible:ring-2 focus-visible:ring-purple-200 dark:focus-visible:ring-gray-600 focus-visible:border-purple-500 dark:focus-visible:border-purple-500',
                    'transition-all duration-200 w-full px-3 py-2.5 sm:px-4 sm:py-3',
                    'min-h-[44px] sm:min-h-[48px] rounded-xl',
                    'overflow-wrap-anywhere break-words hyphens-auto',
                    'word-break-break-all overflow-x-hidden',
                    'hover:border-purple-300 dark:hover:border-gray-600 hover:bg-purple-50/50 dark:hover:bg-gray-700/50',
                  )}
                  style={{
                    wordWrap: 'break-word',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                    hyphens: 'auto',
                  }}
                />

                {/* Mention Autocomplete Dropdown */}
                {showMentionDropdown && (
                  <div
                    className='absolute z-50'
                    style={{
                      top: dropdownPosition.top,
                      left: dropdownPosition.left,
                    }}
                  >
                    <MentionAutocomplete
                      ref={mentionAutocompleteRef}
                      users={searchResults}
                      isLoading={isSearching}
                      selectedIndex={selectedMentionIndex}
                      onSelectedIndexChange={setSelectedMentionIndex}
                      onSelect={handleMentionSelect}
                    />
                  </div>
                )}

                {errors.content && (
                  <p className='text-sm text-destructive mt-1'>
                    {errors.content.message}
                  </p>
                )}

                {/* Live preview of hashtags and mentions */}
                {content &&
                  (hasHashtagsOrMentions(content) ||
                    mentionedUsers.length > 0) && (
                    <div className='mt-3 p-3 sm:p-4 bg-purple-50/50 dark:bg-gray-800 rounded-xl border border-purple-200/40 dark:border-gray-700'>
                      <div className='text-gray-600 dark:text-gray-400 mb-2 text-xs font-medium flex items-center space-x-1.5'>
                        <Sparkles className='h-3.5 w-3.5 text-purple-600 dark:text-purple-400' />
                        <span>{t('preview')}</span>
                      </div>
                      <RichText text={content} mentionData={mentionedUsers} />
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* Media Preview Section - Show immediately when media is selected */}
          {selectedMedia.length > 0 && (
            <div className='px-4 sm:px-6 space-y-4'>
              <div className='space-y-3'>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3'>
                  {selectedMedia.map((file, index) => (
                    <div key={index} className='relative group'>
                      <div className='aspect-square bg-gradient-to-br from-purple-50/40 to-indigo-50/20 dark:from-gray-800 dark:to-gray-700 rounded-lg sm:rounded-xl flex items-center justify-center border border-purple-200/50 dark:border-gray-700 overflow-hidden shadow-sm hover:shadow-md transition-all duration-200'>
                        {file.type.startsWith('image/') ? (
                          <Image
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            fill
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <div className='text-center'>
                            <FileImage className='h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground mx-auto mb-1' />
                            <p className='text-xs text-muted-foreground truncate px-2'>
                              {file.name}
                            </p>
                          </div>
                        )}
                      </div>
                      <Button
                        type='button'
                        variant='destructive'
                        size='sm'
                        onClick={() => removeMedia(index)}
                        className='absolute -top-1 -right-1 sm:-top-2 sm:-right-2 h-5 w-5 sm:h-6 sm:w-6 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg hover:scale-110'
                        disabled={isUploading}
                      >
                        <X className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Upload Progress */}
                {isUploading && (
                  <div className='space-y-2'>
                    <div className='flex justify-between text-sm text-gray-600 dark:text-gray-400'>
                      <span>{t('media.uploading')}</span>
                      <span>{Math.round(uploadProgress)}%</span>
                    </div>
                    <div className='w-full bg-purple-100 dark:bg-gray-700 rounded-full h-2'>
                      <div
                        className='bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 h-2 rounded-full transition-all duration-300 ease-out'
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tagged Users Section - Collapsible */}
          {isExpanded && showTagPicker && (
            <div className='px-4 sm:px-6 pb-3'>
              <TaggedUserPicker
                selectedUsers={taggedUsers}
                onUsersChange={setTaggedUsers}
                maxUsers={20}
                placeholder={t('tagPeoplePlaceholder')}
              />
            </div>
          )}

          {/* Character Count - Only show when expanded and has content */}
          {isExpanded && content && (
            <div className='px-4 sm:px-6'>
              <div className='flex justify-between items-center text-xs sm:text-sm'>
                <span className='px-2 py-1 bg-purple-50 dark:bg-purple-950/30 rounded-full text-gray-600 dark:text-gray-400'>
                  {t('characterCount.current', { count: content?.length || 0 })}
                </span>
                {content.length > 7500 && (
                  <span className='text-amber-700 dark:text-amber-300 font-medium px-2 py-1 bg-amber-100 dark:bg-amber-900/30 rounded-full'>
                    {t('characterCount.remaining', {
                      count: 8000 - content.length,
                    })}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Always Visible Bottom Options */}
          <div className='px-4 sm:px-6 pb-4 sm:pb-6 pt-2'>
            <div className='flex items-center justify-between gap-2'>
              {/* Left side options */}
              <div className='flex items-center space-x-1 sm:space-x-2'>
                {/* Photo Button */}
                <div>
                  <input
                    type='file'
                    multiple
                    accept='image/jpeg,image/jpg,image/png,image/gif,image/webp,video/mp4,video/mpeg,video/quicktime,video/webm'
                    onChange={handleMediaSelect}
                    className='hidden'
                    id='media-upload'
                  />
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() =>
                      document.getElementById('media-upload')?.click()
                    }
                    className='h-8 px-2 sm:h-9 sm:px-3 rounded-full hover:bg-purple-50 dark:hover:bg-gray-800 hover:text-purple-600 dark:hover:text-purple-400 transition-colors duration-200'
                  >
                    <ImageIcon className='h-4 w-4 mr-1 sm:mr-1.5' />
                    <span className='text-xs sm:text-sm hidden xs:inline'>
                      {t('buttons.photo')}
                    </span>
                  </Button>
                </div>

                {/* Tag People Button */}
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => setShowTagPicker(!showTagPicker)}
                  className='h-8 px-2 sm:h-9 sm:px-3 rounded-full hover:bg-purple-50 dark:hover:bg-gray-800 hover:text-purple-600 dark:hover:text-purple-400 transition-colors duration-200'
                >
                  <UserPlus className='h-4 w-4 mr-1 sm:mr-1.5' />
                  <span className='text-xs sm:text-sm hidden xs:inline'>
                    {t('buttons.tag')}
                    {taggedUsers.length > 0 && ` (${taggedUsers.length})`}
                  </span>
                </Button>

                {/* Travel Button */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        disabled
                        className='h-8 px-2 sm:h-9 sm:px-3 rounded-full transition-all duration-200 flex-shrink-0 opacity-50 cursor-not-allowed'
                      >
                        <MapPin className='h-4 w-4 mr-1 sm:mr-1.5' />
                        <span className='text-xs sm:text-sm hidden xs:inline'>
                          {t('buttons.travel')}
                        </span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('buttons.comingSoon')}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Visibility Selector Button */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant='ghost'
                      size='sm'
                      className='h-8 px-2 sm:h-9 sm:px-3 rounded-full hover:bg-purple-50 dark:hover:bg-gray-800 hover:text-purple-600 dark:hover:text-purple-400 transition-colors duration-200'
                    >
                      {selectedVisibility && (
                        <selectedVisibility.icon className='h-4 w-4 mr-1 sm:mr-1.5' />
                      )}
                      <span className='text-xs sm:text-sm hidden xs:inline'>
                        {selectedVisibility?.label ||
                          t('visibility.global.label')}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='start' className='w-56'>
                    {VISIBILITY_OPTIONS.map(option => (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => setValue('visibility', option.value)}
                        className='flex items-start space-x-3 p-3 hover:bg-purple-50 dark:hover:bg-gray-800 hover:text-purple-600 dark:hover:text-purple-400 transition-colors duration-200 cursor-pointer'
                      >
                        <option.icon className='h-5 w-5 mt-0.5 text-muted-foreground' />
                        <div>
                          <div className='font-medium'>{option.label}</div>
                          <div className='text-sm text-muted-foreground'>
                            {option.description}
                          </div>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Elegant Outlined Post Button */}
              <Button
                type='submit'
                disabled={
                  (!content?.trim() && selectedMedia.length === 0) ||
                  createPost.isPending ||
                  isUploading ||
                  !isValid
                }
                className={cn(
                  'h-9 px-6 sm:h-10 sm:px-8 rounded-full font-bold text-sm sm:text-base',
                  'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 text-white',
                  'border-2 border-purple-300/20 dark:border-purple-700/20',
                  'shadow-md hover:shadow-lg hover:shadow-purple-500/30',
                  'transition-all duration-300',
                  'hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 hover:-translate-y-0.5',
                  'active:translate-y-0',
                  'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0',
                )}
              >
                {isUploading ? (
                  <div className='flex items-center space-x-2'>
                    <div className='w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin' />
                    <span>{t('buttons.uploading')}</span>
                  </div>
                ) : createPost.isPending ? (
                  <div className='flex items-center space-x-2'>
                    <div className='w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin' />
                    <span>{t('buttons.posting')}</span>
                  </div>
                ) : (
                  t('buttons.post')
                )}
              </Button>
            </div>

            {/* Cancel button - only show when expanded */}
            {isExpanded && (content?.trim() || selectedMedia.length > 0) && (
              <div className='flex justify-center mt-3'>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleCancel}
                  disabled={createPost.isPending}
                  className='text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30'
                >
                  {t('buttons.cancel')}
                </Button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
