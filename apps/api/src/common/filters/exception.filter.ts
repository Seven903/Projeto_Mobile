import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx    = host.switchToHttp()
    const reply  = ctx.getResponse<FastifyReply>()
    const req    = ctx.getRequest<FastifyRequest>()
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
    const message = exception instanceof HttpException
      ? ((exception.getResponse() as { message?: string })?.message ?? exception.message)
      : 'Internal server error'
    if (status >= 500) this.logger.error(`${req.method} ${req.url} → ${status}`, exception instanceof Error ? exception.stack : String(exception))
    void reply.status(status).send({ statusCode: status, error: HttpStatus[status] ?? 'Error', message, path: req.url, timestamp: new Date().toISOString() })
  }
}
