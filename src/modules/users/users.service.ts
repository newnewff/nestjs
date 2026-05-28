import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {
  findAll(): string {
	 //let aa= parseInt('aaa')
    return 'findAll - Hello World!';
  }
}
