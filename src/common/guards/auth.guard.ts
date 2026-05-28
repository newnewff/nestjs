import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    
    // 关键点：使用 this 调用类内部的方法
    return this.validateRequest(request);
  }

  /**
   * 验证逻辑函数
   * 写在 Guard 内部，建议设为 private
   */
  private async validateRequest(request: any): Promise<boolean> {
      // 3. 获取当前请求的 URL 路径
      // request.url 包含查询参数 (如 /users?id=1)
      // request.path 仅包含路径 (如 /users) —— 推荐用这个匹配数据库
      const currentPath = request.path || request.url;
      const method = request.method; // 还可以获取请求方式，如 GET, POST
	const authHeader = request.headers['authorization'];
	//console.log(currentPath,authHeader)
	const permission = true;
      // 4. 去数据库中查找是否存在该路径
      // const permission = await this.permissionRepository.findOne({
      //   where: { 
      //     path: currentPath,
      //     // method: method // 如果数据库里区分了方法，也可以加上
      //   }
      // });
		
      // 5. 匹配逻辑：如果数据库中存在该记录，则放行
      if (permission) {
        return true;
      }
  
      // 否则拦截
      return false;
    }
}