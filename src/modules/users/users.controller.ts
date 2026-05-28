import { Controller, Get, Req ,Body,Inject } from '@nestjs/common';
import { UsersService } from './users.service';
import {CreateUserDto} from './dto/user.entity';
import {CACHE_MANAGER,Cache} from '@nestjs/cache-manager'

@Controller('user')
export class UsersController {
	constructor(private readonly usersService: UsersService,@Inject(CACHE_MANAGER) private cacheManager: Cache) {}
  @Get()
  async findAll(@Body() createUserDto: CreateUserDto) {
	const value = await this.cacheManager.get('acd');
	console.log(value)
    return value;  
  }
  // @Get()
  // findAll(@Req() request: Request) {
  //   return this.usersService.findAll();  
  // }
  
  @Get('/aa')
  findAlla(@Req() request: Request) {
    return 'This action returns all catsaa';
  }
}