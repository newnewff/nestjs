import { Injectable } from '@nestjs/common';

@Injectable()
export class DemoService {
  findAll(): string {
	 //let aa= parseInt('aaa')
    return 'demo';
  }
}
