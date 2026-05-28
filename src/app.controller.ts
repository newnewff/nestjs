import { Controller, Get ,UseFilters,ForbiddenException} from '@nestjs/common';
import { AppService } from './app.service';
//import { HttpExceptionFilter } from './common/filter/http-exception.filter';
@Controller()
//@UseFilters(new HttpExceptionFilter())
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
	 // throw new ForbiddenException();
    return this.appService.getHello();
  }
   @Get()
    aa(): string {
    	 // throw new ForbiddenException();
      return 'aa';
    }
 
}
