import { HttpStatus } from '@nestjs/common';

/**
 * Type definitions for exception handling
 * These types ensure type safety in our exception filters
 */

// Standard HTTP exception response structure
export interface HttpExceptionResponse {
  message: string | string[];
  error?: string;
  statusCode: number;
}

// RPC exception error structure
export interface RpcExceptionError {
  message: string;
  statusCode?: HttpStatus;
  code?: string;
  details?: unknown;
}

// Express request interface (for HTTP contexts)
export interface RequestWithMethod {
  method?: string;
  url?: string;
  path?: string;
}

// Express response interface (for HTTP contexts)
export interface ResponseWithStatus {
  status: (code: number) => ResponseWithStatus;
  json: (body: unknown) => ResponseWithStatus;
}

// Type guard to check if an object has status and json methods
export function isHttpResponse(obj: unknown): obj is ResponseWithStatus {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'status' in obj &&
    typeof (obj as { status: unknown }).status === 'function' &&
    'json' in obj &&
    typeof (obj as { json: unknown }).json === 'function'
  );
}

// Type guard to check if an object is an HTTP exception response
export function isHttpExceptionResponse(
  obj: unknown,
): obj is HttpExceptionResponse {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'message' in obj &&
    (typeof (obj as { message: unknown }).message === 'string' ||
      Array.isArray((obj as { message: unknown }).message))
  );
}

// Type guard to check if an object is an RPC exception error
export function isRpcExceptionError(obj: unknown): obj is RpcExceptionError {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'message' in obj &&
    typeof (obj as { message: unknown }).message === 'string'
  );
}

// Helper to safely extract message from different error types
export function extractErrorMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }

  if (isHttpExceptionResponse(error)) {
    return Array.isArray(error.message)
      ? error.message.join(', ')
      : error.message;
  }

  if (isRpcExceptionError(error)) {
    return error.message;
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message;
    return typeof message === 'string' ? message : 'Unknown error';
  }

  return 'Unknown error';
}

// Helper to safely extract status code from different error types
export function extractStatusCode(
  error: unknown,
  defaultStatus: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
): HttpStatus {
  if (isHttpExceptionResponse(error)) {
    return error.statusCode;
  }

  if (isRpcExceptionError(error)) {
    return error.statusCode ?? defaultStatus;
  }

  if (error && typeof error === 'object' && 'statusCode' in error) {
    const statusCode = (error as { statusCode: unknown }).statusCode;
    return typeof statusCode === 'number' ? statusCode : defaultStatus;
  }

  return defaultStatus;
}
