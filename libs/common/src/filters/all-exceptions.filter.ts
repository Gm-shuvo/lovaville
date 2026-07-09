import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseResponseDto } from '../dto/base-response.dto';
import {
  RequestWithMethod,
  ResponseWithStatus,
  extractErrorMessage,
  extractStatusCode,
  isHttpResponse,
} from '../types/exception.types';

/**
 * Global Exception Filter
 *
 * This filter catches all exceptions and formats them using BaseResponseDto.
 * It ensures consistent error response structure across all microservices.
 *
 * For microservices, it returns the error object directly.
 * For HTTP contexts, it sets the appropriate status code.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): BaseResponseDto<null> | void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<ResponseWithStatus | undefined>();
    const request = ctx.getRequest<RequestWithMethod | undefined>();

    // Determine status code
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    if (exception instanceof HttpException) {
      status = exception.getStatus();
    } else {
      // For non-HTTP exceptions, try to extract status from the error
      const exceptionResponse =
        exception instanceof HttpException ? exception.getResponse() : null;
      status = extractStatusCode(
        exceptionResponse,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // Extract error message using type-safe helper
    let errorMessage = 'Internal server error';
    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      errorMessage = extractErrorMessage(exceptionResponse);
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
    } else {
      errorMessage = extractErrorMessage(exception);
    }

    // Log the error for debugging
    const requestInfo = request
      ? `${request.method ?? 'UNKNOWN'} ${request.url ?? request.path ?? 'UNKNOWN_PATH'}`
      : 'No request context';

    this.logger.error(
      `Error occurred: ${errorMessage}`,
      exception instanceof Error ? exception.stack : String(exception),
      requestInfo,
    );

    // Create standardized error response
    const errorResponse: BaseResponseDto<null> = {
      success: false,
      data: null,
      message: 'An error occurred while processing your request',
      error: errorMessage,
    };

    // For HTTP contexts, send response with status code
    if (response && isHttpResponse(response)) {
      response.status(status).json(errorResponse);
      return;
    }

    // For microservices or other contexts, return the error response
    return errorResponse;
  }
}
