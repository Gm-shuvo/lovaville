import { BaseResponseDto } from '../dto/base-response.dto';

/**
 * Standard Service Response Types
 *
 * These types ensure strict typing for all microservice responses.
 * All services should return responses that conform to these types.
 */

// Success response type
export type ServiceResponse<T> = BaseResponseDto<T>;

// Error response type
export type ServiceError = BaseResponseDto<null>;

// Generic microservice response - can be either success or error
export type MicroserviceResponse<T> = ServiceResponse<T> | ServiceError;

// Specific response types for common scenarios
export type CreateResponse<T> = ServiceResponse<T>;
export type UpdateResponse<T> = ServiceResponse<T>;
export type DeleteResponse = ServiceResponse<{ message: string }>;
export type FindResponse<T> = ServiceResponse<T>;
export type ListResponse<T> = ServiceResponse<T[]>;

/**
 * Helper type to extract the data type from a service response
 * Usage: ExtractResponseData<ServiceResponse<User>> = User
 */
export type ExtractResponseData<T> =
  T extends ServiceResponse<infer U> ? U : never;

/**
 * Type guard to check if a response is successful
 */
export function isSuccessResponse<T>(
  response: MicroserviceResponse<T>,
): response is ServiceResponse<T> {
  return response.success === true;
}

/**
 * Type guard to check if a response is an error
 */
export function isErrorResponse<T>(
  response: MicroserviceResponse<T>,
): response is ServiceError {
  return response.success === false;
}
