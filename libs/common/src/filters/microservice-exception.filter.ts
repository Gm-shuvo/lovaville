import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { BaseResponseDto } from '../dto/base-response.dto';
import {
  extractErrorMessage,
  extractStatusCode,
  isRpcExceptionError,
} from '../types/exception.types';

/**
 * Microservice Exception Filter
 *
 * This filter is specifically designed for microservices using TCP transport.
 * It catches all exceptions and returns them in BaseResponseDto format using RpcException.
 *
 * This ensures consistent error responses between microservices.
 */
@Catch()
export class MicroserviceExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(MicroserviceExceptionFilter.name);

  catch(exception: unknown, _host: ArgumentsHost): never {
    // Extract error message and status
    let errorMessage = 'Internal server error';
    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let isValidationError = false;

    if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      errorMessage = extractErrorMessage(exceptionResponse);
      isValidationError = httpStatus === HttpStatus.BAD_REQUEST;
    } else if (exception instanceof RpcException) {
      const error = exception.getError();
      if (typeof error === 'string') {
        errorMessage = error;
      } else if (isRpcExceptionError(error)) {
        errorMessage = error.message;
        httpStatus = error.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;
      } else {
        errorMessage = extractErrorMessage(error);
        httpStatus = extractStatusCode(error, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
    } else {
      errorMessage = extractErrorMessage(exception);
    }

    // Log the error (debug level for validation errors, error level for others)
    if (isValidationError) {
      this.logger.debug(`Validation error: ${errorMessage}`);
    } else {
      this.logger.error(
        'Microservice error occurred:',
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    // Create standardized error response using BaseResponseDto
    const errorResponse: BaseResponseDto<null> = {
      success: false,
      data: null,
      message: 'An error occurred while processing your request',
      error: errorMessage,
    };

    // Throw RpcException with the standardized response
    throw new RpcException({
      ...errorResponse,
      statusCode: httpStatus,
    });
  }
}
