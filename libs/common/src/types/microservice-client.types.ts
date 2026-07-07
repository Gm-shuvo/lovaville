import { Observable } from 'rxjs';
import { BaseResponseDto } from '../dto/base-response.dto';

/**
 * Type-safe microservice communication types
 */

// Raw microservice response (what we actually get)
export interface RawMicroserviceResponse {
  success?: boolean;
  data?: unknown;
  message?: string;
  error?: string;
  statusCode?: number;
  [key: string]: unknown;
}

// Type guard to check if response is valid BaseResponseDto
export function isValidServiceResponse<T>(
  response: unknown,
): response is BaseResponseDto<T> {
  return (
    typeof response === 'object' &&
    response !== null &&
    'success' in response &&
    typeof (response as BaseResponseDto<T>).success === 'boolean'
  );
}

// Type guard to check if response is successful
export function isSuccessfulResponse<T>(
  response: unknown,
): response is BaseResponseDto<T> & { success: true } {
  return isValidServiceResponse<T>(response) && response.success === true;
}

// Type guard to check if response is an error
export function isValidErrorResponse<T>(
  response: unknown,
): response is BaseResponseDto<T> & { success: false } {
  return isValidServiceResponse<T>(response) && response.success === false;
}

// Enhanced service response with error details
export interface ServiceCallOptions {
  timeout?: number;
  retries?: number;
  pattern: string;
  operation?: string;
}

// Result type for microservice calls
export type MicroserviceCallResult<T> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; statusCode?: number };

// Observable type for microservice calls
export type MicroserviceObservable<T> = Observable<
  BaseResponseDto<T> | RawMicroserviceResponse
>;
