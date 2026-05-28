import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

@Catch() // 括号内为空表示捕获所有类型的异常
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    // 1. 确定状态码
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // 2. 提取错误详情
    const message =
      exception instanceof HttpException
        ? (exception.getResponse() as any).message || exception.message
        : 'Internal server error';

    const stack = exception instanceof Error ? exception.stack : null;

    // 3. 写入数据库 (通过之前配置好的 Winston MySQL Transport)
    this.logger.error({
      message: `[Exception] ${request.method} ${request.url}`,
      level: 'error',
      meta: {
        status,
        path: request.url,
        method: request.method,
        ip: request.ip,
        user_agent: request.get('user-agent'),
        stack: stack, // 堆栈信息存入数据库的 meta 列
        error_detail: message,
      },
    });

    // 4. 返回友好的错误给前端
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: process.env.NODE_ENV === 'production' ? message : message,
    });
  }
}