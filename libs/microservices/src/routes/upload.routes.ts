export const uploadRoutes = {
  getSignedUrl: '/uploads/signed-url',
  validateFile: '/uploads/validate',
  deleteFile: (fileKey: string) => `/uploads/${fileKey}`,
  listFiles: '/uploads',
} as const;

export const UPLOAD_ROUTES = uploadRoutes;
