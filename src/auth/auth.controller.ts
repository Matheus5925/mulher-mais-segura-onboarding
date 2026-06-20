import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common'
import { IsEmail, IsString, MinLength }                from 'class-validator'
import { Throttle }                                    from '@nestjs/throttler'
import { AuthService }                                 from './auth.service'

class LoginDto {
  @IsEmail()
  email: string

  @IsString()
  @MinLength(8)
  password: string
}

// POST /v1/auth/login
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Limite rígido de 5 tentativas por segundo por IP no endpoint de login
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password)
  }
}
