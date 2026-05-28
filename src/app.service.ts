import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
	 //let aa= parseInt('aaa')
    return 'Hello World!';
  }
}
