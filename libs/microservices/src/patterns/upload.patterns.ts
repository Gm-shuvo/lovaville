export const UPLOAD_PATTERNS = {
  UPLOAD_GET_SIGNED_URL: { cmd: 'upload_get_signed_url' },
  UPLOAD_VALIDATE_FILE: { cmd: 'upload_validate_file' },
  UPLOAD_DELETE_FILE: { cmd: 'upload_delete_file' },
  UPLOAD_LIST_FILES: { cmd: 'upload_list_files' },
} as const;
