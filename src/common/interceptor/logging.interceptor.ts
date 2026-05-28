import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
 intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
   //console.log('Before...');
	
	// 1. 切换到 HTTP 上下文
	    const host = context.switchToHttp();
	    
	    // 2. 获取 Request 对象
	    const request = host.getRequest();
	
	    // 3. 获取 URL
	    const url = request.url;    // 包含查询参数，例如: /users?id=123
	    const path = request.path;  // 不包含查询参数，例如: /users (仅限 Express)
		
   const now = Date.now();
  
   return next
     .handle()
     .pipe(
       tap(() => console.log(`${url}: ${Date.now() - now}ms`)),
     );
 }
}