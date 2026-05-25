import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common'
import { Observable, map } from 'rxjs'
import { randomUUID } from 'crypto'

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, { data: T; meta: { requestId: string; timestamp: string } }> {
  intercept(_ctx: ExecutionContext, next: CallHandler<T>) {
    return next.handle().pipe(map((data) => ({ data, meta: { requestId: randomUUID(), timestamp: new Date().toISOString() } }))) as Observable<{ data: T; meta: { requestId: string; timestamp: string } }>
  }
}
