import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { BaseResponseDto } from '../dto/base-response.dto';

/**
 * Global Response Interceptor
 *
 * This interceptor automatically wraps all successful responses in the BaseResponseDto format.
 * It ensures consistent response structure across all microservices.
 *
 * Usage: Apply globally in main.ts or per controller
 */
@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, BaseResponseDto<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<BaseResponseDto<T>> {
    return next.handle().pipe(
      map((data: T) => {
        // If the response is already in BaseResponseDto format, return as is
        if (data && typeof data === 'object' && 'success' in data) {
          return data as BaseResponseDto<T>;
        }

        // Otherwise, wrap the data in BaseResponseDto format
        return {
          success: true,
          data,
          message: 'Operation completed successfully',
        } as BaseResponseDto<T>;
      }),
    );
  }
}
