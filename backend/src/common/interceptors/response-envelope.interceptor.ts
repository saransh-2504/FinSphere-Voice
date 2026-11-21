import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface Envelope<T> {
  success: true;
  data: T;
  message: string;
  requestId?: string;
}

/**
 * Wraps every successful response in the consistent envelope mandated by the
 * PRD's "Example response" API requirement. Avoids double-wrapping if a
 * handler already returned an envelope-shaped object.
 */
@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, Envelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<Envelope<T>> {
    const request = context.switchToHttp().getRequest();

    return next.handle().pipe(
      map((data: any) => {
        if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
          return data;
        }
        return {
          success: true,
          data: data ?? null,
          message: 'Request completed successfully.',
          requestId: request?.requestId,
        };
      }),
    );
  }
}
