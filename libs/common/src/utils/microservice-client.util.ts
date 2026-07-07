import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { TimeoutError, firstValueFrom, timeout } from 'rxjs';
import { BaseResponseDto } from '../dto/base-response.dto';
import {
  MicroserviceCallResult,
  ServiceCallOptions,
  isSuccessfulResponse,
  isValidErrorResponse,
  isValidServiceResponse,
} from '../types/microservice-client.types';

/**
 * Type-safe microservice client utility
 *
 * This utility provides type-safe communication with microservices,
 * handles RxJS conversion, and validates response types at runtime.
 */
export class MicroserviceClient {
  private readonly logger = new Logger(MicroserviceClient.name);

  /**
   * Send a message to a microservice with full type safety
   */
  async sendSafe<T>(
    client: ClientProxy,
    pattern: string | object,
    data: unknown,
    options: Partial<ServiceCallOptions> = {},
  ): Promise<MicroserviceCallResult<T>> {
    const { timeout: timeoutMs = 5000, operation = 'microservice call' } =
      options;

    try {
      // const patternStr = typeof pattern === 'string' ? pattern : JSON.stringify(pattern);
      // this.logger.debug(`Sending ${operation} to pattern: ${patternStr}`);

      // Send request with timeout
      const observable = client.send(pattern, data).pipe(timeout(timeoutMs));
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const response = await firstValueFrom(observable);

      // this.logger.debug(
      //   `Received response for ${operation}:`,
      //   JSON.stringify(response, null, 2),
      // );

      // Validate response structure
      if (!isValidServiceResponse<T>(response)) {
        this.logger.error(
          `Invalid response structure for ${operation}:`,
          response,
        );
        return {
          success: false,
          error: 'Invalid response format from microservice',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        };
      }

      // Check if response indicates success
      if (isSuccessfulResponse<T>(response)) {
        return {
          success: true,
          data: response.data as T,
          message: response.message,
        };
      }

      // Handle error response
      if (isValidErrorResponse<T>(response)) {
        this.logger.warn(`${operation} returned error:`, response.error);
        return {
          success: false,
          error: response.error ?? 'Unknown error from microservice',
          statusCode: HttpStatus.BAD_REQUEST,
        };
      }

      // Fallback for unexpected response format
      this.logger.error(
        `Unexpected response format for ${operation}:`,
        response,
      );
      return {
        success: false,
        error: 'Unexpected response format from microservice',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    } catch (error) {
      // Handle timeout
      if (error instanceof TimeoutError) {
        this.logger.error(`${operation} failed:`, error);
        return {
          success: false,
          error: `Microservice request timed out after ${timeoutMs}ms`,
          statusCode: HttpStatus.REQUEST_TIMEOUT,
        };
      }

      // Handle other errors
      const errorMessage = this.extractErrorMessage(error);
      const statusCode = this.extractStatusCode(error);

      // Only log as error if it's not a 404 (which is often expected, like deleted users)
      if (statusCode === Number(HttpStatus.NOT_FOUND)) {
        this.logger.debug(`${operation} returned 404: ${errorMessage}`);
      } else {
        this.logger.error(`${operation} failed:`, error);
      }

      return {
        success: false,
        error: errorMessage,
        statusCode,
      };
    }
  }

  /**
   * Send a message and unwrap the data (throws on error)
   * Use this when you want to handle errors via exception filters
   */
  async sendAndUnwrap<T>(
    client: ClientProxy,
    pattern: string | object,
    data: unknown,
    options: Partial<ServiceCallOptions> = {},
  ): Promise<T> {
    const result = await this.sendSafe<T>(client, pattern, data, options);

    if (result.success) {
      return result.data;
    }

    // Throw appropriate HTTP exception
    const statusCode = result.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;
    throw new HttpException(result.error, statusCode);
  }

  /**
   * Send a message and return BaseResponseDto (for direct API responses)
   */
  async sendAndWrap<T>(
    client: ClientProxy,
    pattern: string | object,
    data: unknown,
    options: Partial<ServiceCallOptions> = {},
  ): Promise<BaseResponseDto<T>> {
    const result = await this.sendSafe<T>(client, pattern, data, options);

    if (result.success) {
      return {
        success: true,
        data: result.data,
        message: result.message ?? 'Operation completed successfully',
      };
    }

    return {
      success: false,
      data: null as T,
      message: 'An error occurred while processing your request',
      error: result.error,
    };
  }

  /**
   * Extract error message from nested error structures
   */
  private extractErrorMessage(error: unknown): string {
    if (typeof error === 'string') {
      return error;
    }

    if (error instanceof Error) {
      return error.message;
    }

    if (error && typeof error === 'object') {
      const errorObj = error as Record<string, unknown>;

      // Check for nested error structures
      if (errorObj.error && typeof errorObj.error === 'object') {
        const nestedError = errorObj.error as Record<string, unknown>;
        if (typeof nestedError.error === 'string') {
          return nestedError.error;
        }
      }

      // Check for direct error message
      if (typeof errorObj.error === 'string') {
        return errorObj.error;
      }

      // Check for message property
      if (typeof errorObj.message === 'string') {
        return errorObj.message;
      }

      // Fallback to JSON representation
      try {
        return JSON.stringify(error);
      } catch {
        return 'Unparseable error object';
      }
    }

    return 'Unknown error';
  }

  /**
   * Extract status code from error structures
   */
  private extractStatusCode(error: unknown): number {
    if (error && typeof error === 'object') {
      const errorObj = error as Record<string, unknown>;

      // Check for nested error structures
      if (errorObj.error && typeof errorObj.error === 'object') {
        const nestedError = errorObj.error as Record<string, unknown>;
        if (typeof nestedError.statusCode === 'number') {
          return nestedError.statusCode;
        }
      }

      // Check for direct status code
      if (typeof errorObj.statusCode === 'number') {
        return errorObj.statusCode;
      }

      // Check for status property
      if (typeof errorObj.status === 'number') {
        return errorObj.status;
      }
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
