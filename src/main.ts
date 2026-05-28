import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
//import { HttpExceptionFilter } from './common/filter/http-exception.filter';
import { AllExceptionsFilter } from './common/filter/all-exceptions.filter';

import { ValidationPipe } from '@nestjs/common';
import {AuthGuard} from './common/guards/auth.guard'
import {LoggingInterceptor} from './common/interceptor/logging.interceptor'
import { join, relative } from 'path';
import { ConsoleLogger } from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { doubleCsrf } from 'csrf-csrf';
const session = require('express-session');

import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  //const app = await NestFactory.create(AppModule);
  overrideConsoleTrace();
  
  const app = await NestFactory.create<NestExpressApplication>(AppModule,{
	logger: new ConsoleLogger({
	    json: true,
	  }),
  });
  
  if(process.env.NODE_ENV !== 'production'){
	  const config = new DocumentBuilder()
	     .setTitle('Cats example')
	     .setDescription('The cats API description')
	     .setVersion('1.0')
	     .addTag('cats')
	     .build();
	   const documentFactory = () => SwaggerModule.createDocument(app, config);
	   SwaggerModule.setup('api', app, documentFactory);
  }
  
  
  // const {
  //   invalidCsrfTokenError, // 如果你计划创建自己的中间件，这纯粹是为了方便而提供的。
  //   generateToken, // 在你的路由中使用它来生成和提供 CSRF 哈希，以及令牌 cookie 和令牌。
  //   validateRequest, // 如果你计划制作自己的中间件，这也是一个便利工具。
  //   doubleCsrfProtection, // 这是默认的 CSRF 保护中间件。
  // } = doubleCsrf(doubleCsrfOptions);
  // app.use(doubleCsrfProtection);
  //app.enableCors();
  app.use(
    session({
      name: 'NESTJS_SESSION_ID', // cookie 的名称
		secret: 'your_secret_key', // 用于签名 cookie 的密钥
		resave: false,
		saveUninitialized: false,
		cookie: {
		  httpOnly: true, // 仅后端可访问，防 XSS
		  secure: false,  // 如果是 https 设为 true
		  maxAge: 1000 * 60 * 60, // 1小时过期
		},
    })
  );
  app.use(helmet({
      // 1. 解决 Swagger 冲突：放宽 CSP 策略
      contentSecurityPolicy: {
        directives: {
          defaultSrc: [`'self'`],
          styleSrc: [`'self'`, `'unsafe-inline'`], // 允许内联样式
          imgSrc: [`'self'`, 'data:', 'validator.swagger.io'], // 允许 Swagger 图标和验证图片
          scriptSrc: [`'self'`, `https: 'unsafe-inline'`], // 允许内联脚本
        },
      },
      // 2. 配置非强制 HTTPS：禁用 HSTS
      hsts: false, 
      
      // 其他可选配置：比如允许跨域资源加载
      crossOriginEmbedderPolicy: true,
    }),);
  app.use(cookieParser());
  //app.useGlobalFilters(new HttpExceptionFilter());
  const logger = app.get(WINSTON_MODULE_NEST_PROVIDER);
 app.useGlobalFilters(new AllExceptionsFilter(logger));
  //app.useGlobalPipes(new ValidationPipe());
  app.useGlobalPipes(new ValidationPipe({
    transform: true, // 自动将普通的 JavaScript 对象转换为 DTO 类的实例
    whitelist: true, // 自动剥离 DTO 中未定义的属性，防止恶意注入
  }));
  app.useGlobalGuards(new AuthGuard());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
  await app.listen(process.env.PORT ?? 3000);
}

// export class MyLogger extends ConsoleLogger {
//   error(message: any, stack?: string, context?: string) {
//     // 在这里添加您的定制逻辑
//     super.error(...arguments);
//   }
// }



function overrideConsoleTrace() {
  const rootPath = process.cwd(); // 获取项目根目录

  console.log = (...args: any[]) => {
    const stack = new Error().stack;
    const stackLines = stack?.split('\n');
    
    // stackLines[0] 是 Error 标题
    // stackLines[1] 是当前这个匿名函数
    // stackLines[2] 才是真正的调用者
    const callerLine = stackLines?.[2];

    if (callerLine) {
      // 匹配括号内的路径或直接的路径：(path/to/file.ts:10:5)
      const match = callerLine.match(/\((.*):(\d+):(\d+)\)/) || callerLine.match(/at\s+(.*):(\d+):(\d+)/);

      if (match) {
        const fullPath = match[1];
        const line = match[2];
        
        // 核心：将绝对路径转换为相对路径
        const relativePath = relative(rootPath, fullPath);
        
        // 格式化内容
        const content = args.length > 0 ? args.join(' ') : '';
        const location = `-> ${relativePath}:${line}`;

        // 颜色代码：内容白色，路径灰色
        process.stdout.write(`${content}  \x1b[90m${location}\x1b[0m\n`);
        return;
      }
    }

    // 如果解析失败的回退方案
    console.log(...args);
  };
}

bootstrap();
