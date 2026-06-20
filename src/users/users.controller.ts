import {
  Controller, Get, Post, Put, Delete,
  Param, Body, HttpCode, HttpStatus, UseGuards,
} from '@nestjs/common'
import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator'
import { UsersService }  from './users.service'
import { JwtGuard }      from '../auth/jwt.guard'

class CreateUserDto {
  @IsString()
  name: string

  @IsEmail()
  email: string

  @IsString()
  @MinLength(8)
  password: string
}

class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string
}

@Controller('users')
@UseGuards(JwtGuard)
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get()
  list() { return this.service.list() }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateUserDto) { return this.service.create(dto) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.service.update(id, dto)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string) { return this.service.remove(id) }
}
