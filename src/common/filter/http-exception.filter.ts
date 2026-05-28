import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
 catch(exception: HttpException, host: ArgumentsHost) {
   const ctx = host.switchToHttp();
   const response = ctx.getResponse<Response>();
   const request = ctx.getRequest<Request>();
   const status = exception.getStatus();
	//console.log('zzz',status)
	console.log('HttpExceptionFilter')
   // response
   //   .status(status)
   //   .json({
   //     statusCode: status,
   //     timestamp: new Date().toISOString(),
   //     path: request.url,
   //   });
   const exceptionResponse = exception.getResponse();
   
   // 逻辑处理：如果是 ValidationPipe 抛出的错误，exceptionResponse 通常是一个对象
   // 包含 { message: string[], error: string, statusCode: number }
   const message = 
	 typeof exceptionResponse === 'object' && exceptionResponse['message']
	   ? exceptionResponse['message'] 
	   : exception.message;

   response.status(status).json({
	 statusCode: status,
	 timestamp: new Date().toISOString(),
	 path: request.url,
	 // 这里的 message 就会包含 ValidationPipe 的数组详情
	 message: message, 
	 error: exception.name,
   });
 }
}