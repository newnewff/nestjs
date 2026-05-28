import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
//import { HttpExceptionFilter } from './common/filter/http-exception.filter';


import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsersController } from './modules/users/users.controller';
import { UsersService } from './modules/users/users.service';
import { DemoController } from './modules/demo/demo.controller';
import { DemoService } from './modules/demo/demo.service';
import { TasksService } from './modules/demo/schedule.module';

import { APP_FILTER } from '@nestjs/core';

import { CacheModule } from '@nestjs/cache-manager';
import { ScheduleModule } from '@nestjs/schedule';

import { LoggerModule, Logger } from 'nestjs-pino'

import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import 'winston-daily-rotate-file';
const WinstonMysql = require('winston-mysql');

import { EventEmitterModule } from '@nestjs/event-emitter';

// import { redisStore } from 'cache-manager-redis-yet';

// import KeyvRedis from '@keyv/redis';
// import { Keyv } from 'keyv';
// import { KeyvCacheableMemory } from 'cacheable';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';


@Module({
  imports: [
	
	   EventEmitterModule.forRoot(),
	  CacheModule.register(),
	  WinstonModule.forRootAsync({
	        useFactory: () => {
				const ignoreSensitiveLogs = winston.format((info) => {
					const logInfo = info as any;
				  // 过滤策略 A: 过滤掉特定路径（如健康检查）
				  const ignoredPaths = ['/health', '/favicon.ico', '/metrics','/.well-known'];
				  const ignoredContext = ['RouterExplorer','RoutesResolver'];
				 // console.log('info',JSON.stringify(info))
				  const path = logInfo.meta?.path || logInfo.path;
				 if ((path && ignoredPaths.some(p => path.includes(p))) || ignoredContext.some(p => logInfo.context?.includes(p))) {
					return false;
				  }
			
				  // 过滤策略 B: 数据库只存 Warn 级别及以上的日志
				  // 如果你想让控制台打印 info 但数据库不存 info，这一行很有用   
				  // const levelsToIgnore = ['info', 'debug'];
				  // if (levelsToIgnore.includes(info.level)) return false;
			
				  return info;
				});
					
				const ignoreSpecificPaths = winston.format((info) => {
					const IGNORED_PATHS = [
					  '/.well-known',
					  '/favicon.ico',
					  '/robots.txt'
					];
					const logInfo = info as any;
				  // 这里的 info.meta.path 取决于你在 AllExceptionsFilter 中传给 logger 的字段名
				  const path = logInfo.meta?.path || logInfo.message; 
				  
				  if (typeof path === 'string' && IGNORED_PATHS.some(p => path.includes(p))) {
				    return false; // 返回 false，Winston 会丢弃这条日志，控制台和数据库都不会输出
				  }
				  return info;
				});
				
				const isDevelopment = process.env.NODE_ENV === 'development';
			
				const commonFormats = [
				      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
				      winston.format.errors({ stack: true }), // 确保捕获错误堆栈
				    ];
				
				    // 2. 定义【控制台专用】格式
				    const consoleFormat = isDevelopment
				      ? winston.format.combine(
						ignoreSpecificPaths(),
				          winston.format.colorize(), // 开发环境上色
				          ...commonFormats,          // 注入时间戳等
				          winston.format.simple(),   // 简单输出
				        )
				      : winston.format.combine(
							ignoreSpecificPaths(),
				          ...commonFormats,          // 注入时间戳
				          winston.format.json(),     // 生产环境控制台出 JSON
				        );
				
				    // 3. 定义【数据库专用】格式
				    const mysqlFormat = winston.format.combine(
						ignoreSensitiveLogs(),
				      ...commonFormats,              // 数据库必须带时间戳
				      winston.format.json(),         // 存入数据库 meta 列时使用 JSON 格式
				    );
						
				const mysqlTransport = new WinstonMysql({
				  host: '127.0.0.1',
				  user: 'root',
				  password: '111111',
				  database: 'tablea',
				  table: 'app_logs',
				  format: winston.format.combine(
					  mysqlFormat
					),
				});
				
				// 2. 核心：监听数据库 Transport 的错误，防止静默失败
				mysqlTransport.on('error', (err) => {
				  console.error('致命错误：日志无法写入数据库', err);
				});
		
				return {
				  // 全局日志级别：生产环境通常用 info
				  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
				  transports: [
					// A. 控制台输出：生产环境必须是 JSON 格式，方便 ELK 采集
					new winston.transports.Console({
					 format: consoleFormat,
					}),
		
					// B. 数据库输出：用于持久化搜索
					mysqlTransport,
		
					// C. 本地文件备份：防止数据库宕机导致日志丢失
					new winston.transports.DailyRotateFile({
					  filename: 'logs/error-%DATE%.log',
					  level: 'error', // 只有错误才存文件，节省空间
					  datePattern: 'YYYY-MM-DD',
					  maxFiles: '14d', // 只保留14天
					}),
				  ],
				};
			  },
	      }),
	  AuthModule,
	  UsersModule,
	 //  LoggerModule.forRoot({
		// pinoHttp: {
		
		// 	level: process.env.NODE_ENV !== 'production' ? 'info' : 'error',
		// 	mixin(mergeObject, level) {
		// 		const seconds = process.uptime();
				  
		// 	  // 简单的转换逻辑
		// 	  const days = Math.floor(seconds / (3600 * 24));
		// 	  const hours = Math.floor((seconds % (3600 * 24)) / 3600);
		// 	  const mins = Math.floor((seconds % 3600) / 60);
		// 	  return { 
		// 		memoryUsage: (process.memoryUsage().heapUsed/1024/1024).toFixed(2)+'MB',
		// 		uptime:`${days}d ${hours}h ${mins}m`,
		// 		uptime_raw: Math.floor(seconds),
		// 		//env: process.env.NODE_ENV
		// 	  };
		// 	},
		// 	//quietReqProperty: true,
			
		// 	  // 将 url 直接提到根部
		// 	  customProps: (req) => ({
		// 	    url: req.url,
		// 		id: req.id,
		// 		 method: req.method,
		// 	  }),
			
		// 	  // 配合 serializers 彻底清空 req 结构
		// 	  serializers: {
		// 	    req: (req) => undefined,
		// 		res:()=>undefined
		// 	  },
			
			  
		//   transport: {
		// 	targets: [
		// 	  ...(process.env.NODE_ENV !== 'production' 
		// 		? [{
		// 			target: 'pino-pretty',
		// 			 level: 'info',
		// 			options: { 
		// 			  colorize: true,
		// 			  translateTime: 'SYS:standard',
		// 			  //materialize: true,
		// 			  singleLine: true, 
		// 			  // 配合这个可以隐藏掉不需要的字段，让一行更精简
		// 			 // ignore: 'res,hostname',
		// 			},
		// 		  }] 
		// 		: [
		// 			// 生产环境只输出标准 JSON 到控制台 (stdout)
		// 			{
		// 			  target: 'pino/file', // pino 默认输出
		// 			  level: 'error',
		// 			  options: { destination: 1 }, // 1 代表 stdout
		// 			}
		// 		  ]),
	
		// 	],
		//   },
		// },
	 //  }),
	//  ScheduleModule.forRoot()
	
	// CacheModule.registerAsync({
	//   useFactory: async () => ({
	// 	store: await redisStore({
	// 	  socket: {
	// 		host: 'localhost', // 你的 Redis 地址
	// 		port: 6379,        // 你的 Redis 端口
	// 	  },
	// 	  // 如果有密码：password: 'your_password',
	// 	  ttl: 600, // 默认过期时间（秒）
	// 	}),
	//   }),
	// }),
	
	 // CacheModule.registerAsync({
		//   useFactory: async () => {
		// 	return {
		// 	  stores: [
		// 		new Keyv({
		// 		  store: new KeyvCacheableMemory({ ttl: 60000, lruSize: 5000 }),
		// 		}),
		// 		new KeyvRedis('redis://localhost:6379'),
		// 	  ],
		// 	};
		//   },
		// }),
  ],
  controllers: [AppController,UsersController,DemoController
	//,DemoController
  ],
  providers: 
  [
	AppService,UsersService,DemoService
	//,TasksService
	// {
	// 	provide: APP_FILTER,
	// 	useClass: HttpExceptionFilter,
	// },
  ],
})
export class AppModule implements NestModule {
 configure(consumer: MiddlewareConsumer) {
   consumer
     .apply(LoggerMiddleware)
     .forRoutes('/');
 }
}
