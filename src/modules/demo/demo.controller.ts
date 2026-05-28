import { Controller, Get, Req ,Body,Injectable, Post,Inject,Logger ,HttpException,HttpStatus,Res,UploadedFile,ParseFilePipeBuilder,UseInterceptors,
StreamableFile,Session,Sse} from '@nestjs/common';
import { interval, map, switchMap, share, catchError, of,Subject } from 'rxjs';
import { MessageEvent as NestMessageEvent } from '@nestjs/common';

import { DemoService } from './demo.service';
import {CACHE_MANAGER,Cache} from '@nestjs/cache-manager'
import { SchedulerRegistry } from '@nestjs/schedule'
import {CronJob} from 'cron'
import { join } from 'path';
import { createReadStream } from 'fs';
import { EventEmitter2,OnEvent } from '@nestjs/event-emitter';
  import { FileInterceptor } from '@nestjs/platform-express';
//import { Response } from 'express';
//import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';

import { createCipheriv, randomBytes, scrypt,createDecipheriv  } from 'crypto';
import { promisify } from 'util';
import * as bcrypt from 'bcrypt';

import * as express from 'express';
@Controller('demo')
export class DemoController {
	constructor(private readonly demoService: DemoService,
	//private schedulerRegistry: SchedulerRegistry,
	//@InjectPinoLogger(DemoService.name)
	 //   private readonly logger: PinoLogger,
	 private eventEmitter: EventEmitter2,
	@Inject(CACHE_MANAGER) private cacheManager: Cache) {}
	private readonly logger = new Logger(DemoController.name);
  @Get()
  async findAll(@Req() request: express.Request,@Res({ passthrough: true }) response: express.Response,@Session() session: Record<string, any>) {
	//  throw new HttpException('你没有权限访问此接口', HttpStatus.FORBIDDEN);
	//  this.logger.log('Test Log');
	// this.logger.error('Doing something...');
	session.username = 'Gemini'; 
	console.log(session.username,session.username1);
    return this.demoService.findAll();  
   //return response.status(200).json({ message: 'Success' });
  }
  // @Get()
  // findAll(@Req() request: Request) {
  //   return this.usersService.findAll();  
  // }
  
  @ApiTags('加密')
  @Sse('password-aes')
  async password_aes() {
    const iv = randomBytes(16);
    const password = 'Password used to generate key';
    
    // 密钥长度取决于算法。
    // 在这种情况下，对于 aes256，它是 32 字节。
    const key = (await promisify(scrypt)(password, 'salt', 32)) as Buffer;
    const cipher = createCipheriv('aes-256-ctr', key, iv);
    
    const textToEncrypt = 'Nest';
    const encryptedText = Buffer.concat([
      cipher.update(textToEncrypt),
      cipher.final(),
    ]);
	
	//-----------------------
	const decipher = createDecipheriv('aes-256-ctr', key, iv);
	const decryptedText = Buffer.concat([
	  decipher.update(encryptedText),
	  decipher.final(),
	]);
	
	//-------------------------------
	const saltOrRounds = 10;
	//const password = 'random_password'; 
	const hash = await bcrypt.hash(password, saltOrRounds);
	
	const salt = await bcrypt.genSalt();
	
	const isMatch = await bcrypt.compare(password, hash);
  }
  
	@Sse('updates')
	listenToUpdates() {
	  const subject = new Subject<NestMessageEvent>();
	  // 监听 NestJS 事件
	  this.eventEmitter.on('data.updated', (newData) => {
	    subject.next({ data: newData });
	  });
	  return subject.asObservable();
	}
	// @Sse('devices/status')
	// sse(@Req() req: Request): Observable<MessageEvent> {
	//   const userId = req.session?.['userId'];
	//   if (!userId) {
	//     throw new UnauthorizedException('请先登录');
	//   }
	//   // 为当前 Session 的用户启动专属流
	//   return this.iotService.getUserDeviceStream(userId).pipe(
	//     map(data => ({
	//       data: data, // 这里是该用户名下的所有设备状态
	//       type: 'device_update'
	//     } as MessageEvent)),
	//   );
	// }
	
  
	// 创建一个共享流
	  private readonly status$ = interval(1000).pipe(
	    //switchMap(() => this.dbService.findLatestStatus()),
		switchMap(() => this.demoService.findAll()),
	    share(), // 关键：让所有订阅者共享同一个数据源
	  );
	  getSharedStatus() {
	    return this.status$;
	  }
	// Controller 中调用
	@Sse('status')
	streamStatus() {
	  return this.getSharedStatus().pipe(
	    map(data => ({ data } as MessageEvent))
	  );
	}
	
	
  
	  @Get('set-user')
	  setUser(@Session() session: Record<string, any>) {
		// 像操作普通对象一样存数据
		session.username = 'Gemini'; 
		return 'Session 已设置';
	  }
	  
	  @Get('get-user')
	  getUser(@Session() session: Record<string, any>) {
		// 即使刷新页面，这里也能拿到数据
		return session.username; 
	  }
  
   @Get()
    getFile(): StreamableFile {
      const file = createReadStream(join(process.cwd(), 'package.json'));
      return new StreamableFile(file);
    }
	

	
	

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(@UploadedFile(
	new ParseFilePipeBuilder()
    .addFileTypeValidator({
      fileType: 'jpeg',
    })
    .addMaxSizeValidator({
      maxSize: 1000
    })
    .build({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY
    }),) file: Express.Multer.File) {
    console.log(file);
  }
  
  
  @Get('/mitter')
  mitter(@Req() request: express.Request,@Res({ passthrough: true }) response: express.Response) {
  	 this.eventEmitter.emit(
  	   'order.created',
  	   'sskjkk'
  	 );
    return this.demoService.findAll();  
  }
  @OnEvent('order.created')
  handleOrderCreatedEvent(payload: string) {
	  console.log(payload)
  }
  

  
	@Get('/cookie')
  cookie(@Req() request: express.Request,@Res({ passthrough: true }) response: express.Response) {
  
  	 response.cookie('key', 'value')
  	  console.dir(request.cookies); 
    return this.demoService.findAll();  
  
  }
  
  @Get('/cache')
  async cache(@Req() request: Request){
	  await this.cacheManager.set('acd', 'acdaaaaa');
	  const value = await this.cacheManager.get('acd');
	  console.log(value)
	  return this.demoService.findAll();  
  }
  
  // @Get('/schedule_start')
  // schedule(@Req() request: Request){
  // 	  const job = new CronJob('*/2 * * * * *', () => {
		// console.log('每2秒执行一次 (Cron模式)');
	 //  });
  
	 // this.schedulerRegistry.addCronJob('dynamic_interval', job);
	 // job.start();
	  
	 // //  const callback = () => {
		// // console.log('每2秒执行一次 (Interval模式)');
	 // //  };
  
	 // //  // 2000 毫秒 = 2 秒
	 // //  const interval = setInterval(callback, 2000);
  
	 // //  // 注册到 Nest 容器中，方便后续手动停止
	 // //  this.schedulerRegistry.addInterval('dynamic_interval', interval);
	  
  // 	  return "aa2";  
  // }
  //  @Get('/schedule_stop')
  // stopMyInterval() {
	  
	 //   this.schedulerRegistry.deleteCronJob('dynamic_interval');
  //     //this.schedulerRegistry.deleteInterval('dynamic_interval');
  //     console.log('2秒定时器已销毁');
  //   }
  
}
